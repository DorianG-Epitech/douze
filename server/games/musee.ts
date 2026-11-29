import type { Action, MuseeView, MuseumWork } from "../../lib/protocol";
import type { Engine, Projection } from "../engine";
import { nickname } from "../engine";

const ROOMS = ["Vestibule", "Galerie nord", "Galerie sud", "Réserve", "Jardin", "Toit"];
const CONCRETE = new Set(
  `table chaise mer horloge clef clé lampe bateau voiture chien chat pain fromage robe chaussure livre stylo porte fenetre fenêtre arbre fleur pierre soleil lune étoile etoile poisson oiseau train bus vélo velo maison appartement musée musee tableau statue photo téléphone telephone ordinateur assiette verre bouteille pomme banane montagne rivière riviere lac plage forêt foret volcan phare pont route jardin lit oreiller manteau chapeau sac valise couteau fourchette`
    .split(/\s+/),
);

function normToken(word: string) {
  return word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z]/g, "");
}

function concreteHit(text: string): string | null {
  for (const word of text.split(/[^A-Za-zÀ-ÿ]+/)) {
    const token = normToken(word);
    if (token.length > 2 && CONCRETE.has(token)) return word;
  }
  return null;
}

type State = {
  round: number;
  score: number;
  seed: number;
  playerIds: string[];
  phase: "describe" | "build" | "reveal";
  describerId: string;
  description: string;
  intent: string;
  turn: number;
  works: MuseumWork[];
  success: boolean;
};

function fresh(playerIds: string[], seed: number, score: number, round: number): State {
  return {
    round,
    score,
    seed,
    playerIds,
    phase: "describe",
    describerId: playerIds[(round - 1) % playerIds.length]!,
    description: "",
    intent: "",
    turn: 0,
    works: [],
    success: false,
  };
}

function visitors(s: State) {
  return s.playerIds.filter((id) => id !== s.describerId);
}

export const museeEngine: Engine = {
  id: "musee-invisible",
  min: 3,
  max: 8,
  create: (ids, seed) => fresh(ids, seed, 0, 1),
  reduce(state, playerId, action: Action, ctx) {
    const s = state as State;
    if (action.type === "next-round") {
      if (s.phase !== "reveal") return { state: s, error: "La manche n’est pas terminée." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    if (action.type === "skip-round") {
      if (ctx.players.find((p) => p.id === s.describerId)?.connected) return { state: s, error: "Le descripteur est encore là." };
      return { state: fresh(s.playerIds, s.seed, s.score, s.round + 1) };
    }
    if (action.type === "museum-describe") {
      if (s.phase !== "describe" || playerId !== s.describerId) return { state: s, error: "Seul le descripteur ouvre le musée." };
      const text = action.text.trim().replace(/\s+/g, " ");
      const intent = action.intent.trim().replace(/\s+/g, " ");
      if (text.length < 20 || text.length > 180) return { state: s, error: "La description tient en une phrase, de 20 à 180 caractères." };
      if (intent.length < 3 || intent.length > 80) return { state: s, error: "Notez pour vous l’objet concret, en quelques mots." };
      const hit = concreteHit(text);
      if (hit) return { state: s, error: `« ${hit} » est trop concret. Décrivez la fonction, pas la chose.` };
      const leaked = intent.split(/\s+/).some((word) => word.length > 3 && normToken(text).includes(normToken(word)));
      if (leaked) return { state: s, error: "Votre description reprend un mot de l’objet secret." };
      return { state: { ...s, description: text, intent, phase: "build", turn: 0 } };
    }
    if (action.type === "museum-add") {
      const list = visitors(s);
      const actor = list[s.turn % list.length];
      if (s.phase !== "build" || actor !== playerId) return { state: s, error: "Ce n’est pas votre tour d’ajouter au musée." };
      const imagined = action.imagined.trim().replace(/\s+/g, " ");
      const neighbor = action.neighbor.trim().replace(/\s+/g, " ");
      if (!ROOMS.includes(action.room)) return { state: s, error: "Cette salle n’existe pas." };
      if (imagined.length < 2 || imagined.length > 60) return { state: s, error: "Nommez l’objet imaginé en quelques mots." };
      if (neighbor.length < 10 || neighbor.length > 140) return { state: s, error: "Proposez une œuvre voisine, en une phrase." };
      const works = [...s.works, { id: `w${s.works.length}`, author: nickname(ctx, playerId), imagined, room: action.room, neighbor }];
      return { state: { ...s, works, turn: s.turn + 1, phase: "build" } };
    }
    if (action.type === "museum-judge") {
      if (playerId !== s.describerId || s.works.length < visitors(s).length) return { state: s, error: "Le musée n’est pas encore complet." };
      return { state: { ...s, phase: "reveal", success: action.match, score: s.score + (action.match ? 1 : 0) } };
    }
    return { state: s, error: "Action impossible." };
  },
  project(state, playerId, ctx): Projection {
    const s = state as State;
    const list = visitors(s);
    const complete = s.phase === "build" && s.turn >= list.length;
    const actor = s.phase === "build" && !complete ? list[s.turn % list.length]! : null;
    const role = playerId === s.describerId ? "descripteur" : "visiteur";
    const game: MuseeView = {
      kind: "musee-invisible",
      round: s.round,
      score: s.score,
      phase: s.phase,
      coach:
        s.phase === "describe"
          ? role === "descripteur"
            ? "Décrivez une œuvre sans nom concret. Notez à part ce que c’est vraiment."
            : `${nickname(ctx, s.describerId)} prépare une œuvre qu’aucun nom concret ne doit trahir.`
          : complete
            ? role === "descripteur"
              ? "Le musée est complet. Dites s’il rejoint votre intention."
              : "Le descripteur juge si le musée tient avec ce qu’il avait en tête."
            : s.phase === "build"
              ? actor === playerId
                ? "Imaginez l’objet, donnez-lui une salle, puis une œuvre qui pourrait exister à côté."
                : `${nickname(ctx, actor!)} place la suite du musée.`
              : s.success
                ? "Le musée tenait debout."
                : "Le musée n’a pas rejoint l’intention.",
      role,
      descripteur: nickname(ctx, s.describerId),
      turnName: actor ? nickname(ctx, actor) : null,
      yourTurn: actor === playerId,
      description: s.description || null,
      intent: role === "descripteur" || s.phase === "reveal" ? s.intent || null : null,
      rooms: ROOMS,
      works: s.works,
      blocked: false,
      result: s.phase === "reveal" ? { success: s.success, intent: s.intent, description: s.description } : null,
    };
    const chatEnabled = role !== "descripteur" || s.phase === "reveal";
    return { game, chatEnabled, chatHint: chatEnabled ? null : "Le descripteur ne parle pas en dehors de sa phrase abstraite." };
  },
};
