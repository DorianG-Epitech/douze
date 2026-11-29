import type { Action, ChaineView } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { confirmError } from "../engine";
import { makeRng, pick, shuffle } from "../rng";

const CHAINS: { situation: string; steps: string[] }[] = [
  {
    situation: "Une ville entière se retrouve sans ombre.",
    steps: [
      "Une éclipse s’installe à l’aube et ne se termine pas.",
      "Les oiseaux se posent et refusent de repartir.",
      "Les gens sortent avec des lampes en plein jour.",
      "Un enfant montre le sol : son ombre n’est plus là.",
      "La place se vide, personne ne se voit marcher.",
      "La ville entière n’a plus d’ombre.",
    ],
  },
  {
    situation: "Le phare s’éteint, et les bateaux sont enfin en sécurité.",
    steps: [
      "La tempête déplace le mécanisme du phare d’un quart de tour.",
      "Le faisceau désigne désormais les récifs, pas le chenal.",
      "Deux coques suivent la lumière et talonnent.",
      "Le gardien comprend que son feu ment.",
      "Il coupe la lampe plutôt que de continuer à guider vers les rochers.",
      "Les bateaux reprennent le balisage de secours, qui est juste.",
    ],
  },
  {
    situation: "Le maire démissionne à cause d’un pigeon.",
    steps: [
      "Un pigeon vole un croissant devant la boulangerie centrale.",
      "La photo circule avant midi.",
      "On y voit, derrière l’oiseau, les rayons vides du dépôt municipal.",
      "Le croissant devient le symbole d’une pénurie niée la veille.",
      "Les boulangers ferment ensemble.",
      "Le maire démissionne.",
    ],
  },
  {
    situation: "Le bac du lycée est reporté à cause d’un violon.",
    steps: [
      "L’accompagnateur pose son violon au café, le temps de payer.",
      "Il repart sans l’étui.",
      "L’épreuve de musique l’attend, et personne d’autre ne peut jouer la réduction.",
      "Le café est fermé pour inventaire quand il revient.",
      "Le rectorat n’a plus d’horaire de repli dans la journée.",
      "Le bac est reporté.",
    ],
  },
  {
    situation: "Une bibliothèque ouvre toute la nuit.",
    steps: [
      "Un lecteur s’endort en réserve après la fermeture.",
      "L’alarme, branchée sur la porte close, ne sonne pas.",
      "À minuit il cherche la sortie et allume la salle de lecture.",
      "Un voisin croit à un incendie et appelle.",
      "Les pompiers trouvent un homme, pas un feu, et la direction est réveillée.",
      "Pour ne pas le mettre dehors sans témoin, on laisse la bibliothèque ouverte jusqu’au matin.",
    ],
  },
  {
    situation: "Le train de 8 h 12 part avec une heure d’avance.",
    steps: [
      "Un chat s’endort sur le clavier de la régulatrice.",
      "Une touche reste enfoncée et avance tous les horaires d’une heure.",
      "Le conducteur reçoit l’ordre de départ sans lever les yeux.",
      "Les quais sont encore vides.",
      "Personne n’arrête le convoi avant le tunnel.",
      "Le train de 8 h 12 est déjà loin à 7 h 12.",
    ],
  },
];

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "order" | "reveal";
  situation: string;
  steps: string[];
  owner: Record<string, number>;
  slots: (number | null)[];
  success: boolean;
};

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  const rng = makeRng(seed + round * 23);
  const card = pick(CHAINS, rng);
  const steps = card.steps.slice(0, playerIds.length);
  const order = shuffle(playerIds, rng);
  const owner: Record<string, number> = {};
  order.forEach((id, index) => {
    owner[id] = index;
  });
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "order",
    situation: card.situation,
    steps,
    owner,
    slots: steps.map(() => null),
    success: false,
  };
}

function roleFor(count: number, index: number) {
  if (index === 0) return "Cause initiale";
  if (index === count - 1) return "Situation finale";
  if (count >= 4 && index === 1) return "Conséquence";
  return "Événement intermédiaire";
}

export function knownOrder(situation: string) {
  return CHAINS.find((card) => card.situation === situation)?.steps;
}

export const chaineEngine: Engine = {
  id: "chaine-causale",
  min: 3,
  max: 6,
  create: (ids, seed) => fresh(ids, seed, 0, 1),
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    if (action.type === "order-slot") {
      if (s.phase !== "order") return { state: s, error: "L’ordre est déjà figé." };
      if (action.slot < 0 || action.slot >= s.steps.length) return { state: s, error: "Case inconnue." };
      const slots = [...s.slots];
      const previous = slots.indexOf(s.owner[playerId]!);
      if (previous >= 0) slots[previous] = null;
      const occupant = s.playerIds.find((id) => slots[action.slot] === s.owner[id]);
      if (occupant) slots[action.slot] = null;
      slots[action.slot] = s.owner[playerId]!;
      if (occupant && occupant !== playerId) {
        /* their card returns to hand */
      }
      return { state: { ...s, slots } };
    }
    if (action.type === "submit") {
      const err = confirmError(ctx, playerId);
      if (err) return { state: s, error: err };
      if (s.slots.some((slot) => slot === null)) return { state: s, error: "Chaque étape doit être placée." };
      const success = s.slots.every((step, index) => step === index);
      return { state: { ...s, phase: "reveal", success, score: s.score + (success ? 1 : 0) } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId): Projection {
    const s = state as State;
    const game: ChaineView = {
      kind: "chaine-causale",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        s.phase === "order"
          ? "Vous tenez une seule étape. Posez-la dans la chaîne. L’ordre causal est unique."
          : s.success
            ? "La chaîne est dans le bon ordre."
            : "L’ordre causal était un autre.",
      situation: s.situation,
      mine: s.phase === "reveal" ? null : s.steps[s.owner[playerId]!]!,
      role: roleFor(s.steps.length, s.owner[playerId]!),
      slots: s.slots.map((step) => ({
        text: step === null ? null : s.steps[step]!,
        author: null,
        mine: step === s.owner[playerId],
      })),
      result: s.phase === "reveal" ? { success: s.success, order: s.steps } : null,
    };
    return { game, chatEnabled: true, chatHint: null };
  },
};
