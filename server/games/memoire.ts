import type { Action, MemoireView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { confirmError, nickname } from "../engine";
import { makeRng, pick } from "../rng";

const CATS = ["personnages", "objets", "lieux", "horaires"] as const;

type Event = Record<(typeof CATS)[number], string> & { actions?: string; détails?: string };
type Scenario = {
  title: string;
  intro: string;
  events: Event[];
  questions: { prompt: string; answer: string; options: string[] }[];
};

const SCENES: Scenario[] = [
  {
    title: "L’hôtel des deux clés",
    intro: "Une enquête dans un hôtel. Chacun ne retient qu’une catégorie, et ne peut obtenir le reste qu’en posant des questions.",
    events: [
      { personnages: "Léa", objets: "une clé en laiton", lieux: "le hall", horaires: "21 h", actions: "entre sans sonner", détails: "le tapis est mouillé" },
      { personnages: "le veilleur", objets: "une lampe torche", lieux: "le couloir du deuxième", horaires: "23 h", actions: "fait sa ronde", détails: "une porte claque" },
      { personnages: "Léa et le veilleur", objets: "la lampe, éteinte", lieux: "la chambre 12", horaires: "23 h 10", actions: "la lumière s’éteint", détails: "odeur de pluie" },
      { personnages: "le veilleur seul", objets: "la clé en laiton", lieux: "la réception", horaires: "23 h 40", actions: "range la clé dans le tiroir", détails: "le registre est ouvert" },
      { personnages: "Léa", objets: "rien dans les mains", lieux: "l’escalier de service", horaires: "minuit", actions: "descend pieds nus", détails: "une marche grince" },
    ],
    questions: [
      { prompt: "Qui était dans la chambre 12 quand la lumière s’est éteinte ?", answer: "Léa et le veilleur", options: ["Léa et le veilleur", "Léa seule", "le veilleur seul"] },
      { prompt: "Où finit la clé en laiton ?", answer: "la réception", options: ["la chambre 12", "la réception", "l’escalier de service"] },
      { prompt: "À quelle heure Léa descend-elle pieds nus ?", answer: "minuit", options: ["21 h", "23 h 10", "minuit"] },
      { prompt: "Quel objet le veilleur porte-t-il pendant sa ronde ?", answer: "une lampe torche", options: ["une lampe torche", "la clé en laiton", "le registre"] },
    ],
  },
  {
    title: "Le train de nuit",
    intro: "Cinq arrêts, une seule mémoire par personne.",
    events: [
      { personnages: "Inès", objets: "un violon", lieux: "le quai de Lyon", horaires: "22 h 40", actions: "monte en voiture B", détails: "la pluie sur la verrière" },
      { personnages: "le contrôleur", objets: "une poinçonneuse", lieux: "le couloir", horaires: "23 h 15", actions: "demande les billets", détails: "lumière jaune" },
      { personnages: "Inès et un inconnu", objets: "le violon ouvert", lieux: "le wagon-bar", horaires: "0 h 05", actions: "échangent une phrase", détails: "tasse qui glisse" },
      { personnages: "l’inconnu", objets: "l’étui vide", lieux: "la plateforme", horaires: "0 h 20", actions: "descend à Mâcon", détails: "portière bloquée" },
      { personnages: "Inès", objets: "le violon", lieux: "sa couchette", horaires: "0 h 40", actions: "referme l’étui", détails: "le train reprend" },
    ],
    questions: [
      { prompt: "Qui descend à Mâcon ?", answer: "l’inconnu", options: ["Inès", "le contrôleur", "l’inconnu"] },
      { prompt: "Où le violon est-il ouvert ?", answer: "le wagon-bar", options: ["le quai de Lyon", "le wagon-bar", "la couchette"] },
      { prompt: "À quelle heure le contrôleur passe-t-il ?", answer: "23 h 15", options: ["22 h 40", "23 h 15", "0 h 40"] },
      { prompt: "Quel objet Inès a-t-elle à la fin ?", answer: "le violon", options: ["le violon", "la portière", "une tasse"] },
    ],
  },
  {
    title: "La cuisine après minuit",
    intro: "Le réveillon est fini. Il reste ce que chacun a le droit de retenir.",
    events: [
      { personnages: "Maud", objets: "un plat froid", lieux: "le four", horaires: "0 h 10", actions: "éteint le four", détails: "odeur de brûlé" },
      { personnages: "Noé", objets: "trois verres", lieux: "l’évier", horaires: "0 h 25", actions: "les rince", détails: "robinet qui goutte" },
      { personnages: "Olga", objets: "une lettre", lieux: "le plan de travail", horaires: "0 h 40", actions: "la relit", détails: "lampe basse" },
      { personnages: "Paul", objets: "la lettre", lieux: "le garde-manger", horaires: "1 h", actions: "la cache derrière les bocaux", détails: "porte qui colle" },
      { personnages: "Maud et Olga", objets: "rien", lieux: "le seuil", horaires: "1 h 15", actions: "sortent sans parler", détails: "manteaux sur le bras" },
    ],
    questions: [
      { prompt: "Qui cache la lettre ?", answer: "Paul", options: ["Olga", "Paul", "Noé"] },
      { prompt: "Où est la lettre au moment où on la cache ?", answer: "le garde-manger", options: ["le four", "le plan de travail", "le garde-manger"] },
      { prompt: "Quel objet Noé a-t-il en main ?", answer: "trois verres", options: ["trois verres", "une lettre", "un plat froid"] },
      { prompt: "À quelle heure Maud et Olga sortent-elles ?", answer: "1 h 15", options: ["0 h 10", "1 h", "1 h 15"] },
    ],
  },
];

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "story" | "questions" | "quiz" | "reveal";
  scene: Scenario;
  cats: Record<string, (typeof CATS)[number][]>;
  eventIndex: number;
  ready: Record<string, boolean>;
  log: { askerId: string; question: string; reply: string | null; replierId: string | null }[];
  answers: Record<string, string>;
  correct: number;
};

