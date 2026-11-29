import type { Action, IncompatiblesView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { confirmError, nickname } from "../engine";
import { makeRng, pick, shuffle, type Rng } from "../rng";

const COLORS = [
  { id: "rouge", label: "rouge" },
  { id: "bleue", label: "bleue" },
  { id: "verte", label: "verte" },
  { id: "jaune", label: "jaune" },
];
const SHAPES = [
  { id: "ronde", label: "ronde" },
  { id: "carree", label: "carrée" },
  { id: "triangle", label: "triangulaire" },
  { id: "etoile", label: "en étoile" },
];
const NUMBERS = [2, 3, 4, 5].map((n) => ({ id: String(n), label: String(n) }));
const POSITIONS = [
  { id: "nord", label: "nord" },
  { id: "est", label: "est" },
  { id: "sud", label: "sud" },
  { id: "ouest", label: "ouest" },
];
const OPPOSITE: Record<string, string> = { nord: "sud", sud: "nord", est: "ouest", ouest: "est" };

type Sol = { color: string; shape: string; number: string; position: string };
type Clue = { text: string; ok: (sol: Sol) => boolean };

const FIELDS = [
  { id: "color", label: "Couleur", options: COLORS },
  { id: "shape", label: "Forme", options: SHAPES },
  { id: "number", label: "Nombre", options: NUMBERS },
  { id: "position", label: "Position", options: POSITIONS },
];

function allSols(): Sol[] {
  const out: Sol[] = [];
  for (const color of COLORS) for (const shape of SHAPES) for (const number of NUMBERS) for (const position of POSITIONS) {
    out.push({ color: color.id, shape: shape.id, number: number.id, position: position.id });
  }
  return out;
}

const SPACE = allSols();

export function countCombos(clues: Clue[], limit = 2): number {
  let n = 0;
  for (const sol of SPACE) {
    if (clues.every((clue) => clue.ok(sol))) {
      n++;
      if (n >= limit) return n;
    }
  }
  return n;
}

function label(list: { id: string; label: string }[], id: string) {
  return list.find((item) => item.id === id)!.label;
}

function pool(sol: Sol): Clue[] {
  const clues: Clue[] = [];
  for (const color of COLORS) if (color.id !== sol.color) clues.push({ text: `La couleur n’est pas ${color.label}.`, ok: (s) => s.color !== color.id });
  for (const shape of SHAPES) if (shape.id !== sol.shape) clues.push({ text: `La forme n’est pas ${shape.label}.`, ok: (s) => s.shape !== shape.id });
  for (const number of NUMBERS) if (number.id !== sol.number) clues.push({ text: `Le nombre n’est pas ${number.label}.`, ok: (s) => s.number !== number.id });
  for (const position of POSITIONS) if (position.id !== sol.position) clues.push({ text: `La position n’est pas le ${position.label}.`, ok: (s) => s.position !== position.id });
  const even = Number(sol.number) % 2 === 0;
  clues.push({
    text: "Si la couleur est rouge, le nombre est pair.",
    ok: (s) => s.color !== "rouge" || Number(s.number) % 2 === 0,
  });
  clues.push({
    text: "Si la couleur est bleue, la forme n’est pas ronde.",
    ok: (s) => s.color !== "bleue" || s.shape !== "ronde",
  });
  clues.push({
    text: "Si la forme est en étoile, le nombre est impair.",
    ok: (s) => s.shape !== "etoile" || Number(s.number) % 2 === 1,
  });
  clues.push({
    text: "Si le nombre est 4, la couleur n’est pas jaune.",
    ok: (s) => s.number !== "4" || s.color !== "jaune",
  });
  clues.push({
    text: `La position est à l’opposé du repère bleu (posé au nord), donc ${even ? "elle peut être le sud" : "relisez le repère"}.`.replace(
      /donc elle peut être le sud|donc relisez le repère/,
      sol.position === "sud" ? "et c’est bien le cas : le sud" : "sauf si une autre contrainte s’y oppose",
    ),
    ok: (s) => (sol.position === "sud" ? s.position === "sud" : s.position !== "sud"),
  });
  // The previous clue text is messy if I bake the solution into the wording incorrectly.
  clues.pop();
  clues.push({
    text: "La position est à l’opposé du repère bleu, qui est au nord.",
    ok: (s) => s.position === OPPOSITE.nord,
  });
  if (sol.position !== "sud") clues.pop();
  clues.push({
    text: "Si la couleur est verte, la position est l’est ou l’ouest.",
    ok: (s) => s.color !== "verte" || s.position === "est" || s.position === "ouest",
  });
  clues.push({
    text: "Si la forme est carrée, la couleur n’est pas bleue.",
    ok: (s) => s.shape !== "carree" || s.color !== "bleue",
  });
  void label;
  void even;
  return clues.filter((clue) => clue.ok(sol));
}

function select(sol: Sol, rng: Rng): Clue[] | null {
  let remaining = [...SPACE];
  const chosen: Clue[] = [];
  for (const clue of shuffle(pool(sol), rng)) {
    if (remaining.length === 1) break;
    const next = remaining.filter((item) => clue.ok(item));
    if (next.length >= 1 && next.length < remaining.length) {
      chosen.push(clue);
      remaining = next;
    }
  }
  if (remaining.length !== 1 || !clueOk(chosen, sol)) return null;
  let guard = 0;
  while (guard++ < chosen.length + 2) {
    let removed = false;
    for (let i = 0; i < chosen.length; i++) {
      const trial = chosen.filter((_, j) => j !== i);
      if (countCombos(trial, 2) === 1) {
        chosen.splice(i, 1);
        removed = true;
        break;
      }
    }
    if (!removed) break;
  }
  return chosen;
}

function clueOk(clues: Clue[], sol: Sol) {
  return clues.every((clue) => clue.ok(sol));
}

export type IncompatPuzzle = { sol: Sol; clues: Clue[]; hands: Record<string, Clue[]> };

export function buildIncompat(playerIds: string[], seed: number): IncompatPuzzle {
  for (let t = 0; t < 80; t++) {
    const rng = makeRng(seed + t * 17);
    const sol = pick(SPACE, rng);
    const clues = select(sol, rng);
    if (!clues) continue;
    if (clues.length < playerIds.length) {
      for (const extra of shuffle(pool(sol), rng)) {
        if (clues.length >= playerIds.length) break;
        if (!clues.some((clue) => clue.text === extra.text)) clues.push(extra);
      }
    }
    if (clues.length < playerIds.length || clues.length > 12) continue;
    let hands: Record<string, Clue[]> | null = null;
    for (let deal = 0; deal < 30 && !hands; deal++) {
      const next: Record<string, Clue[]> = {};
      for (const id of playerIds) next[id] = [];
      shuffle(clues, rng).forEach((clue, i) => next[playerIds[i % playerIds.length]!]!.push(clue));
      if (playerIds.some((id) => next[id]!.length === 0)) continue;
      if (playerIds.some((id) => countCombos(next[id]!, 2) === 1)) continue;
      hands = next;
    }
    if (!hands) continue;
    if (!clues.every((clue) => clue.ok(sol))) continue;
    return { sol, clues, hands };
  }
  throw new Error("Génération d’Incompatibles impossible");
}

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "deduce" | "reveal";
  puzzle: IncompatPuzzle;
  draft: Record<string, string | null>;
  success: boolean;
};

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "deduce",
    puzzle: buildIncompat(playerIds, seed + round * 13),
    draft: { color: null, shape: null, number: null, position: null },
    success: false,
  };
}

