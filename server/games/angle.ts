import type { Action, AngleView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { nickname } from "../engine";
import { makeRng, pick, shuffle } from "../rng";

const ATTRS = [
  { id: "forme", label: "Forme" },
  { id: "couleur", label: "Couleur" },
  { id: "comportement", label: "Comportement" },
  { id: "milieu", label: "Milieu" },
  { id: "taille", label: "Taille" },
  { id: "voix", label: "Voix" },
] as const;

type AttrId = (typeof ATTRS)[number]["id"];
type Creature = { name: string } & Record<AttrId, string>;

const CREATURES: Creature[] = [
  { name: "Veilleur de brume", forme: "ovale sans pattes", couleur: "gris perle", comportement: "s’immobilise si on le regarde", milieu: "les toits après la pluie", taille: "un gros chien", voix: "un souffle de tuyau" },
  { name: "Pique-lanterne", forme: "aiguille dressée", couleur: "cuivre", comportement: "tourne autour des lampes", milieu: "les caves humides", taille: "une main", voix: "un tic-tac" },
  { name: "Nageuse de poussière", forme: "ruban plat", couleur: "ocre", comportement: "fuit les courants d’air", milieu: "sous les lits", taille: "un avant-bras", voix: "un froissement" },
  { name: "Gardien d’escalier", forme: "cube mou", couleur: "bleu encre", comportement: "compte les marches", milieu: "les cages d’escalier", taille: "un tabouret", voix: "un murmure de nombres" },
  { name: "Tisseuse de givre", forme: "étoile à six branches", couleur: "blanc cassé", comportement: "recouvre ce qui reste immobile", milieu: "les vitres du nord", taille: "une assiette", voix: "un crissement fin" },
  { name: "Porteur d’échos", forme: "sphère creuse", couleur: "vert bouteille", comportement: "répète le dernier mot", milieu: "les puits", taille: "un ballon", voix: "la voix de qui lui parle" },
  { name: "Dormeur de quai", forme: "long cylindre", couleur: "noir mat", comportement: "ne bouge qu’à marée haute", milieu: "sous les pontons", taille: "un phoque", voix: "un clapotis" },
  { name: "Collectionneur d’ombres", forme: "silhouette plate", couleur: "violet sombre", comportement: "se pose sur les murs au soleil", milieu: "les cours intérieures", taille: "un enfant", voix: "aucun son" },
  { name: "Horloger sauvage", forme: "rouage vivant", couleur: "or terne", comportement: "ralentit quand on s’énerve", milieu: "les greniers", taille: "une montre à gousset", voix: "un carillon fêlé" },
  { name: "Mendiante de sel", forme: "coquille ouverte", couleur: "rose pâle", comportement: "suit les larmes", milieu: "les cuisines la nuit", taille: "une soucoupe", voix: "un petit claquement" },
];

const RULES = [
  { id: "mots", label: "Cinq mots maximum.", rule: "max-5" },
  { id: "comme", label: "Une métaphore : employez « comme », en douze mots au plus.", rule: "comme" },
  { id: "quatre", label: "Exactement quatre mots.", rule: "exact-4" },
  { id: "interdit", label: "N’employez aucun mot de la valeur secrète.", rule: "forbid" },
  { id: "initiale", label: "Aucun mot ne commence par l’initiale du premier mot secret.", rule: "initial" },
  { id: "question", label: "Une seule question, dix mots maximum.", rule: "question" },
] as const;

function words(text: string) {
  return text.trim().replace(/\s+/g, " ").split(" ").filter(Boolean);
}

function norm(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

function violates(text: string, rule: (typeof RULES)[number]["rule"], value: string): string | null {
  const list = words(text);
  if (list.length < 2) return "Deux mots au minimum.";
  if (rule === "max-5" && list.length > 5) return "Cinq mots maximum.";
  if (rule === "exact-4" && list.length !== 4) return "Exactement quatre mots.";
  if (rule === "comme" && (!/\bcomme\b/i.test(text) || list.length > 12)) return "Employez « comme », en douze mots au plus.";
  if (rule === "question" && (!text.trim().endsWith("?") || list.length > 10)) return "Une question, dix mots maximum.";
  if (rule === "forbid") {
    const banned = norm(value).split(/[^a-z]+/).filter((w) => w.length > 2);
    const said = norm(text);
    if (banned.some((word) => said.includes(word))) return "Vous avez nommé la valeur, ou l’un de ses mots.";
  }
  if (rule === "initial") {
    const initial = norm(value).replace(/[^a-z]/g, "")[0];
    if (initial && list.some((word) => norm(word).startsWith(initial))) return "Un mot commence par l’initiale interdite.";
  }
  return null;
}

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "describe" | "assemble" | "reveal";
  creature: Creature;
  attrs: AttrId[];
  owner: Record<string, string[]>;
  ruleByPlayer: Record<string, (typeof RULES)[number]>;
  texts: Record<string, string>;
  draft: Record<string, string | null>;
  success: boolean;
};

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  const rng = makeRng(seed + round * 19);
  const creature = pick(CREATURES, rng);
  const core = ATTRS.slice(0, 4).map((attr) => attr.id);
  const attrs = playerIds.length >= 4 ? core : core.slice(0, playerIds.length);
  const rules = shuffle([...RULES], rng);
  const owner: Record<string, string[]> = {};
  for (const attr of attrs) owner[attr] = [];
  const ruleByPlayer: State["ruleByPlayer"] = {};
  playerIds.forEach((id, index) => {
    owner[attrs[index % attrs.length]!]!.push(id);
    ruleByPlayer[id] = rules[index % rules.length]!;
  });
  const draft: Record<string, string | null> = {};
  for (const attr of attrs) draft[attr] = null;
  return { round, score, seed, playerIds, phase: "describe", creature, attrs, owner, ruleByPlayer, texts: {}, draft, success: false };
}

