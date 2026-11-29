import type { Action, ParadoxeView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { nickname } from "../engine";
import { makeRng, shuffle, type Rng } from "../rng";

type El = { id: string; name: string; cat: string; color: string; size: string; living: boolean };

const ELEMENTS: El[] = [
  { id: "pomme", name: "pomme", cat: "fruit", color: "rouge", size: "petit", living: true },
  { id: "cerise", name: "cerise", cat: "fruit", color: "rouge", size: "petit", living: true },
  { id: "citron", name: "citron", cat: "fruit", color: "jaune", size: "petit", living: true },
  { id: "chaise", name: "chaise", cat: "meuble", color: "brun", size: "moyen", living: false },
  { id: "table", name: "table", cat: "meuble", color: "brun", size: "grand", living: false },
  { id: "canape", name: "canapé", cat: "meuble", color: "bleu", size: "grand", living: false },
  { id: "chien", name: "chien", cat: "animal", color: "brun", size: "moyen", living: true },
  { id: "perroquet", name: "perroquet", cat: "animal", color: "vert", size: "petit", living: true },
  { id: "poisson", name: "poisson", cat: "animal", color: "bleu", size: "petit", living: true },
  { id: "voiture", name: "voiture", cat: "véhicule", color: "gris", size: "grand", living: false },
  { id: "avion", name: "avion", cat: "véhicule", color: "gris", size: "grand", living: false },
  { id: "velo", name: "vélo", cat: "véhicule", color: "rouge", size: "moyen", living: false },
  { id: "bateau", name: "bateau", cat: "véhicule", color: "bleu", size: "grand", living: false },
  { id: "lampe", name: "lampe", cat: "objet", color: "jaune", size: "petit", living: false },
  { id: "marteau", name: "marteau", cat: "objet", color: "gris", size: "moyen", living: false },
  { id: "crayon", name: "crayon", cat: "objet", color: "jaune", size: "petit", living: false },
  { id: "sapin", name: "sapin", cat: "plante", color: "vert", size: "grand", living: true },
  { id: "tournesol", name: "tournesol", cat: "plante", color: "jaune", size: "moyen", living: true },
];

type Rule = { id: string; text: string; hints: string[]; test: (items: El[]) => boolean };

function share(items: El[], key: "cat" | "color" | "size") {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item[key], (counts.get(item[key]) ?? 0) + 1);
  return Math.max(...counts.values());
}

export const RULES: Rule[] = [
  { id: "deux-couleurs", text: "La proposition est valide si exactement deux éléments partagent une couleur.", hints: ["La règle parle des couleurs.", "Elle compte un partage, pas une identité totale.", "La taille n’est pas le critère."], test: (items) => share(items, "color") === 2 },
  { id: "meme-categorie", text: "La proposition est valide si les trois éléments sont de la même catégorie.", hints: ["La règle parle de catégorie.", "Il faut un accord complet.", "La couleur ne suffit pas."], test: (items) => share(items, "cat") === 3 },
  { id: "categories-distinctes", text: "La proposition est valide si les trois catégories sont différentes.", hints: ["La règle parle de catégorie.", "La répétition est un problème.", "Deux fruits ensemble ne passent pas."], test: (items) => new Set(items.map((item) => item.cat)).size === 3 },
  { id: "deux-vivants", text: "La proposition est valide si exactement deux éléments sont vivants.", hints: ["La règle sépare le vivant du fabriqué.", "Le compte est exactement deux.", "La couleur n’entre pas dedans."], test: (items) => items.filter((item) => item.living).length === 2 },
  { id: "un-grand", text: "La proposition est valide si exactement un élément est grand.", hints: ["La règle parle de taille.", "Un seul grand est requis.", "La catégorie peut varier."], test: (items) => items.filter((item) => item.size === "grand").length === 1 },
  { id: "deux-petits", text: "La proposition est valide si au moins deux éléments sont petits.", hints: ["La règle parle de taille.", "Le petit est favorisé.", "Il en faut plus d’un."], test: (items) => items.filter((item) => item.size === "petit").length >= 2 },
  { id: "deux-categories", text: "La proposition est valide si exactement deux éléments partagent une catégorie.", hints: ["La règle parle de catégorie.", "Un partage partiel suffit.", "Trois de la même sorte, non."], test: (items) => share(items, "cat") === 2 },
  { id: "couleurs-distinctes", text: "La proposition est valide si les trois couleurs sont différentes.", hints: ["La règle parle des couleurs.", "Aucun doublon de couleur.", "La taille est indifférente."], test: (items) => new Set(items.map((item) => item.color)).size === 3 },
  { id: "un-vehicule", text: "La proposition est valide si elle contient exactement un véhicule.", hints: ["La règle parle de catégorie.", "Les véhicules comptent.", "Il en faut un, pas deux."], test: (items) => items.filter((item) => item.cat === "véhicule").length === 1 },
  { id: "animal-et-vehicule", text: "La proposition est valide si elle contient au moins un animal et un véhicule.", hints: ["Deux catégories doivent être présentes.", "L’animal compte.", "Le véhicule compte."], test: (items) => items.some((item) => item.cat === "animal") && items.some((item) => item.cat === "véhicule") },
];

