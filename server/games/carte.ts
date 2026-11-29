import type { Action, CarteView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { confirmError, nickname } from "../engine";
import { makeRng, pick, shuffle, type Rng } from "../rng";

const ROWS = 3;
const COLS = 4;
const N = 12;

type Spot = { id: string; short: string; the: string };
type MapTheme = { id: string; title: string; intro: string; spots: Spot[] };

const ISLANDS: MapTheme[] = [
  {
    id: "brume",
    title: "L’île sans nom",
    intro: "Douze lieux, trois rangées, quatre colonnes. Le nord est en haut. Personne n’a la carte entière.",
    spots: [
      { id: "phare", short: "Phare", the: "le Phare" },
      { id: "volcan", short: "Volcan", the: "le Volcan" },
      { id: "foret", short: "Forêt", the: "la Forêt" },
      { id: "village", short: "Village", the: "le Village" },
      { id: "lac", short: "Lac", the: "le Lac" },
      { id: "plage", short: "Plage", the: "la Plage" },
      { id: "grotte", short: "Grotte", the: "la Grotte" },
      { id: "source", short: "Source", the: "la Source" },
      { id: "epave", short: "Épave", the: "l’Épave" },
      { id: "dunes", short: "Dunes", the: "les Dunes" },
      { id: "temple", short: "Temple", the: "le Temple" },
      { id: "recif", short: "Récif", the: "le Récif" },
    ],
  },
  {
    id: "vent",
    title: "L’île du vent clair",
    intro: "Encore douze lieux. Les distances se comptent en cases, pas en diagonale.",
    spots: [
      { id: "crique", short: "Crique", the: "la Crique" },
      { id: "caldera", short: "Caldeira", the: "la Caldeira" },
      { id: "pinède", short: "Pinède", the: "la Pinède" },
      { id: "hameau", short: "Hameau", the: "le Hameau" },
      { id: "etang", short: "Étang", the: "l’Étang" },
      { id: "greve", short: "Grève", the: "la Grève" },
      { id: "faille", short: "Faille", the: "la Faille" },
      { id: "puits", short: "Puits", the: "le Puits" },
      { id: "carcasse", short: "Carcasse", the: "la Carcasse" },
      { id: "sable", short: "Sables", the: "les Sables" },
      { id: "autel", short: "Autel", the: "l’Autel" },
      { id: "brisant", short: "Brisant", the: "le Brisant" },
    ],
  },
];

type Clue =
  | { k: "dist"; a: number; b: number; d: number; text: string }
  | { k: "east" | "north" | "adjacent" | "apart" | "same-row" | "just-east" | "just-north"; a: number; b: number; text: string }
  | { k: "corner" | "edge"; a: number; yes: boolean; text: string };

function row(c: number) {
  return Math.floor(c / COLS);
}
function col(c: number) {
  return c % COLS;
}
function manhattan(a: number, b: number) {
  return Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b));
}

function holds(pos: number[], clue: Clue): boolean | null {
  const ready = (i: number) => pos[i]! >= 0;
  if (clue.k === "corner" || clue.k === "edge") {
    if (!ready(clue.a)) return null;
    const cell = pos[clue.a]!;
    const corner = row(cell) !== 1 && (col(cell) === 0 || col(cell) === COLS - 1);
    const edge = row(cell) === 0 || row(cell) === ROWS - 1 || col(cell) === 0 || col(cell) === COLS - 1;
    return (clue.k === "corner" ? corner : edge && !corner) === clue.yes;
  }
  if (!("b" in clue) || !ready(clue.a) || !ready(clue.b)) return null;
  const A = pos[clue.a]!;
  const B = pos[clue.b]!;
  if (clue.k === "dist") return manhattan(A, B) === clue.d;
  if (clue.k === "east") return col(A) > col(B);
  if (clue.k === "north") return row(A) < row(B);
  if (clue.k === "just-east") return row(A) === row(B) && col(A) === col(B) + 1;
  if (clue.k === "just-north") return col(A) === col(B) && row(B) === row(A) + 1;
  if (clue.k === "adjacent") return manhattan(A, B) === 1;
  if (clue.k === "same-row") return row(A) === row(B);
  return manhattan(A, B) >= 3;
}

