import type { Action, SignalView } from "../../lib/protocol";
import { SIGNAL_SYMBOLS } from "../../lib/symbols";
import type { Engine, Projection } from "../engine";
import { connectedIds, nickname } from "../engine";
import { makeRng, pick, shuffle, type Rng } from "../rng";
import { voteOutcome, voteSnapshot } from "../vote";

const SITUATIONS: { family: string; text: string }[] = [
  { family: "Mer", text: "Un phare s’éteint au milieu d’une tempête." },
  { family: "Mer", text: "Un enfant rend une bouteille à la mer, avec une lettre dedans." },
  { family: "Mer", text: "Deux inconnus partagent l’unique gilet de sauvetage." },
  { family: "Mer", text: "Un pêcheur ramène dans ses filets une horloge encore à l’heure." },
  { family: "Nuit", text: "Quelqu’un cherche ses clés sous un réverbère éteint." },
  { family: "Nuit", text: "Une seule fenêtre s’allume dans un immeuble endormi." },
  { family: "Nuit", text: "Un chat traverse la cour pendant que l’horloge sonne trois heures." },
  { family: "Nuit", text: "Des voisins regardent le même feu d’artifice, sans se parler." },
  { family: "Fuite", text: "Un cycliste slalome entre des valises abandonnées sur un quai." },
  { family: "Fuite", text: "Une porte claque, et le gâteau est encore dans le four." },
  { family: "Fuite", text: "Quelqu’un court sous la pluie en protégeant un violon." },
  { family: "Fuite", text: "Le dernier train part. Un soulier reste sur le quai." },
  { family: "Table", text: "On trinque, mais un verre reste plein." },
  { family: "Table", text: "Une chaise de plus est mise pour quelqu’un qui ne viendra pas." },
  { family: "Table", text: "Le plat brûle pendant que tout le monde cherche le tire-bouchon." },
  { family: "Table", text: "Un enfant cache les petits pois dans la plante verte." },
  { family: "Hiver", text: "Une écharpe est oubliée sur un banc couvert de neige." },
  { family: "Hiver", text: "On pousse une voiture verglacée, en chaussettes." },
  { family: "Hiver", text: "Le marché de Noël ferme. Il reste une seule ampoule." },
  { family: "Hiver", text: "Deux bonhommes de neige se tournent le dos." },
  { family: "Scène", text: "Le rideau s’ouvre sur un acteur qui a oublié son texte." },
  { family: "Scène", text: "L’orchestre accorde, un téléphone sonne dans la fosse." },
  { family: "Scène", text: "Une danseuse cherche sa chaussure dans les coulisses." },
  { family: "Scène", text: "Le public applaudit. La scène est vide." },
  { family: "Ville", text: "Un bus ferme ses portes sur un bouquet trop large." },
  { family: "Ville", text: "Des pigeons tiennent congrès sur une statue équestre." },
  { family: "Ville", text: "Un déménagement bloque la rue, piano compris." },
  { family: "Ville", text: "La boulangerie a baissé son rideau. La queue n’a pas bougé." },
  { family: "Secret", text: "Deux espions échangent leurs journaux sur un banc." },
  { family: "Secret", text: "Un coffre est ouvert. Il ne contient qu’un ticket de métro." },
  { family: "Secret", text: "Quelqu’un recopie une carte, puis brûle l’original." },
  { family: "Secret", text: "La lettre anonyme est écrite avec le stylo de la victime." },
];

type Option = { id: string; text: string; family: string };
type Lexicon = { symbol: string; glosses: string[] };