function combos(source: El[]): El[][] {
  const out: El[][] = [];
  for (let i = 0; i < source.length; i++) for (let j = i + 1; j < source.length; j++) for (let k = j + 1; k < source.length; k++) out.push([source[i]!, source[j]!, source[k]!]);
  return out;
}

function line(items: El[]) {
  return items.map((item) => item.name).join(" + ");
}

export function traitsOf(name: string) {
  return ELEMENTS.find((item) => item.name === name);
}

export function qualifyingRules() {
  return RULES.filter((rule) => {
    const all = combos(ELEMENTS);
    const yes = all.filter((combo) => rule.test(combo)).length;
    return yes >= 12 && all.length - yes >= 12;
  });
}

function pickRound(rng: Rng) {
  for (const rule of shuffle(RULES, rng)) {
    const all = shuffle(combos(ELEMENTS), rng);
    const yes = all.filter((combo) => rule.test(combo));
    const no = all.filter((combo) => !rule.test(combo));
    if (yes.length < 8 || no.length < 8) continue;
    return {
      rule,
      examples: shuffle(
        [
          { text: line(yes[0]!), fits: true },
          { text: line(yes[1]!), fits: true },
          { text: line(no[0]!), fits: false },
          { text: line(no[1]!), fits: false },
        ],
        rng,
      ),
      tests: shuffle(
        [
          { id: "a", text: line(yes[2]!), fits: true },
          { id: "b", text: line(no[2]!), fits: false },
          { id: "c", text: line(yes[3]!), fits: true },
          { id: "d", text: line(no[3]!), fits: false },
          { id: "e", text: line(yes[4]!), fits: true },
          { id: "f", text: line(no[4]!), fits: false },
        ],
        rng,
      ),
    };
  }
  throw new Error("Aucune règle de Paradoxe");
}

type TestItem = { id: string; text: string; fits: boolean; mark: boolean | null; by: string | null };
type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "explore" | "classify" | "reveal";
  rule: Rule;
  hints: Record<string, string>;
  examples: { text: string; fits: boolean }[];
  experiments: { text: string; fits: boolean; by: string }[];
  tests: TestItem[];
  proposal: string;
  correct: number;
};

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  const rng = makeRng(seed + round * 41);
  const picked = pickRound(rng);
  const hints: Record<string, string> = {};
  playerIds.forEach((id, index) => {
    hints[id] = picked.rule.hints[index % picked.rule.hints.length]!;
  });
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "explore",
    rule: picked.rule,
    hints,
    examples: picked.examples,
    experiments: [],
    tests: picked.tests.map((item) => ({ ...item, mark: null, by: null })),
    proposal: "",
    correct: 0,
  };
}

