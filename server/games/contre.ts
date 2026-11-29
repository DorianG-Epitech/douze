import type { Action, ContreView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { connectedIds, nickname } from "../engine";
import { makeRng, pick, shuffle } from "../rng";
import { voteOutcome, voteSnapshot } from "../vote";

type Persona = { name: string; traits: string[]; past: string[] };
type Dilemma = { prompt: string; options: { id: string; label: string }[] };

const PEOPLE: Persona[] = [
  { name: "Ava", traits: ["garde tout ce qui peut se relire", "se méfie des gestes spectaculaires", "préfère un lien à un symbole"], past: ["A choisi une lettre plutôt qu’une photo.", "A refusé un prix pour rester à une table."] },
  { name: "Basil", traits: ["protège d’abord ce qui est vivant", "déteste laisser une trace publique", "décide vite, puis assume"], past: ["A ouvert la fenêtre plutôt que d’éteindre le feu.", "A donné son manteau à un inconnu."] },
  { name: "Chloé", traits: ["cherche ce qui dure plus qu’une personne", "aime les objets qui servent", "se méfie du pathétique"], past: ["A gardé un outil plutôt qu’un bijou.", "A voté pour réparer, pas pour commémorer."] },
  { name: "Dario", traits: ["croit aux rites", "choisit ce que le groupe pourra raconter", "craint l’oubli plus que la perte"], past: ["A préféré une chanson à un repas.", "A inscrit un nom plutôt que de se taire."] },
  { name: "Emma", traits: ["déteste le gaspillage", "protège les plus fragiles", "se moque des trophées"], past: ["A partagé la seule lampe.", "A laissé le tableau et pris les couvertures."] },
  { name: "Farid", traits: ["aime les énigmes", "garde ce qui peut encore changer de sens", "fuit les choix moraux affichés"], past: ["A emporté une carte incomplète.", "A répondu par une question à un ultimatum."] },
];

const DILEMMAS: Dilemma[] = [
  { prompt: "Vous ne pouvez sauver qu’une chose : un livre unique, un animal inconnu, ou une œuvre d’art.", options: [{ id: "livre", label: "Le livre unique" }, { id: "animal", label: "L’animal inconnu" }, { id: "art", label: "L’œuvre d’art" }] },
  { prompt: "Dernière place dans la barque : un inconnu qui a peur, un ami silencieux, ou le sac de vivres.", options: [{ id: "inconnu", label: "L’inconnu qui a peur" }, { id: "ami", label: "L’ami silencieux" }, { id: "vivres", label: "Le sac de vivres" }] },
  { prompt: "Vous laissez une trace pour plus tard : un nom gravé, un mode d’emploi, ou rien du tout.", options: [{ id: "nom", label: "Un nom gravé" }, { id: "mode", label: "Un mode d’emploi" }, { id: "rien", label: "Rien du tout" }] },
  { prompt: "On vous offre un souvenir : la voix de quelqu’un, un outil réparé, ou une fête.", options: [{ id: "voix", label: "La voix de quelqu’un" }, { id: "outil", label: "Un outil réparé" }, { id: "fete", label: "Une fête" }] },
  { prompt: "La nuit est trop courte. Vous la passez à écrire, à veiller quelqu’un, ou à marcher seul.", options: [{ id: "ecrire", label: "Écrire" }, { id: "veiller", label: "Veiller quelqu’un" }, { id: "marcher", label: "Marcher seul" }] },
  { prompt: "Un secret vous gêne. Vous le dites, vous le transformez en histoire, ou vous le gardez.", options: [{ id: "dire", label: "Le dire" }, { id: "histoire", label: "Le transformer en histoire" }, { id: "garder", label: "Le garder" }] },
];

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "choose" | "predict" | "reveal";
  chooserId: string;
  persona: Persona;
  dilemma: Dilemma;
  past: string[];
  choice: string | null;
  preference: string;
  votes: Record<string, string>;
  tie: boolean;
  success: boolean;
};

