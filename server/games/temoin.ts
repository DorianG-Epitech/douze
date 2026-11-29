import type { Action, TemoinView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { confirmError, nickname } from "../engine";
import { makeRng, pick, shuffle, type Rng } from "../rng";

type Attr = "lieu" | "moment" | "objet";

type Clue =
  | { k: "is"; p: number; attr: Attr; v: number; text: string }
  | { k: "not"; p: number; attr: Attr; v: number; text: string }
  | { k: "pair"; a: Attr; av: number; b: Attr; bv: number; text: string }
  | { k: "unpair"; a: Attr; av: number; b: Attr; bv: number; text: string }
  | { k: "before"; p: number; q: number; text: string }
  | { k: "either"; p: number; attr: Attr; vs: [number, number]; text: string };

type Theme = {
  id: string;
  title: string;
  intro: string;
  people: { id: string; label: string }[];
  lieu: { id: string; short: string; at: string }[];
  moment: { id: string; short: string; label: string; order: number }[];
  objet: { id: string; short: string; obj: string }[];
};

const THEMES: Theme[] = [
  {
    id: "quai",
    title: "Le quai de minuit",
    intro:
      "Un tableau a quitté le quai sans reçu. Chacun de vous tient un domaine du dossier : déplacements, horaires, objets ou témoignages. Rien n’est faux, même quand deux phrases semblent s’opposer.",
    people: [
      { id: "marc", label: "Marc" },
      { id: "nina", label: "Nina" },
      { id: "leila", label: "Leïla" },
      { id: "hugo", label: "Hugo" },
    ],
    lieu: [
      { id: "phare", short: "Phare", at: "au phare" },
      { id: "gare", short: "Gare", at: "à la gare" },
      { id: "cafe", short: "Café", at: "au café" },
      { id: "musee", short: "Musée", at: "au musée" },
    ],
    moment: [
      { id: "h21", short: "21 h", label: "21 h", order: 0 },
      { id: "h22", short: "22 h", label: "22 h", order: 1 },
      { id: "h23", short: "23 h", label: "23 h", order: 2 },
      { id: "h24", short: "Minuit", label: "minuit", order: 3 },
    ],
    objet: [
      { id: "cle", short: "Clé", obj: "la clé" },
      { id: "carnet", short: "Carnet", obj: "le carnet" },
      { id: "echarpe", short: "Écharpe", obj: "l’écharpe" },
      { id: "lanterne", short: "Lanterne", obj: "la lanterne" },
    ],
  },
  {
    id: "train",
    title: "Le train de 19 h 12",
    intro:
      "Quatre voyageurs, quatre wagons, quatre heures de montée, quatre bagages. Le contrôleur n’a gardé que des bribes, réparties entre vous.",
    people: [
      { id: "anna", label: "Anna" },
      { id: "basile", label: "Basile" },
      { id: "camille", label: "Camille" },
      { id: "dario", label: "Dario" },
    ],
    lieu: [
      { id: "a", short: "Voiture A", at: "en voiture A" },
      { id: "b", short: "Voiture B", at: "en voiture B" },
      { id: "bar", short: "Wagon-bar", at: "au wagon-bar" },
      { id: "fourgon", short: "Fourgon", at: "au fourgon" },
    ],
    moment: [
      { id: "m1", short: "Lyon", label: "à Lyon", order: 0 },
      { id: "m2", short: "Mâcon", label: "à Mâcon", order: 1 },
      { id: "m3", short: "Dijon", label: "à Dijon", order: 2 },
      { id: "m4", short: "Sens", label: "à Sens", order: 3 },
    ],
    objet: [
      { id: "violon", short: "Violon", obj: "le violon" },
      { id: "carte", short: "Carte", obj: "la carte" },
      { id: "thermos", short: "Thermos", obj: "le thermos" },
      { id: "plaid", short: "Plaid", obj: "le plaid" },
    ],
  },
  {
    id: "vernissage",
    title: "Le vernissage",
    intro:
      "Quatre invités ont été vus dans la galerie. Chacun dans une salle, à un moment, avec un accessoire. Les cartons d’invitation se contredisent jusqu’à ce qu’on les réunisse.",
    people: [
      { id: "iris", label: "Iris" },
      { id: "joan", label: "Joan" },
      { id: "kenza", label: "Kenza" },
      { id: "lars", label: "Lars" },
    ],
    lieu: [
      { id: "bleu", short: "Salle bleue", at: "dans la salle bleue" },
      { id: "cour", short: "Cour", at: "dans la cour" },
      { id: "reserve", short: "Réserve", at: "dans la réserve" },
      { id: "toit", short: "Toit", at: "sur le toit" },
    ],
    moment: [
      { id: "t1", short: "18 h", label: "à 18 h", order: 0 },
      { id: "t2", short: "18 h 30", label: "à 18 h 30", order: 1 },
      { id: "t3", short: "19 h", label: "à 19 h", order: 2 },
      { id: "t4", short: "19 h 30", label: "à 19 h 30", order: 3 },
    ],
    objet: [
      { id: "badge", short: "Badge", obj: "le badge rouge" },
      { id: "verre", short: "Verre", obj: "le verre noir" },
      { id: "catalogue", short: "Catalogue", obj: "le catalogue" },
      { id: "fleur", short: "Fleur", obj: "la fleur séchée" },
    ],
  },
  {
    id: "cuisine",
    title: "La cuisine du réveillon",
    intro:
      "Quatre proches sont passés par la cuisine. Chacun à un poste, à une heure, avec un ustensile. Personne n’a vu la scène entière.",
    people: [
      { id: "maud", label: "Maud" },
      { id: "noel", label: "Noé" },
      { id: "olga", label: "Olga" },
      { id: "paul", label: "Paul" },
    ],
    lieu: [
      { id: "four", short: "Four", at: "au four" },
      { id: "evier", short: "Évier", at: "à l’évier" },
      { id: "plan", short: "Plan de travail", at: "au plan de travail" },
      { id: "garde", short: "Garde-manger", at: "au garde-manger" },
    ],
    moment: [
      { id: "h1", short: "16 h", label: "à 16 h", order: 0 },
      { id: "h2", short: "17 h", label: "à 17 h", order: 1 },
      { id: "h3", short: "18 h", label: "à 18 h", order: 2 },
      { id: "h4", short: "19 h", label: "à 19 h", order: 3 },
    ],
    objet: [
      { id: "fouet", short: "Fouet", obj: "le fouet" },
      { id: "louche", short: "Louche", obj: "la louche" },
      { id: "torche", short: "Torche", obj: "la torche" },
      { id: "casserole", short: "Casserole", obj: "la casserole" },
    ],
  },
  {
    id: "obs",
    title: "L’observatoire",
    intro:
      "Quatre astronomes amateurs se sont relayés. Un dôme, une heure, un instrument chacun. Le carnet de bord est en morceaux.",
    people: [
      { id: "rose", label: "Rose" },
      { id: "sami", label: "Sami" },
      { id: "thea", label: "Théa" },
      { id: "umar", label: "Umar" },
    ],
    lieu: [
      { id: "dome", short: "Dôme", at: "sous le dôme" },
      { id: "terrasse", short: "Terrasse", at: "sur la terrasse" },
      { id: "bureau", short: "Bureau", at: "au bureau" },
      { id: "cave", short: "Chambre noire", at: "dans la chambre noire" },
    ],
    moment: [
      { id: "o1", short: "22 h", label: "à 22 h", order: 0 },
      { id: "o2", short: "23 h", label: "à 23 h", order: 1 },
      { id: "o3", short: "Minuit", label: "à minuit", order: 2 },
      { id: "o4", short: "1 h", label: "à 1 h", order: 3 },
    ],
    objet: [
      { id: "jumelles", short: "Jumelles", obj: "les jumelles" },
      { id: "filtre", short: "Filtre", obj: "le filtre rouge" },
      { id: "radio", short: "Radio", obj: "la radio" },
      { id: "thermos2", short: "Thermos", obj: "le thermos" },
    ],
  },
  {
    id: "marche",
    title: "Le marché couvert",
    intro:
      "Quatre commerçants ont quitté leur stand une fois dans la matinée. Stand, heure, objet oublié : le gardien n’a que vos versions.",
    people: [
      { id: "vera", label: "Véra" },
      { id: "walid", label: "Walid" },
      { id: "xena", label: "Xena" },
      { id: "yann", label: "Yann" },
    ],
    lieu: [
      { id: "poisson", short: "Poissons", at: "au stand des poissons" },
      { id: "fleurs", short: "Fleurs", at: "au stand des fleurs" },
      { id: "pain", short: "Pain", at: "au stand du pain" },
      { id: "livres", short: "Livres", at: "au stand des livres" },
    ],
    moment: [
      { id: "a7", short: "7 h", label: "à 7 h", order: 0 },
      { id: "a8", short: "8 h", label: "à 8 h", order: 1 },
      { id: "a9", short: "9 h", label: "à 9 h", order: 2 },
      { id: "a10", short: "10 h", label: "à 10 h", order: 3 },
    ],
    objet: [
      { id: "caisse", short: "Caisse", obj: "la caisse" },
      { id: "tablier", short: "Tablier", obj: "le tablier" },
      { id: "chien", short: "Laisse", obj: "la laisse" },
      { id: "parapluie", short: "Parapluie", obj: "le parapluie" },
    ],
  },
];

type Sol = Record<Attr, number[]>;

const PERMS: number[][] = (() => {
  const out: number[][] = [];
  const cur: number[] = [];
  const used = [false, false, false, false];
  const rec = () => {
    if (cur.length === 4) {
      out.push([...cur]);
      return;
    }
    for (let i = 0; i < 4; i++) {
      if (used[i]) continue;
      used[i] = true;
      cur.push(i);
      rec();
      cur.pop();
      used[i] = false;
    }
  };
  rec();
  return out;
})();

function satisfies(sol: Sol, clue: Clue, orders: number[]): boolean {
  if (clue.k === "is") return sol[clue.attr][clue.p] === clue.v;
  if (clue.k === "not") return sol[clue.attr][clue.p] !== clue.v;
  if (clue.k === "pair" || clue.k === "unpair") {
    const p = sol[clue.a].findIndex((v) => v === clue.av);
    if (p < 0) return false;
    const same = sol[clue.b][p] === clue.bv;
    return clue.k === "pair" ? same : !same;
  }
  if (clue.k === "before") {
    return orders[sol.moment[clue.p]!]! < orders[sol.moment[clue.q]!]!;
  }
  return clue.vs.includes(sol[clue.attr][clue.p]!);
}

export function countTemoin(clues: Clue[], orders: number[], limit = 2): number {
  let n = 0;
  for (const lieu of PERMS) {
    for (const moment of PERMS) {
      for (const objet of PERMS) {
        const sol: Sol = { lieu, moment, objet };
        if (clues.every((c) => satisfies(sol, c, orders))) {
          n++;
          if (n >= limit) return n;
        }
      }
    }
  }
  return n;
}

type Draft = {
  k: Clue["k"];
  p?: number;
  q?: number;
  attr?: Attr;
  v?: number;
  a?: Attr;
  av?: number;
  b?: Attr;
  bv?: number;
  vs?: [number, number];
};

function texts(theme: Theme, draft: Draft): string {
  const clue = draft as Clue;
  const name = (p: number) => theme.people[p]!.label;
  if (clue.k === "is" && clue.attr === "lieu") return `${name(clue.p)} se trouvait ${theme.lieu[clue.v]!.at}.`;
  if (clue.k === "is" && clue.attr === "moment") return `${name(clue.p)} a été vu ${theme.moment[clue.v]!.label}.`;
  if (clue.k === "is" && clue.attr === "objet") return `${name(clue.p)} avait ${theme.objet[clue.v]!.obj}.`;
  if (clue.k === "not" && clue.attr === "lieu") return `${name(clue.p)} n’était pas ${theme.lieu[clue.v]!.at}.`;
  if (clue.k === "not" && clue.attr === "moment") return `${name(clue.p)} n’a pas été vu ${theme.moment[clue.v]!.label}.`;
  if (clue.k === "not" && clue.attr === "objet") return `${name(clue.p)} n’avait pas ${theme.objet[clue.v]!.obj}.`;
  if (clue.k === "pair") {
    const left =
      clue.a === "lieu"
        ? `La personne ${theme.lieu[clue.av]!.at}`
        : clue.a === "moment"
          ? `La personne vue ${theme.moment[clue.av]!.label}`
          : `La personne qui avait ${theme.objet[clue.av]!.obj}`;
    const right =
      clue.b === "lieu"
        ? `était ${theme.lieu[clue.bv]!.at}`
        : clue.b === "moment"
          ? `a été vue ${theme.moment[clue.bv]!.label}`
          : `avait ${theme.objet[clue.bv]!.obj}`;
    return `${left} ${right}.`;
  }
  if (clue.k === "unpair") {
    const left =
      clue.a === "lieu"
        ? `La personne ${theme.lieu[clue.av]!.at}`
        : clue.a === "moment"
          ? `La personne vue ${theme.moment[clue.av]!.label}`
          : `La personne qui avait ${theme.objet[clue.av]!.obj}`;
    const right =
      clue.b === "lieu"
        ? `n’était pas ${theme.lieu[clue.bv]!.at}`
        : clue.b === "moment"
          ? `n’a pas été vue ${theme.moment[clue.bv]!.label}`
          : `n’avait pas ${theme.objet[clue.bv]!.obj}`;
    return `${left} ${right}.`;
  }
  if (clue.k === "before") return `${name(clue.p)} précède ${name(clue.q)}.`;
  if (clue.k !== "either") return "";
  const [x, y] = clue.vs;
  if (clue.attr === "lieu") return `${name(clue.p)} était ${theme.lieu[x]!.at} ou ${theme.lieu[y]!.at}.`;
  if (clue.attr === "moment") return `${name(clue.p)} a été vu ${theme.moment[x]!.label} ou ${theme.moment[y]!.label}.`;
  return `${name(clue.p)} avait ${theme.objet[x]!.obj} ou ${theme.objet[y]!.obj}.`;
}

function withText(theme: Theme, clue: Draft): Clue {
  return { ...clue, text: texts(theme, clue) } as Clue;
}

function poolFor(theme: Theme, sol: Sol, rng: Rng): Clue[] {
  const raw: Draft[] = [];
  const attrs: Attr[] = ["lieu", "moment", "objet"];
  for (let p = 0; p < 4; p++) {
    for (const attr of attrs) {
      if (rng() < 0.45) raw.push({ k: "is", p, attr, v: sol[attr][p]! });
      for (let v = 0; v < 4; v++) {
        if (v !== sol[attr][p]) raw.push({ k: "not", p, attr, v });
      }
    }
  }
  const pairs: [Attr, Attr][] = [
    ["lieu", "objet"],
    ["lieu", "moment"],
    ["moment", "objet"],
  ];
  for (const [a, b] of pairs) {
    for (let p = 0; p < 4; p++) {
      raw.push({ k: "pair", a, av: sol[a][p]!, b, bv: sol[b][p]! });
      for (let v = 0; v < 4; v++) {
        if (v !== sol[b][p]) raw.push({ k: "unpair", a, av: sol[a][p]!, b, bv: v });
      }
    }
  }
  for (let p = 0; p < 4; p++) {
    for (let q = 0; q < 4; q++) {
      if (p === q) continue;
      if (theme.moment[sol.moment[p]!]!.order < theme.moment[sol.moment[q]!]!.order) {
        raw.push({ k: "before", p, q });
      }
    }
  }
  for (let p = 0; p < 4; p++) {
    for (const attr of attrs) {
      const others = [0, 1, 2, 3].filter((v) => v !== sol[attr][p]);
      const alt = pick(others, rng);
      raw.push({ k: "either", p, attr, vs: [sol[attr][p]!, alt].sort((x, y) => x - y) as [number, number] });
    }
  }
  return shuffle(raw, rng).map((c) => withText(theme, c));
}

function selectClues(pool: Clue[], orders: number[], rng: Rng): Clue[] | null {
  const chosen: Clue[] = [];
  for (const clue of shuffle(pool, rng)) {
    if (countTemoin(chosen, orders, 2) === 1) break;
    const sols = collect(chosen, orders, 8);
    if (sols.length <= 1) break;
    if (sols.some((s) => !satisfies(s, clue, orders))) chosen.push(clue);
    if (chosen.length > 20) break;
  }
  if (countTemoin(chosen, orders, 2) !== 1) return null;
  let guard = 0;
  while (guard++ < 40) {
    let removed = false;
    for (let i = 0; i < chosen.length; i++) {
      const trial = chosen.filter((_, j) => j !== i);
      if (countTemoin(trial, orders, 2) === 1) {
        chosen.splice(i, 1);
        removed = true;
        break;
      }
    }
    if (!removed) break;
  }
  return chosen;
}

function collect(clues: Clue[], orders: number[], limit: number): Sol[] {
  const out: Sol[] = [];
  for (const lieu of PERMS) {
    for (const moment of PERMS) {
      for (const objet of PERMS) {
        const sol: Sol = { lieu, moment, objet };
        if (clues.every((c) => satisfies(sol, c, orders))) {
          out.push(sol);
          if (out.length >= limit) return out;
        }
      }
    }
  }
  return out;
}

export type TemoinPuzzle = {
  theme: Theme;
  sol: Sol;
  hands: Record<string, Clue[]>;
  clues: Clue[];
};

export function buildTemoin(playerIds: string[], seed: number): TemoinPuzzle {
  for (let t = 0; t < 50; t++) {
    const rng = makeRng(seed + t * 97);
    const theme = pick(THEMES, rng);
    const orders = theme.moment.map((m) => m.order);
    const sol: Sol = {
      lieu: pick(PERMS, rng),
      moment: pick(PERMS, rng),
      objet: pick(PERMS, rng),
    };
    const clues = selectClues(poolFor(theme, sol, rng), orders, rng);
    if (!clues) continue;
    if (clues.length < playerIds.length || clues.length > 14) continue;
    if (countTemoin(clues, orders, 2) !== 1) continue;
    if (!clues.every((c) => satisfies(sol, c, orders))) continue;
    const hands = dealTemoin(clues, playerIds, orders, rng);
    if (!hands) continue;
    return { theme, sol, hands, clues };
  }
  throw new Error("Génération du Dernier Témoin impossible");
}

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "deduce" | "reveal";
  puzzle: TemoinPuzzle;
  marks: Record<string, "yes" | "no">;
  success: boolean;
};

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "deduce",
    puzzle: buildTemoin(playerIds, seed),
    marks: {},
    success: false,
  };
}