function parseCombo(ids: string[]): El[] | null {
  if (ids.length !== 3 || new Set(ids).size !== 3) return null;
  const items = ids.map((id) => ELEMENTS.find((el) => el.id === id));
  if (items.some((item) => !item)) return null;
  return items as El[];
}

export const paradoxeEngine: Engine = {
  id: "paradoxe",
  min: 3,
  max: 6,
  create: (ids, seed) => fresh(ids, seed, 0, 1),
  reviewChat(state, playerId, text) {
    const hint = (state as State).hints[playerId];
    if (hint && text.toLowerCase().includes(hint.toLowerCase())) return "Ne recopiez pas votre indice. Faites proposer une combinaison.";
    return null;
  },
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    if (action.type === "try-combo") {
      if (s.phase !== "explore") return { state: s, error: "L’exploration est fermée." };
      if (s.experiments.length >= 8) return { state: s, error: "Plus d’essais : passez au test." };
      const items = parseCombo(action.ids);
      if (!items) return { state: s, error: "Choisissez exactement trois éléments distincts." };
      const text = line(items);
      if ([...s.examples, ...s.experiments].some((item) => item.text === text)) return { state: s, error: "Cette combinaison a déjà été vue." };
      return { state: { ...s, experiments: [...s.experiments, { text, fits: s.rule.test(items), by: nickname(ctx, playerId) }] } };
    }
    if (action.type === "to-test") {
      if (s.experiments.length < 3) return { state: s, error: "Trois combinaisons au moins avant le test." };
      return { state: { ...s, phase: "classify" } };
    }
    if (action.type === "mark") {
      if (s.phase !== "classify") return { state: s, error: "Le test n’est pas ouvert." };
      if (!s.tests.some((item) => item.id === action.testId)) return { state: s, error: "Combinaison inconnue." };
      return { state: { ...s, tests: s.tests.map((item) => (item.id === action.testId ? { ...item, mark: action.fits, by: nickname(ctx, playerId) } : item)) } };
    }
    if (action.type === "set-proposal") return { state: { ...s, proposal: action.text.slice(0, 180) } };
    if (action.type === "submit") {
      if (s.phase !== "classify") return { state: s, error: "Classez d’abord les six combinaisons." };
      if (s.tests.some((item) => item.mark === null)) return { state: s, error: "Chaque combinaison du test doit être classée." };
      const correct = s.tests.filter((item) => item.mark === item.fits).length;
      const frugal = correct === 6 ? Math.max(1, 9 - s.experiments.length) : 0;
      return { state: { ...s, phase: "reveal", correct, score: s.score + frugal } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId): Projection {
    const s = state as State;
    const game: ParadoxeView = {
      kind: "paradoxe",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        s.phase === "explore"
          ? "Proposez trois éléments. Le site ne répond que OUI ou NON. Moins vous essayez, plus la manche rapporte. Votre indice ne se lit pas tel quel."
          : s.phase === "classify"
            ? "Classez six combinaisons jamais vues. La manche est gagnée au sans-faute."
            : s.correct === 6
              ? "Règle percée."
              : `${s.correct} sur 6.`,
      elements: ELEMENTS.map((el) => ({ id: el.id, name: el.name, note: `${el.cat}, ${el.color}, ${el.size}${el.living ? ", vivant" : ""}` })),
      hint: s.phase === "reveal" ? null : s.hints[playerId] ?? null,
      examples: s.examples,
      experiments: s.experiments,
      budgetLeft: Math.max(0, 8 - s.experiments.length),
      tests: s.phase === "explore" ? null : s.tests.map((item) => ({ id: item.id, text: item.text, mark: item.mark, by: item.by })),
      proposal: s.proposal,
      result: s.phase === "reveal" ? { correct: s.correct, total: 6, rule: s.rule.text, tests: s.tests.map((item) => ({ text: item.text, fits: item.fits, yours: item.mark })) } : null,
    };
    return { game, chatEnabled: true, chatHint: null };
  },
};