const GLOSS: Record<string, string[]> = {
  cercle: ["cycle", "fermeture", "île", "œil"],
  carre: ["piège", "maison", "règle", "stabilité"],
  triangle: ["alerte", "sommet", "conflit", "direction"],
  vague: ["eau", "répétition", "instable", "son"],
  etoile: ["nuit", "guide", "rare", "espoir"],
  lune: ["nuit", "cycle", "froid", "caché"],
  oeil: ["regard", "savoir", "danger", "témoin"],
  cle: ["accès", "secret", "solution", "fermeture"],
  flamme: ["urgence", "chaleur", "destruction", "signal"],
  goutte: ["eau", "temps", "rareté", "larmes"],
  montagne: ["obstacle", "durée", "silence", "abris"],
  chemin: ["fuite", "choix", "trajet", "lien"],
  coeur: ["vivant", "attachement", "centre", "rythme"],
  eclair: ["soudain", "rupture", "énergie", "peur"],
  spirale: ["vertige", "retour", "temps", "perte"],
  points: ["groupe", "dispersion", "attente", "code"],
};

function makeLexicon(rng: Rng): Lexicon[] {
  return SIGNAL_SYMBOLS.map((symbol) => ({ symbol, glosses: shuffle(GLOSS[symbol] ?? ["signe"], rng).slice(0, 2) }));
}

function shiftLexicon(lexicon: Lexicon[], rng: Rng): { lexicon: Lexicon[]; shifted: string[] } {
  const next = lexicon.map((item) => ({ symbol: item.symbol, glosses: [...item.glosses] }));
  const shifted: string[] = [];
  for (const item of shuffle(next, rng).slice(0, 6)) {
    const pool = (GLOSS[item.symbol] ?? []).filter((gloss) => !item.glosses.includes(gloss));
    if (pool.length === 0) continue;
    item.glosses[Math.floor(rng() * item.glosses.length)] = pick(pool, rng);
    shifted.push(item.symbol);
  }
  return { lexicon: next, shifted };
}

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "compose" | "guess" | "reveal";
  emetteurId: string;
  options: Option[];
  secretId: string;
  sequence: string[];
  sent: boolean;
  votes: Record<string, string>;
  tie: boolean;
  success: boolean;
  lexicon: Lexicon[];
  shifted: string[];
};

function deal(playerIds: string[], seed: number, round: number, score: number, lexicon?: Lexicon[], shifted: string[] = []): State {
  const rng = makeRng(seed + round * 17);
  const secret = pick(SITUATIONS, rng);
  const others = shuffle(
    SITUATIONS.filter((s) => s.text !== secret.text),
    rng,
  );
  const same = others.filter((s) => s.family === secret.family);
  const diff = others.filter((s) => s.family !== secret.family);
  const decoys = [...same.slice(0, 1), ...diff.slice(0, 2)];
  while (decoys.length < 3) decoys.push(others[decoys.length]!);
  const options = shuffle(
    [secret, ...decoys.slice(0, 3)].map((s, i) => ({ id: `o${i}`, text: s.text, family: s.family })),
    rng,
  );
  const secretId = options.find((o) => o.text === secret.text)!.id;
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "compose",
    emetteurId: playerIds[(round - 1) % playerIds.length]!,
    options,
    secretId,
    sequence: [],
    sent: false,
    votes: {},
    tie: false,
    success: false,
    lexicon: lexicon ?? makeLexicon(rng),
    shifted,
  };
}

function receivers(s: State) {
  return s.playerIds.filter((id) => id !== s.emetteurId);
}

