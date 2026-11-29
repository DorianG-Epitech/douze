import type { Action, IntrusView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { confirmError, nickname } from "../engine";
import { makeRng, pick, shuffle } from "../rng";

type Puzzle = {
  story: string;
  answer: string;
  options: string[];
  lists: { words: string[]; fits: string[] }[];
};

const PUZZLES: Puzzle[] = [
  {
    story: "Trois séries. Plusieurs classements semblent tenir. Un seul a été choisi pour toute la manche.",
    answer: "Des choses qui représentent le temps qui passe",
    options: ["Des choses qui représentent le temps qui passe", "Des éléments naturels", "Des objets qu’on allume", "Des traces qu’on laisse"],
    lists: [
      { words: ["horloge", "sablier", "calendrier", "bougie", "marée"], fits: ["Des choses qui représentent le temps qui passe", "Des objets qu’on allume"] },
      { words: ["rivière", "montagne", "dune", "glacier", "canyon"], fits: ["Des choses qui représentent le temps qui passe", "Des éléments naturels"] },
      { words: ["anniversaire", "rides", "ruine", "cendre", "souvenir"], fits: ["Des choses qui représentent le temps qui passe", "Des traces qu’on laisse"] },
      { words: ["éclipse", "pendule", "automne", "clepsydre", "âge"], fits: ["Des choses qui représentent le temps qui passe", "Des éléments naturels"] },
    ],
  },
  {
    story: "Chaque série a l’air d’un inventaire différent. La classification du concepteur les relie.",
    answer: "Des choses qui servent à traverser ou à relier",
    options: ["Des choses qui servent à traverser ou à relier", "Des véhicules", "Des voies", "Des mots commençant par p"],
    lists: [
      { words: ["pont", "passe", "guet", "seuil", "porte"], fits: ["Des choses qui servent à traverser ou à relier", "Des mots commençant par p"] },
      { words: ["bac", "tunnel", "passerelle", "gué", "câble"], fits: ["Des choses qui servent à traverser ou à relier", "Des voies"] },
      { words: ["lettre", "traduction", "poignée de main", "promesse", "pont"], fits: ["Des choses qui servent à traverser ou à relier", "Des voies"] },
      { words: ["ferry", "viaduc", "sas", "correspondance", "échelle"], fits: ["Des choses qui servent à traverser ou à relier", "Des véhicules"] },
    ],
  },
  {
    story: "Ne cherchez pas l’intrus dans une liste. Cherchez la règle qui accepte toutes les listes, et refuse les autres règles.",
    answer: "Des choses qu’on consulte pour décider",
    options: ["Des choses qu’on consulte pour décider", "Des instruments de musique", "Des objets qu’on emporte", "Des autorités"],
    lists: [
      { words: ["boussole", "horaire", "recette", "carte", "mode d’emploi"], fits: ["Des choses qu’on consulte pour décider", "Des objets qu’on emporte"] },
      { words: ["oracle", "sondage", "thermomètre", "jury", "pendule"], fits: ["Des choses qu’on consulte pour décider", "Des instruments de musique"] },
      { words: ["miroir", "ami franc", "test", "devis", "horoscope"], fits: ["Des choses qu’on consulte pour décider", "Des reflets de soi"] },
      { words: ["feu rouge", "panneau", "check-list", "médecin", "notice"], fits: ["Des choses qu’on consulte pour décider", "Des autorités"] },
    ],
  },
  {
    story: "Les séries ne viennent pas du même tiroir. La classe, si.",
    answer: "Des choses qui contiennent autre chose",
    options: ["Des choses qui contiennent autre chose", "Des récipients de cuisine", "Des bâtiments", "Des abris"],
    lists: [
      { words: ["valise", "poche", "nid", "coffre", "coquille"], fits: ["Des choses qui contiennent autre chose", "Des abris"] },
      { words: ["phrase", "maison", "graine", "wagon", "poche"], fits: ["Des choses qui contiennent autre chose", "Des bâtiments"] },
      { words: ["bibliothèque", "seau", "étui", "ventre", "dossier"], fits: ["Des choses qui contiennent autre chose", "Des récipients de cuisine"] },
      { words: ["album", "port", "cartable", "capsule", "théâtre"], fits: ["Des choses qui contiennent autre chose", "Des bâtiments"] },
    ],
  },
  {
    story: "Une classification paresseuse rate au moins une série.",
    answer: "Des choses qui disparaissent en servant",
    options: ["Des choses qui disparaissent en servant", "Des choses qu’on allume", "Des phénomènes météo", "Des choses qu’on use"],
    lists: [
      { words: ["allumette", "bougie", "fusée de détresse", "encens", "pétard"], fits: ["Des choses qui disparaissent en servant", "Des choses qu’on allume"] },
      { words: ["glaçons", "souffle", "écho", "neige", "secret"], fits: ["Des choses qui disparaissent en servant", "Des phénomènes météo"] },
      { words: ["savon", "craie", "gomme", "bougie", "patience"], fits: ["Des choses qui disparaissent en servant", "Des choses qu’on use"] },
      { words: ["batterie", "réserve", "jour", "encre", "bois dans le feu"], fits: ["Des choses qui disparaissent en servant", "Des choses qu’on use"] },
    ],
  },
  {
    story: "Le concepteur a choisi une logique, pas la première qui vient.",
    answer: "Des choses qui marquent une limite",
    options: ["Des choses qui marquent une limite", "Des sports", "Des protections", "Des interdits"],
    lists: [
      { words: ["seuil", "frontière", "digue", "peau", "règle"], fits: ["Des choses qui marquent une limite", "Des protections"] },
      { words: ["minuit", "majorité", "ligne blanche", "tabou", "mur"], fits: ["Des choses qui marquent une limite", "Des interdits"] },
      { words: ["point final", "douane", "gardien", "cadenas", "horizon"], fits: ["Des choses qui marquent une limite", "Des protections"] },
      { words: ["terme", "rive", "interdit", "cadre", "butée"], fits: ["Des choses qui marquent une limite", "Des sports"] },
    ],
  },
];

function fitsOf(lists: { fits: string[] }[]) {
  const set = new Set(lists[0]?.fits ?? []);
  for (const list of lists.slice(1)) for (const label of [...set]) if (!list.fits.includes(label)) set.delete(label);
  return set;
}

function covers(groups: { fits: string[] }[][]) {
  let acc: Set<string> | null = null;
  for (const group of groups) {
    const local = fitsOf(group);
    if (!acc) acc = new Set(local);
    else for (const label of [...acc]) if (!local.has(label)) acc.delete(label);
  }
  return [...(acc ?? [])];
}

export function buildIntrus(playerIds: string[], seed: number) {
  for (let t = 0; t < 20; t++) {
    const rng = makeRng(seed + t * 9);
    const puzzle = pick(PUZZLES, rng);
    let lists = shuffle(puzzle.lists, rng);
    while (lists.length < Math.max(playerIds.length, puzzle.lists.length)) lists = [...lists, ...shuffle(puzzle.lists, rng)];
    lists = lists.slice(0, Math.max(playerIds.length, puzzle.lists.length));
    const hands: Record<string, Puzzle["lists"]> = {};
    for (const id of playerIds) hands[id] = [];
    lists.forEach((list, index) => hands[playerIds[index % playerIds.length]!]!.push(list));
    if (playerIds.some((id) => hands[id]!.length === 0)) continue;
    const all = covers(playerIds.map((id) => hands[id]!));
    if (all.length !== 1 || all[0] !== puzzle.answer) continue;
    if (playerIds.some((id) => covers([hands[id]!]).length === 1)) continue;
    return { puzzle, hands };
  }
  throw new Error("Classification impossible à répartir");
}

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "deduce" | "reveal";
  built: ReturnType<typeof buildIntrus>;
  selected: string | null;
  success: boolean;
};

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  return { round, score, seed, playerIds, phase: "deduce", built: buildIntrus(playerIds, seed + round * 11), selected: null, success: false };
}