function assignCats(playerIds: string[]) {
  const cats: Record<string, (typeof CATS)[number][]> = {};
  for (const id of playerIds) cats[id] = [];
  CATS.forEach((cat, index) => {
    cats[playerIds[index % playerIds.length]!]!.push(cat);
  });
  playerIds.forEach((id, index) => {
    const cat = CATS[index % CATS.length]!;
    if (!cats[id]!.includes(cat)) cats[id]!.push(cat);
  });
  return cats;
}

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  const rng = makeRng(seed + round * 29);
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "story",
    scene: pick(SCENES, rng),
    cats: assignCats(playerIds),
    eventIndex: 0,
    ready: {},
    log: [],
    answers: {},
    correct: 0,
  };
}

export function memoryKey(title: string) {
  return SCENES.find((scene) => scene.title === title)?.questions;
}

export const memoireEngine: Engine = {
  id: "memoire-collective",
  min: 3,
  max: 6,
  create: (ids, seed) => fresh(ids, seed, 0, 1),
  reviewChat(state, _playerId, text) {
    const s = state as State;
    if (s.phase === "story") return "L’histoire n’est pas finie : pas de salon.";
    if (s.phase === "questions" && !text.includes("?")) return "Posez une question. Le salon n’accepte que les messages qui en contiennent une.";
    return null;
  },
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    if (action.type === "memory-ready") {
      if (s.phase !== "story") return { state: s, error: "L’histoire est déjà retenue." };
      const ready = { ...s.ready, [playerId]: true };
      if (!s.playerIds.every((id) => ready[id])) return { state: { ...s, ready } };
      const eventIndex = s.eventIndex + 1;
      if (eventIndex >= s.scene.events.length) return { state: { ...s, ready: {}, eventIndex, phase: "questions" } };
      return { state: { ...s, ready: {}, eventIndex } };
    }
    if (action.type === "ask") {
      if (s.phase !== "questions") return { state: s, error: "On ne questionne pas maintenant." };
      if (s.log.at(-1) && s.log.at(-1)!.reply === null) return { state: s, error: "Une question attend encore une réponse." };
      const question = action.text.trim().replace(/\s+/g, " ");
      if (!question.endsWith("?") || question.length < 8) return { state: s, error: "Posez une vraie question, avec un point d’interrogation." };
      if (s.log.length >= 8) return { state: s, error: "Huit questions, pas une de plus. Passez au quiz." };
      return { state: { ...s, log: [...s.log, { askerId: playerId, question, reply: null, replierId: null }] } };
    }
    if (action.type === "reply") {
      if (s.phase !== "questions" || !s.log.at(-1) || s.log.at(-1)!.reply !== null) return { state: s, error: "Aucune question en attente." };
      if (s.log.at(-1)!.askerId === playerId) return { state: s, error: "Quelqu’un d’autre répond, depuis sa catégorie." };
      const reply = action.text.trim().replace(/\s+/g, " ");
      const count = reply.split(/\s+/).filter(Boolean).length;
      if (count < 1 || count > 18) return { state: s, error: "La réponse tient en dix-huit mots." };
      const log = s.log.map((entry, index) => (index === s.log.length - 1 ? { ...entry, reply, replierId: playerId } : entry));
      return { state: { ...s, log } };
    }
    if (action.type === "to-test") {
      if (s.phase !== "questions") return { state: s, error: "Le quiz n’est pas encore là." };
      if (s.log.length < 3) return { state: s, error: "Posez au moins trois questions avant le quiz." };
      if (s.log.at(-1)?.reply === null) return { state: s, error: "Répondez d’abord à la dernière question." };
      return { state: { ...s, phase: "quiz" } };
    }
    if (action.type === "quiz-answer") {
      if (s.phase !== "quiz") return { state: s, error: "Le quiz n’est pas ouvert." };
      if (!s.scene.questions.some((q) => q.prompt === action.questionId)) return { state: s, error: "Question inconnue." };
      if (!s.scene.questions.find((q) => q.prompt === action.questionId)!.options.includes(action.option)) return { state: s, error: "Réponse inconnue." };
      return { state: { ...s, answers: { ...s.answers, [action.questionId]: action.option } } };
    }
    if (action.type === "submit") {
      const err = confirmError(ctx, playerId);
      if (err) return { state: s, error: err };
      if (s.phase !== "quiz") return { state: s, error: "Répondez d’abord au quiz." };
      if (s.scene.questions.some((q) => !s.answers[q.prompt])) return { state: s, error: "Chaque question du quiz doit avoir une réponse." };
      const correct = s.scene.questions.filter((q) => s.answers[q.prompt] === q.answer).length;
      return { state: { ...s, phase: "reveal", correct, score: s.score + correct } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const owned = s.cats[playerId] ?? [];
    const notes = owned.flatMap((cat) =>
      s.scene.events.slice(0, s.phase === "story" ? s.eventIndex + 1 : s.scene.events.length).map((event, index) => `${cat} ${index + 1}. ${event[cat]}`),
    );
    const pending = s.phase === "questions" && s.log.at(-1)?.reply === null;
    const game: MemoireView = {
      kind: "memoire-collective",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        s.phase === "story"
          ? "Un événement à la fois. Vous ne voyez que votre catégorie. Dites « retenu » pour la suite."
          : s.phase === "questions"
            ? "Interdit de tout déverser. Posez une question. La personne concernée répond en quelques mots."
            : s.phase === "quiz"
              ? "Quatre questions. Vous n’y arrivez qu’avec les catégories des autres."
              : `${s.correct} bonnes réponses sur ${s.scene.questions.length}.`,
      title: s.scene.title,
      intro: s.scene.intro,
      category: owned.join(", "),
      notes,
      eventLabel: s.phase === "story" ? `Événement ${s.eventIndex + 1} / ${s.scene.events.length}` : null,
      ready: Object.values(s.ready).filter(Boolean).length,
      readyNeeded: s.playerIds.length,
      youReady: Boolean(s.ready[playerId]),
      log: s.log.map((entry) => ({
        asker: nickname(ctx, entry.askerId),
        question: entry.question,
        reply: entry.reply,
        replier: entry.replierId ? nickname(ctx, entry.replierId) : null,
      })),
      pending: Boolean(pending),
      youMayReply: Boolean(pending && s.log.at(-1)!.askerId !== playerId),
      questions:
        s.phase === "quiz" || s.phase === "reveal"
          ? s.scene.questions.map((q) => ({ id: q.prompt, prompt: q.prompt, options: q.options, chosen: s.answers[q.prompt] ?? null }))
          : null,
      result:
        s.phase === "reveal"
          ? { correct: s.correct, total: s.scene.questions.length, answers: s.scene.questions.map((q) => ({ prompt: q.prompt, answer: q.answer })) }
          : null,
    };
    return {
      game,
      chatEnabled: s.phase === "questions",
      chatHint:
        s.phase === "story"
          ? "L’histoire n’est pas finie : pas de salon."
          : s.phase === "questions"
            ? null
            : "Le salon s’ouvre seulement pour questionner, et chaque message doit contenir un point d’interrogation.",
    };
  },
};