export const signalEngine: Engine = {
  id: "signal-perdu",
  min: 2,
  max: 6,
  create: (playerIds, seed) => deal(playerIds, seed, 1, 0),
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      const shifted = shiftLexicon(s.lexicon, makeRng(s.seed + s.round * 91));
      return { state: deal(s.playerIds, s.seed, s.round + 1, s.score, shifted.lexicon, shifted.shifted) };
    }
    if (action.type === "skip-round") {
      const online = ctx.players.find((p) => p.id === s.emetteurId)?.connected;
      if (online) return { state: s, error: "L’émetteur est encore là." };
      if (s.phase === "reveal") return { state: s, error: "La manche est déjà finie." };
      return { state: deal(s.playerIds, s.seed, s.round + 1, s.score) };
    }
    if (action.type === "set-sequence") {
      if (s.phase !== "compose" || playerId !== s.emetteurId) return { state: s, error: "Ce n’est pas à vous de composer." };
      if (action.symbols.length > 5) return { state: s, error: "Cinq symboles, pas un de plus." };
      if (action.symbols.some((id) => !SIGNAL_SYMBOLS.includes(id as (typeof SIGNAL_SYMBOLS)[number]))) {
        return { state: s, error: "Symbole inconnu." };
      }
      return { state: { ...s, sequence: action.symbols } };
    }
    if (action.type === "send-signal") {
      if (s.phase !== "compose" || playerId !== s.emetteurId) return { state: s, error: "Ce n’est pas à vous d’envoyer." };
      if (s.sequence.length !== 5) return { state: s, error: "Le signal doit compter exactement cinq symboles." };
      return { state: { ...s, phase: "guess", sent: true, tie: false } };
    }
    if (action.type === "vote") {
      if (s.phase !== "guess") return { state: s, error: "On ne vote pas maintenant." };
      if (playerId === s.emetteurId) return { state: s, error: "L’émetteur ne vote pas." };
      if (!s.options.some((o) => o.id === action.optionId)) return { state: s, error: "Situation inconnue." };
      const votes = { ...s.votes, [playerId]: action.optionId };
      const outcome = voteOutcome(votes, receivers(s), connectedIds(ctx));
      if (!outcome.done) return { state: { ...s, votes, tie: false } };
      if (outcome.tie) return { state: { ...s, votes: {}, tie: true } };
      const success = outcome.winner === s.secretId;
      return {
        state: { ...s, votes, tie: false, phase: "reveal", success, score: s.score + (success ? 1 : 0) },
      };
    }
    return { state: s, error: "Action impossible." };
  },
  reviewChat(_state, _playerId, text) {
    if (/signifie|veut dire|veulent dire/i.test(text)) {
      return "N’écrivez pas le dictionnaire. Le sens commun se construit en jouant, et il change.";
    }
    return null;
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const secret = s.options.find((o) => o.id === s.secretId)!;
    const role = playerId === s.emetteurId ? "emetteur" : "recepteur";
    const showSecret = role === "emetteur" || s.phase === "reveal";
    const showOptions = role === "recepteur" || s.phase === "reveal";
    const showSequence = s.sent || role === "emetteur";
    let coach = "Lisez les quatre situations.";
    if (s.phase === "compose" && role === "emetteur") {
      coach = "Cinq symboles. Chaque signe a plusieurs sens, et certains viennent de changer. Le chat vous est fermé.";
    } else if (s.phase === "compose") {
      coach = `${nickname(ctx, s.emetteurId)} compose le signal. Lisez les quatre situations en attendant.`;
    } else if (s.phase === "guess") {
      coach = s.tie
        ? "Égalité. On reprend le vote, sans se montrer les bulletins."
        : "Le signal est posé. Discutez, puis votez. La majorité l’emporte.";
    } else {
      coach = s.success ? "Signal retrouvé." : "Le signal a été mal lu. La situation était ailleurs.";
    }
    const game: SignalView = {
      kind: "signal-perdu",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach,
      role,
      emetteur: nickname(ctx, s.emetteurId),
      sequence: showSequence ? s.sequence : null,
      sent: s.sent,
      secret: showSecret ? { text: secret.text, family: secret.family } : null,
      options: showOptions ? s.options.map((o) => ({ id: o.id, text: o.text })) : null,
      lexicon: s.lexicon,
      shifted: s.shifted,
      vote:
        s.phase === "guess"
          ? voteSnapshot(
              s.votes,
              receivers(s),
              connectedIds(ctx),
              role === "recepteur" ? s.options.map((o) => ({ id: o.id, label: o.text })) : [],
              playerId,
              role === "recepteur",
            )
          : null,
      blocked: !ctx.players.find((p) => p.id === s.emetteurId)?.connected && s.phase !== "reveal",
      result: s.phase === "reveal" ? { success: s.success, correctText: secret.text } : null,
    };
    const chatEnabled = role !== "emetteur" || s.phase === "reveal";
    return {
      game,
      chatEnabled,
      chatHint: chatEnabled ? null : "L’émetteur ne parle pas. Cinq symboles, et rien d’autre.",
    };
  },
};