export function countMaps(clues: Clue[], limit = 2): number {
  const pos = Array(N).fill(-1);
  const used = Array(N).fill(false);
  let found = 0;
  let nodes = 0;
  const rec = (placed: number) => {
    if (found >= limit || nodes > 250000) return;
    if (placed === N) {
      found++;
      return;
    }
    let best = -1;
    let bestCells: number[] | null = null;
    for (let i = 0; i < N; i++) {
      if (pos[i] !== -1) continue;
      const cells: number[] = [];
      for (let c = 0; c < N; c++) {
        if (used[c]) continue;
        pos[i] = c;
        nodes++;
        if (clues.every((clue) => holds(pos, clue) !== false)) cells.push(c);
        pos[i] = -1;
        if (nodes > 250000) return;
      }
      if (bestCells === null || cells.length < bestCells.length) {
        best = i;
        bestCells = cells;
        if (cells.length === 0) break;
      }
    }
    if (!bestCells || bestCells.length === 0) return;
    for (const c of bestCells) {
      pos[best] = c;
      used[c] = true;
      rec(placed + 1);
      used[c] = false;
      pos[best] = -1;
      if (found >= limit || nodes > 250000) return;
    }
  };
  rec(0);
  return nodes > 250000 ? 9 : found;
}

function cap(the: string) {
  return the.charAt(0).toUpperCase() + the.slice(1);
}

function makePool(theme: MapTheme, pos: number[]): Clue[] {
  const the = (i: number) => theme.spots[i]!.the;
  const clues: Clue[] = [];
  for (let a = 0; a < N; a++) {
    const ca = pos[a]!;
    const corner = row(ca) !== 1 && (col(ca) === 0 || col(ca) === COLS - 1);
    if (corner) clues.push({ k: "corner", a, yes: true, text: `${cap(the(a))} est dans un coin de l’île.` });
    for (let b = a + 1; b < N; b++) {
      const cb = pos[b]!;
      const dist = manhattan(ca, cb);
      if (dist === 2) clues.push({ k: "dist", a, b, d: 2, text: `${cap(the(a))} est à deux cases de ${the(b)}.` });
      if (dist === 1) clues.push({ k: "adjacent", a, b, text: `${cap(the(a))} touche ${the(b)}.` });
      if (dist >= 4) clues.push({ k: "apart", a, b, text: `${cap(the(a))} est loin de ${the(b)}.` });
      if (row(ca) === row(cb)) clues.push({ k: "same-row", a, b, text: `${cap(the(a))} est sur la même rangée que ${the(b)}.` });
      if (col(ca) === col(cb) && row(cb) === row(ca) + 1) clues.push({ k: "just-north", a, b, text: `${cap(the(a))} est juste au nord de ${the(b)}.` });
      if (row(ca) === row(cb) && col(ca) === col(cb) + 1) clues.push({ k: "just-east", a, b, text: `${cap(the(a))} est juste à l’est de ${the(b)}.` });
      if (col(ca) > col(cb)) clues.push({ k: "east", a, b, text: `${cap(the(a))} est à l’est de ${the(b)}.` });
      if (row(ca) < row(cb)) clues.push({ k: "north", a, b, text: `${cap(the(a))} est au nord de ${the(b)}.` });
    }
  }
  return clues;
}

function select(pool: Clue[], rng: Rng): Clue[] | null {
  const strong = shuffle(
    pool.filter((clue) => clue.k === "just-north" || clue.k === "just-east"),
    rng,
  );
  const chosen = [...strong];
  if (countMaps(chosen, 2) !== 1) return null;
  let guard = 0;
  while (guard++ < strong.length) {
    let removed = false;
    for (let i = chosen.length - 1; i >= 0; i--) {
      const trial = chosen.filter((_, j) => j !== i);
      if (countMaps(trial, 2) === 1) {
        chosen.splice(i, 1);
        removed = true;
        break;
      }
    }
    if (!removed) break;
  }
  const extras = shuffle(
    pool.filter((clue) => clue.k === "dist" || clue.k === "east" || clue.k === "apart"),
    rng,
  );
  for (const clue of extras) {
    if (chosen.length >= 12) break;
    if (!chosen.some((item) => item.text === clue.text)) chosen.push(clue);
  }
  return chosen;
}