export const intrusEngine: Engine = {
  id: "intrus-logique",
  min: 3,
  max: 8,
  create: (ids, seed) => fresh(ids, seed, 0, 1),
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    if (action.type === "select-word") {
      if (!s.built.puzzle.options.includes(action.id)) return { state: s, error: "Classification inconnue." };
      return { state: { ...s, selected: action.id } };
    }
    if (action.type === "submit") {
      const err = confirmError(ctx, playerId);
      if (err) return { state: s, error: err };
      if (!s.selected) return { state: s, error: "Choisissez d’abord une classification." };
      const success = s.selected === s.built.puzzle.answer;
      return { state: { ...s, phase: "reveal", success, score: s.score + (success ? 1 : 0) } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const game: IntrusView = {
      kind: "intrus-logique",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        s.phase === "deduce"
          ? "Votre série accepte plusieurs classements. Toutes les séries ensemble n’en acceptent qu’un : celui du concepteur."
          : s.success
            ? "C’était bien la classification choisie."
            : "Une autre classification tenait toutes les séries.",
      story: s.built.puzzle.story,
      series: (s.built.hands[playerId] ?? []).map((list) => list.words),
      options: s.built.puzzle.options.map((label) => ({ id: label, label })),
      selected: s.selected,
      result:
        s.phase === "reveal"
          ? {
              success: s.success,
              classification: s.built.puzzle.answer,
              archive: s.playerIds.flatMap((id) =>
                (s.built.hands[id] ?? []).map((list) => ({ holder: nickname(ctx, id), words: list.words })),
              ),
            }
          : null,
    };
    return { game, chatEnabled: true, chatHint: null };
  },
};