function markKey(cat: string, row: string, value: string) {
  return `${cat}:${row}:${value}`;
}

export const temoinEngine: Engine = {
  id: "dernier-temoin",
  min: 3,
  max: 7,
  create(playerIds, seed) {
    return fresh(playerIds, seed, 0, 1);
  },
  nudge(state) {
    return state;
  },
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed + s.round * 10007, s.score, s.round + 1) };
    }
    if (s.phase !== "deduce") return { state: s, error: "La grille est déjà révélée." };
    if (action.type === "cycle") {
      const theme = s.puzzle.theme;
      const cat = action.category as Attr;
      if (!["lieu", "moment", "objet"].includes(cat)) return { state: s, error: "Catégorie inconnue." };
      const people = theme.people.map((p) => p.id);
      const values = theme[cat].map((v) => v.id);
      if (!people.includes(action.row) || !values.includes(action.value)) {
        return { state: s, error: "Case inconnue." };
      }
      const key = markKey(cat, action.row, action.value);
      const cur = s.marks[key];
      const next = !cur ? "no" : cur === "no" ? "yes" : "";
      const marks = { ...s.marks };
      if (next === "") delete marks[key];
      else marks[key] = next;
      if (next === "yes") {
        for (const p of people) {
          if (p === action.row) continue;
          const k = markKey(cat, p, action.value);
          if (marks[k] === "yes") delete marks[k];
        }
        for (const v of values) {
          if (v === action.value) continue;
          const k = markKey(cat, action.row, v);
          if (marks[k] === "yes") delete marks[k];
        }
      }
      return { state: { ...s, marks } };
    }
    if (action.type === "submit") {
      const err = confirmError(ctx, playerId);
      if (err) return { state: s, error: err };
      const theme = s.puzzle.theme;
      const attrs: Attr[] = ["lieu", "moment", "objet"];
      for (const attr of attrs) {
        const used = new Set<string>();
        for (const person of theme.people) {
          const yes = theme[attr].filter((v) => s.marks[markKey(attr, person.id, v.id)] === "yes");
          if (yes.length !== 1) {
            return { state: s, error: `Il manque un choix unique pour ${person.label} (${labelAttr(attr)}).` };
          }
          if (used.has(yes[0]!.id)) return { state: s, error: "Deux personnes partagent la même case." };
          used.add(yes[0]!.id);
        }
      }
      const ok = theme.people.every((person, p) =>
        attrs.every((attr) => {
          const value = theme[attr][s.puzzle.sol[attr][p]!]!;
          return s.marks[markKey(attr, person.id, value.id)] === "yes";
        }),
      );
      return {
        state: { ...s, phase: "reveal", success: ok, score: s.score + (ok ? 1 : 0) },
      };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const theme = s.puzzle.theme;
    const attrs: Attr[] = ["lieu", "moment", "objet"];
    const truth: Record<string, Record<string, string>> = {};
    if (s.phase === "reveal") {
      for (const attr of attrs) {
        truth[attr] = {};
        theme.people.forEach((person, p) => {
          truth[attr]![person.id] = theme[attr][s.puzzle.sol[attr][p]!]!.id;
        });
      }
    }
    const game: TemoinView = {
      kind: "dernier-temoin",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        s.phase === "deduce"
          ? "Vos notes relèvent d’un seul domaine. Elles peuvent sembler contredire les autres : aucune n’est fausse. Reconstituez l’incident."
          : s.success
            ? "La soirée est reconstituée. Personne n’aurait pu le faire seul."
            : "Ce n’est pas la bonne reconstitution. Les notes réunies ne laissaient pourtant qu’une solution.",
      title: theme.title,
      intro: theme.intro,
      people: theme.people,
      categories: attrs.map((attr) => ({
        id: attr,
        label: labelAttr(attr),
        values: theme[attr].map((v) => ({ id: v.id, short: v.short })),
      })),
      domain: [...new Set((s.puzzle.hands[playerId] ?? []).map(domainOf))].join(", ") || "Témoignages",
      clues: (s.puzzle.hands[playerId] ?? []).map((c) => c.text),
      marks: s.marks,
      result:
        s.phase === "reveal"
          ? {
              success: s.success,
              outcome: incidentOf(s.puzzle),
              truth,
              archive: s.playerIds.flatMap((id) =>
                (s.puzzle.hands[id] ?? []).map((c) => ({ holder: nickname(ctx, id), text: c.text, domain: domainOf(c) })),
              ),
            }
          : null,
    };
    return { game, chatEnabled: true, chatHint: null };
  },
};