function fresh(playerIds: string[], seed: number, score: number, round: number, past: string[]): State {
  const rng = makeRng(seed + round * 31);
  const persona = PEOPLE[(round - 1) % PEOPLE.length]!;
  const dilemma = pick(shuffle(DILEMMAS, rng), rng);
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "choose",
    chooserId: playerIds[(round - 1) % playerIds.length]!,
    persona,
    dilemma,
    past: [...persona.past, ...past].slice(-4),
    choice: null,
    preference: "",
    votes: {},
    tie: false,
    success: false,
  };
}

function others(s: State) {
  return s.playerIds.filter((id) => id !== s.chooserId);
}

export const contreEngine: Engine = {
  id: "contre-intuition",
  min: 3,
  max: 8,
  create: (ids, seed) => fresh(ids, seed, 0, 1, []),
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      const memory = s.choice ? [`${s.persona.name} a choisi : ${s.dilemma.options.find((o) => o.id === s.choice)!.label}.`, ...s.past] : s.past;
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1, memory) };
    }
    if (action.type === "set-proposal") {
      if (s.phase !== "choose" || playerId !== s.chooserId) return { state: s, error: "Seul le choisissant exprime une préférence, avant de trancher." };
      const preference = action.text.trim().replace(/\s+/g, " ");
      if (preference.length < 8) return { state: s, error: "Une préférence, en quelques mots." };
      return { state: { ...s, preference } };
    }
    if (action.type === "secret-choice") {
      if (s.phase !== "choose" || playerId !== s.chooserId) return { state: s, error: "Seul le choisissant répond, et seulement maintenant." };
      if (s.preference.length < 8) return { state: s, error: "Dites d’abord une préférence, sans donner la réponse." };
      if (!s.dilemma.options.some((o) => o.id === action.optionId)) return { state: s, error: "Choix inconnu." };
      return { state: { ...s, choice: action.optionId, phase: "predict" } };
    }
    if (action.type === "vote") {
      if (s.phase !== "predict") return { state: s, error: "Le choix secret n’est pas encore fait." };
      if (playerId === s.chooserId) return { state: s, error: "Le choisissant ne vote pas." };
      if (!s.dilemma.options.some((o) => o.id === action.optionId)) return { state: s, error: "Option inconnue." };
      const votes = { ...s.votes, [playerId]: action.optionId };
      const outcome = voteOutcome(votes, others(s), connectedIds(ctx));
      if (!outcome.done) return { state: { ...s, votes, tie: false } };
      if (outcome.tie) return { state: { ...s, votes: {}, tie: true } };
      const success = outcome.winner === s.choice;
      return { state: { ...s, votes, phase: "reveal", success, score: s.score + (success ? 1 : 0) } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const role = playerId === s.chooserId ? "choisissant" : "devin";
    const game: ContreView = {
      kind: "contre-intuition",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        role === "choisissant" && s.phase === "choose"
          ? "Choisissez comme cette personne, pas comme vous. Les autres devront vous deviner."
          : s.phase === "choose"
            ? `${nickname(ctx, s.chooserId)} choisit en secret, dans la peau de ${s.persona.name}.`
            : s.phase === "predict"
              ? s.tie
                ? "Égalité. Revotez ce que cette personne a dû choisir."
                : "Ne cherchez pas la meilleure réponse. Cherchez la sienne."
              : s.success
                ? "Vous avez suivi son raisonnement."
                : "Vous avez répondu à côté de cette personne.",
      role,
      choisissant: nickname(ctx, s.chooserId),
      persona: s.persona.name,
      traits: s.persona.traits,
      past: s.preference ? [`Préférence exprimée : ${s.preference}`, ...s.past] : s.past,
      dilemma: s.dilemma.prompt,
      options: s.dilemma.options,
      myChoice: role === "choisissant" ? s.choice : null,
      vote:
        s.phase === "predict"
          ? voteSnapshot(s.votes, others(s), connectedIds(ctx), role === "devin" ? s.dilemma.options : [], playerId, role === "devin")
          : null,
      result: s.phase === "reveal" ? { success: s.success, choice: s.dilemma.options.find((o) => o.id === s.choice)!.label } : null,
    };
    const chatEnabled = role !== "choisissant" || s.phase === "reveal";
    return { game, chatEnabled, chatHint: chatEnabled ? null : "Le choisissant ne commente pas. Il choisit, c’est tout." };
  },
};
