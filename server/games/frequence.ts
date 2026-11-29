import type { Action, FrequenceView } from "../../lib/protocol";
import { SOUND_TOKENS } from "../../lib/symbols";
import type { Engine, Projection } from "../engine";
import { connectedIds, nickname } from "../engine";
import { makeRng, pick, shuffle } from "../rng";
import { voteOutcome, voteSnapshot } from "../vote";

const SCENES = [
  "Nostalgie",
  "Urgence",
  "Injustice",
  "Tendresse",
  "Vertige",
  "Abandon",
  "Soulagement",
  "Méfiance",
  "Émerveillement",
  "Culpabilité",
  "Attente",
  "Rupture",
  "Protection",
  "Solitude partagée",
  "Obstination",
  "Pardon",
  "Menace lointaine",
  "Joie fragile",
  "Deuil",
  "Curiosité",
  "Honneur",
  "Panique contenue",
  "Jalousie",
  "Confiance",
  "Ennui profond",
  "Espoir têtu",
  "Colère froide",
  "Honte",
  "Liberté",
  "Résignation",
];

const IDS = new Set(SOUND_TOKENS.map((t) => t.id));

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "compose" | "listen" | "reveal";
  emetteurId: string;
  options: { id: string; text: string }[];
  secretId: string;
  sequence: string[];
  sent: boolean;
  votes: Record<string, string>;
  tie: boolean;
  success: boolean;
};

function deal(playerIds: string[], seed: number, round: number, score: number): State {
  const rng = makeRng(seed + round * 29);
  const chosen = shuffle(SCENES, rng).slice(0, 5);
  const options = chosen.map((text, i) => ({ id: `f${i}`, text }));
  const secret = pick(options, rng);
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "compose",
    emetteurId: playerIds[(round - 1) % playerIds.length]!,
    options,
    secretId: secret.id,
    sequence: [],
    sent: false,
    votes: {},
    tie: false,
    success: false,
  };
}

function receivers(s: State) {
  return s.playerIds.filter((id) => id !== s.emetteurId);
}

export const frequenceEngine: Engine = {
  id: "frequence-fantome",
  min: 3,
  max: 8,
  create: (playerIds, seed) => deal(playerIds, seed, 1, 0),
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: deal(s.playerIds, s.seed, s.round + 1, s.score) };
    }
    if (action.type === "skip-round") {
      if (ctx.players.find((p) => p.id === s.emetteurId)?.connected) {
        return { state: s, error: "L’émetteur est encore là." };
      }
      if (s.phase === "reveal") return { state: s, error: "La manche est déjà finie." };
      return { state: deal(s.playerIds, s.seed, s.round + 1, s.score) };
    }
    if (action.type === "set-sequence") {
      if (s.phase !== "compose" || playerId !== s.emetteurId) return { state: s, error: "Ce n’est pas à vous de composer." };
      if (action.symbols.length > 8) return { state: s, error: "Huit sons maximum." };
      if (action.symbols.some((id) => !IDS.has(id))) return { state: s, error: "Son inconnu." };
      return { state: { ...s, sequence: action.symbols } };
    }
    if (action.type === "send-signal") {
      if (s.phase !== "compose" || playerId !== s.emetteurId) return { state: s, error: "Ce n’est pas à vous d’émettre." };
      if (s.sequence.length < 4 || s.sequence.length > 8) {
        return { state: s, error: "La fréquence compte entre 4 et 8 sons." };
      }
      return { state: { ...s, phase: "listen", sent: true } };
    }
    if (action.type === "vote") {
      if (s.phase !== "listen") return { state: s, error: "On n’écoute pas encore le vote." };
      if (playerId === s.emetteurId) return { state: s, error: "L’émetteur ne vote pas." };
      if (!s.options.some((o) => o.id === action.optionId)) return { state: s, error: "Scène inconnue." };
      const votes = { ...s.votes, [playerId]: action.optionId };
      const outcome = voteOutcome(votes, receivers(s), connectedIds(ctx));
      if (!outcome.done) return { state: { ...s, votes, tie: false } };
      if (outcome.tie) return { state: { ...s, votes: {}, tie: true } };
      const success = outcome.winner === s.secretId;
      return { state: { ...s, votes, phase: "reveal", success, score: s.score + (success ? 1 : 0) } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const secret = s.options.find((o) => o.id === s.secretId)!;
    const role = playerId === s.emetteurId ? "emetteur" : "recepteur";
    let coach = "Écoutez.";
    if (s.phase === "compose" && role === "emetteur") {
      coach = "Faites entendre une notion, pas un objet. Écart, éclat, durée, poids, persistance, répétition. Le chat est fermé.";
    } else if (s.phase === "compose") {
      coach = `${nickname(ctx, s.emetteurId)} règle une fréquence. Les cinq scènes sont déjà devant vous.`;
    } else if (s.phase === "listen") {
      coach = s.tie ? "Égalité. Réécoutez, puis revotez." : "Écoutez la fréquence, discutez, votez la scène.";
    } else {
      coach = s.success ? "La bonne scène a été reconnue." : "La fréquence parlait d’autre chose.";
    }
    const game: FrequenceView = {
      kind: "frequence-fantome",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach,
      role,
      emetteur: nickname(ctx, s.emetteurId),
      sequence: s.sent || role === "emetteur" ? s.sequence : null,
      sent: s.sent,
      secret: role === "emetteur" || s.phase === "reveal" ? { text: secret.text } : null,
      options: role === "recepteur" || s.phase === "reveal" ? s.options : null,
      vote:
        s.phase === "listen"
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
      chatHint: chatEnabled ? null : "L’émetteur ne parle pas. Seulement des sons.",
    };
  },
};