export const incompatEngine: Engine = {
  id: "incompatibles",
  min: 3,
  max: 6,
  create: (ids, seed) => fresh(ids, seed, 0, 1),
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    if (action.type === "set-field") {
      if (s.phase !== "deduce") return { state: s, error: "La combinaison est déjà révélée." };
      const field = FIELDS.find((item) => item.id === action.field);
      if (!field) return { state: s, error: "Propriété inconnue." };
      if (action.value && !field.options.some((option) => option.id === action.value)) return { state: s, error: "Valeur inconnue." };
      return { state: { ...s, draft: { ...s.draft, [action.field]: action.value } } };
    }
    if (action.type === "submit") {
      const err = confirmError(ctx, playerId);
      if (err) return { state: s, error: err };
      if (FIELDS.some((field) => !s.draft[field.id])) return { state: s, error: "Couleur, forme, nombre et position sont requis." };
      const success = FIELDS.every((field) => s.draft[field.id] === s.puzzle.sol[field.id as keyof Sol]);
      return { state: { ...s, phase: "reveal", success, score: s.score + (success ? 1 : 0) } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const game: IncompatiblesView = {
      kind: "incompatibles",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        s.phase === "deduce"
          ? "Une couleur, une forme, un nombre, une position. Certains indices ne valent qu’avec d’autres. Le repère bleu est au nord."
          : s.success
            ? "Combinaison juste."
            : "Ce n’est pas la combinaison.",
      title: "La combinaison",
      briefing: "Quatre propriétés, des indices conditionnels, aucun joueur ne les a tous.",
      legend: "Repère bleu fixé au nord. Son opposé est le sud.",
      fields: FIELDS,
      clues: (s.puzzle.hands[playerId] ?? []).map((clue) => clue.text),
      draft: s.draft,
      result:
        s.phase === "reveal"
          ? {
              success: s.success,
              solution: FIELDS.map((field) => ({ label: field.label, value: label(field.options, s.puzzle.sol[field.id as keyof Sol]) })),
              archive: s.playerIds.flatMap((id) => (s.puzzle.hands[id] ?? []).map((clue) => ({ holder: nickname(ctx, id), text: clue.text }))),
            }
          : null,
    };
    return { game, chatEnabled: true, chatHint: null };
  },
};

function labelOf(list: { id: string; label: string }[], id: string) {
  return list.find((item) => item.id === id)!.label;
}

void labelOf;