function labelAttr(attr: Attr): string {
  if (attr === "lieu") return "Lieu";
  if (attr === "moment") return "Moment";
  return "Objet";
}

export function domainOf(clue: Clue): string {
  if (clue.k === "before") return "Déplacements";
  if ((clue.k === "is" || clue.k === "not") && clue.attr === "lieu") return "Déplacements";
  if ((clue.k === "is" || clue.k === "not") && clue.attr === "moment") return "Horaires";
  if ((clue.k === "is" || clue.k === "not") && clue.attr === "objet") return "Objets";
  if (clue.k === "pair" || clue.k === "unpair") {
    if (clue.a === "moment" || clue.b === "moment") return "Horaires";
    if (clue.a === "objet" || clue.b === "objet") return "Objets";
  }
  return "Témoignages";
}

function dealTemoin(clues: Clue[], playerIds: string[], orders: number[], rng: Rng): Record<string, Clue[]> | null {
  const domains = [...new Set(clues.map(domainOf))];
  const tryDeal = (grouped: boolean) => {
    const hands: Record<string, Clue[]> = {};
    for (const id of playerIds) hands[id] = [];
    const ordered = grouped ? [...clues].sort((a, b) => domainOf(a).localeCompare(domainOf(b)) || domains.indexOf(domainOf(a))) : shuffle(clues, rng);
    ordered.forEach((clue, index) => {
      const owner = grouped ? playerIds[domains.indexOf(domainOf(clue)) % playerIds.length]! : playerIds[index % playerIds.length]!;
      hands[owner]!.push(clue);
    });
    if (playerIds.some((id) => hands[id]!.length === 0)) return null;
    if (playerIds.some((id) => countTemoin(hands[id]!, orders, 2) === 1)) return null;
    return hands;
  };
  return tryDeal(true) ?? tryDeal(false);
}

export function incidentOf(puzzle: TemoinPuzzle): string {
  const { theme, sol } = puzzle;
  let latest = 0;
  for (let p = 1; p < 4; p++) {
    if (theme.moment[sol.moment[p]!]!.order > theme.moment[sol.moment[latest]!]!.order) latest = p;
  }
  const order = [0, 1, 2, 3].sort(
    (a, b) => theme.moment[sol.moment[a]!]!.order - theme.moment[sol.moment[b]!]!.order,
  );
  const sequence = order
    .map(
      (p) =>
        `${theme.people[p]!.label} ${theme.moment[sol.moment[p]!]!.label}, ${theme.lieu[sol.lieu[p]!]!.at}, avec ${theme.objet[sol.objet[p]!]!.obj}`,
    )
    .join(" → ");
  return `${sequence}. ${theme.people[latest]!.label} est la dernière personne sur les lieux, avec ${theme.objet[sol.objet[latest]!]!.obj}. Les notes semblaient se contredire : elles étaient toutes vraies.`;
}

export function temoinOrders(puzzle: TemoinPuzzle): number[] {
  return puzzle.theme.moment.map((m) => m.order);
}