export type CartePuzzle = { theme: MapTheme; pos: number[]; clues: Clue[]; hands: Record<string, Clue[]> };

export function buildCarte(playerIds: string[], seed: number): CartePuzzle {
  for (let t = 0; t < 12; t++) {
    const rng = makeRng(seed + t * 101);
    const theme = pick(ISLANDS, rng);
    const pos = shuffle([...Array(N).keys()], rng);
    const clues = select(makePool(theme, pos), rng);
    if (!clues || clues.length < playerIds.length || clues.length > 14) continue;
    if (countMaps(clues, 2) !== 1) continue;
    const hands: Record<string, Clue[]> = {};
    for (const id of playerIds) hands[id] = [];
    shuffle(clues, rng).forEach((clue, i) => hands[playerIds[i % playerIds.length]!]!.push(clue));
    if (playerIds.some((id) => hands[id]!.length === 0)) continue;
    if (playerIds.some((id) => countMaps(hands[id]!, 2) === 1)) continue;
    return { theme, pos, clues, hands };
  }
  throw new Error("Génération de l’île impossible");
}

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "deduce" | "reveal";
  puzzle: CartePuzzle;
  grid: (string | null)[][];
  success: boolean;
};

function empty(): (string | null)[][] {
  return Array.from({ length: ROWS }, () => Array.from({ length: COLS }, () => null));
}

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  return { round, score, seed, playerIds, phase: "deduce", puzzle: buildCarte(playerIds, seed + round * 13), grid: empty(), success: false };
}

export const carteEngine: Engine = {
  id: "cartographie-mentale",
  min: 2,
  max: 6,
  create: (ids, seed) => fresh(ids, seed, 0, 1),
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    if (action.type === "place-landmark") {
      if (s.phase !== "deduce") return { state: s, error: "La carte est révélée." };
      const { r, c, landmarkId } = action;
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return { state: s, error: "Hors de l’île." };
      if (landmarkId && !s.puzzle.theme.spots.some((spot) => spot.id === landmarkId)) return { state: s, error: "Lieu inconnu." };
      const grid = s.grid.map((line) => [...line]);
      if (landmarkId) for (const line of grid) for (let x = 0; x < line.length; x++) if (line[x] === landmarkId) line[x] = null;
      grid[r]![c] = landmarkId;
      return { state: { ...s, grid } };
    }
    if (action.type === "submit") {
      const err = confirmError(ctx, playerId);
      if (err) return { state: s, error: err };
      const placed = s.grid.flat();
      if (placed.some((cell) => !cell) || new Set(placed).size !== N) return { state: s, error: "Les douze lieux doivent être posés, sans doublon." };
      let ok = true;
      for (let i = 0; i < N; i++) {
        const cell = s.puzzle.pos[i]!;
        const id = s.puzzle.theme.spots[i]!.id;
        if (s.grid[row(cell)]![col(cell)] !== id) ok = false;
      }
      return { state: { ...s, phase: "reveal", success: ok, score: s.score + (ok ? 1 : 0) } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const truth = empty() as string[][];
    for (let i = 0; i < N; i++) truth[row(s.puzzle.pos[i]!)]![col(s.puzzle.pos[i]!)] = s.puzzle.theme.spots[i]!.id;
    const game: CarteView = {
      kind: "cartographie-mentale",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach: s.phase === "deduce" ? "Île de douze lieux. Le nord est en haut. Vos relations, réunies, ne dessinent qu’une carte." : s.success ? "La carte est la bonne." : "La carte ne correspond pas aux notes.",
      title: s.puzzle.theme.title,
      intro: s.puzzle.theme.intro,
      landmarks: s.puzzle.theme.spots.map((spot) => ({ id: spot.id, label: spot.short })),
      clues: (s.puzzle.hands[playerId] ?? []).map((clue) => clue.text),
      grid: s.grid,
      result: s.phase === "reveal" ? { success: s.success, truth, archive: s.playerIds.flatMap((id) => (s.puzzle.hands[id] ?? []).map((clue) => ({ holder: nickname(ctx, id), text: clue.text }))) } : null,
    };
    return { game, chatEnabled: true, chatHint: null };
  },
};