function optionsFor(attr: AttrId) {
  return [...new Set(CREATURES.map((creature) => creature[attr]))];
}

export const angleEngine: Engine = {
  id: "angle-mort",
  min: 3,
  max: 6,
  create: (ids, seed) => fresh(ids, seed, 0, 1),
  reduce(state, playerId, action: Action) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    const mine = s.attrs.find((attr) => s.owner[attr]?.includes(playerId));
    if (action.type === "describe") {
      if (s.phase !== "describe" || !mine) return { state: s, error: "Vous n’avez plus rien à décrire." };
      const problem = violates(action.text, s.ruleByPlayer[playerId]!.rule, s.creature[mine]);
      if (problem) return { state: s, error: problem };
      const texts = { ...s.texts, [playerId]: action.text.trim().replace(/\s+/g, " ") };
      const phase = s.playerIds.every((id) => texts[id]) ? "assemble" : "describe";
      return { state: { ...s, texts, phase } };
    }
    if (action.type === "set-field") {
      if (s.phase !== "assemble") return { state: s, error: "Les descriptions ne sont pas toutes posées." };
      if (!s.attrs.includes(action.field as AttrId)) return { state: s, error: "Attribut inconnu." };
      if (s.owner[action.field]?.includes(playerId)) return { state: s, error: "Quelqu’un d’autre doit inscrire ce que vous avez décrit." };
      if (action.value && !optionsFor(action.field as AttrId).includes(action.value)) return { state: s, error: "Valeur inconnue." };
      return { state: { ...s, draft: { ...s.draft, [action.field]: action.value } } };
    }
    if (action.type === "submit") {
      if (s.phase !== "assemble") return { state: s, error: "Il reste des descriptions à écrire." };
      if (s.attrs.some((attr) => !s.draft[attr])) return { state: s, error: "Chaque caractéristique doit être remplie." };
      const success = s.attrs.every((attr) => s.draft[attr] === s.creature[attr]);
      return { state: { ...s, phase: "reveal", success, score: s.score + (success ? 1 : 0) } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const mine = s.attrs.find((attr) => s.owner[attr]?.includes(playerId)) ?? null;
    const rule = s.ruleByPlayer[playerId];
    const game: AngleView = {
      kind: "angle-mort",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        s.phase === "describe"
          ? "Vous ne connaissez qu’une caractéristique. Décrivez-la sous votre contrainte : le salon est fermé."
          : s.phase === "assemble"
            ? "Lisez les descriptions. Remplissez les caractéristiques que vous ne détenez pas."
            : s.success
              ? "La créature est reconstituée."
              : "Ce n’est pas la bonne créature.",
      title: "La même créature",
      prompt: "Chacun n’en voit qu’un aspect, et ne peut pas le dire n’importe comment.",
      mine: mine && rule ? { attribute: mine, attributeLabel: ATTRS.find((a) => a.id === mine)!.label, value: s.creature[mine], constraint: rule.label, rule: rule.rule } : null,
      statements: s.playerIds.filter((id) => s.texts[id]).map((id) => ({
        author: nickname(ctx, id),
        attributeLabel: ATTRS.find((a) => a.id === s.attrs.find((attr) => s.owner[attr]?.includes(id)))!.label,
        text: s.texts[id]!,
      })),
      fields: s.attrs.map((attr) => ({
        id: attr,
        label: ATTRS.find((a) => a.id === attr)!.label,
        options: optionsFor(attr),
        value: s.draft[attr] ?? null,
        mine: s.owner[attr]?.includes(playerId) ?? false,
      })),
      yourText: s.texts[playerId] ?? null,
      result: s.phase === "reveal" ? { success: s.success, name: s.creature.name, truth: s.attrs.map((attr) => ({ label: ATTRS.find((a) => a.id === attr)!.label, value: s.creature[attr] })) } : null,
    };
    return { game, chatEnabled: false, chatHint: "Pas de salon : seule votre description contrainte circule." };
  },
};
