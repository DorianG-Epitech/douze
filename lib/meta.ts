export type GameMeta = {
  slug: string;
  title: string;
  players: string;
  min: number;
  max: number;
  minutes: string;
  accent: string;
  pitch: string;
  steps: string[];
  constraint: string;
  scoring: string;
  example: string;
};

export const GAMES: GameMeta[] = [
  {
    slug: "signal-perdu",
    title: "Signal Perdu",
    players: "2–6",
    min: 2,
    max: 6,
    minutes: "15 min",
    accent: "#c24d2c",
    pitch: "Cinq symboles abstraits, plusieurs sens chacun. Une partie de ces sens change à chaque manche.",
    steps: [
      "Quatre situations sont tirées. Les récepteurs les voient toutes. L’émetteur n’en voit qu’une.",
      "Un lexique commun donne à chaque symbole deux sens possibles. Ce lexique est le seul dictionnaire : on n’a pas le droit de le figer dans le salon.",
      "L’émetteur envoie exactement cinq symboles, sans écrire.",
      "Les autres interprètent la combinaison et votent. La majorité l’emporte.",
      "À la manche suivante, certains sens changent. Le langage qui a tenu doit être réappris.",
    ],
    constraint: "Exactement cinq symboles. L’émetteur ne parle pas. Personne n’écrit « ce symbole signifie ».",
    scoring: "Un point si la situation est retrouvée. Le lexique survit d’une manche à l’autre, amputé.",
    example:
      "« Un astronaute est coincé dans une station spatiale. » Le cercle veut dire à la fois île et œil. La manche d’après, île a disparu du lexique.",
  },
  {
    slug: "angle-mort",
    title: "Angle Mort",
    players: "3–6",
    min: 3,
    max: 6,
    minutes: "10 min",
    accent: "#1f6a4a",
    pitch: "La même créature. Chacun n’en connaît qu’un aspect, et ne peut pas le dire normalement.",
    steps: [
      "Une créature est tirée. Les aspects sont la forme, la couleur, le comportement et le milieu.",
      "Chaque joueur n’en connaît qu’un. Au-delà de quatre, un aspect est partagé, avec une autre contrainte.",
      "Les contraintes diffèrent : mots interdits, phrase limitée, métaphore avec « comme ».",
      "Le salon est fermé. Seule la description contrainte circule.",
      "On reconstitue l’objet : personne ne remplit la case qu’il connaît.",
    ],
    constraint: "Interdit de nommer sa valeur, ou bien cinq mots, ou bien une métaphore. Jamais les trois en même temps.",
    scoring: "Un point si la créature reconstituée est exacte.",
    example:
      "Bao connaît « gris perle » et n’a pas le droit d’employer ces mots. Il écrit « comme un ciel avant l’orage ». Les autres posent la couleur.",
  },
  {
    slug: "frequence-fantome",
    title: "Fréquence Fantôme",
    players: "3–8",
    min: 3,
    max: 8,
    minutes: "15 min",
    accent: "#2c6eaa",
    pitch: "Faire entendre une notion abstraite : écart, éclat, durée, poids, persistance, répétition.",
    steps: [
      "Cinq notions sont proposées. L’émetteur n’en connaît qu’une : nostalgie, urgence, injustice…",
      "Il compose quatre à huit sons. Court, long, silence, rythme. Ils expriment des relations, pas des mots.",
      "Il peut écouter avant d’envoyer. Les autres réécoutent autant qu’ils veulent.",
      "Ils votent la notion. La majorité décide.",
      "Le rôle d’émetteur tourne.",
    ],
    constraint: "L’émetteur ne parle pas. Le Web Audio est son canal, avec une trace visuelle si le son manque.",
    scoring: "Un point si la notion est reconnue.",
    example:
      "Pour « nostalgie », l’émetteur envoie écart, durée, écart, persistance. La table écarte l’urgence.",
  },
  {
    slug: "paradoxe",
    title: "Paradoxe",
    players: "3–6",
    min: 3,
    max: 6,
    minutes: "15 min",
    accent: "#a56b12",
    pitch: "Une règle secrète sur des combinaisons de trois éléments. Le site ne dit que oui ou non.",
    steps: [
      "Chaque élément a une catégorie, une couleur, une taille, et il est vivant ou non.",
      "Deux combinaisons valides et deux invalides sont montrées. La règle reste cachée.",
      "Vous proposez trois éléments. Moins vous essayez, plus la manche vaut. Huit essais au plus.",
      "Chacun a un indice partiel. Le recopier dans le salon est refusé.",
      "Puis six combinaisons nouvelles sont à classer. Sans-faute seulement.",
    ],
    constraint: "L’application répond uniquement OUI ou NON. L’indice privé ne se révèle pas tel quel.",
    scoring: "Le sans-faute marque d’autant plus que les essais ont été peu nombreux.",
    example:
      "OUI : pomme + cerise + vélo, si exactement deux partagent une couleur. NON : chien + table + avion, trois couleurs.",
  },
  {
    slug: "dernier-temoin",
    title: "Le Dernier Témoin",
    players: "3–7",
    min: 3,
    max: 7,
    minutes: "20 min",
    accent: "#6d4ca8",
    pitch: "Un incident, quatre domaines de notes. Elles ont l’air de se contredire. Aucune n’est fausse.",
    steps: [
      "Les notes sont réparties en déplacements, horaires, objets et témoignages.",
      "Chacun n’a qu’un domaine, ou une part. Réunies, elles ne laissent qu’une suite.",
      "La grille se remplit ensemble : vide, barré, choisi.",
      "L’hôte valide. La révélation donne la séquence dans l’ordre du temps.",
    ],
    constraint: "Les notes restent privées jusqu’à la fin. Ce qui semble contradictoire doit être reconcilié, pas jeté.",
    scoring: "Un point si la reconstitution est exacte. Le solveur a vérifié qu’elle était unique.",
    example:
      "« Marc n’était pas au phare » et « la personne au phare avait la lanterne » coexistent. La séquence dit qui est passé en dernier, et avec quoi.",
  },
  {
    slug: "incompatibles",
    title: "Incompatibles",
    players: "3–6",
    min: 3,
    max: 6,
    minutes: "10 min",
    accent: "#a33b55",
    pitch: "Une couleur, une forme, un nombre, une position. Des indices qui ne valent qu’ensemble.",
    steps: [
      "Le repère bleu est au nord. Son opposé est le sud.",
      "Chaque joueur reçoit des indices différents : négations et conditionnelles.",
      "« Si la couleur est rouge, le nombre est pair » ne tranche rien tant qu’on ne sait pas la couleur.",
      "On pose les quatre propriétés. Une seule combinaison survit à toutes les notes.",
      "L’hôte valide.",
    ],
    constraint: "Aucune main ne suffit. Les conditionnelles ne deviennent utiles qu’avec les notes des autres.",
    scoring: "Un point si couleur, forme, nombre et position sont exacts.",
    example:
      "La forme n’est pas ronde. Si la couleur est rouge, le nombre est pair. La position est à l’opposé du repère bleu.",
  },
  {
    slug: "musee-invisible",
    title: "Le Musée Invisible",
    players: "3–8",
    min: 3,
    max: 8,
    minutes: "15 min",
    accent: "#1d7a84",
    pitch: "Une œuvre sans nom concret. Les autres l’imaginent, la placent, et inventent ses voisines.",
    steps: [
      "Le descripteur écrit une phrase sans nom concret, et note à part ce que c’est vraiment.",
      "Chacun son tour, les autres nomment l’objet imaginé, choisissent une salle, puis une œuvre qui pourrait être à côté.",
      "Le musée doit rester cohérent avec ce que les précédents ont déjà posé.",
      "Le descripteur dit si l’ensemble rejoint son intention, puis la révèle.",
    ],
    constraint: "Pas de table, de mer, d’horloge dans la phrase publique. Le descripteur ne bavarde pas à côté.",
    scoring: "Un point s’il reconnaît que le musée tient.",
    example:
      "« Un objet qui mesure le temps qui reste avant d’oublier quelqu’un. » Quelqu’un le place en galerie nord et lui donne pour voisine une œuvre de prénoms effacés.",
  },
  {
    slug: "chaine-causale",
    title: "Chaîne Causale",
    players: "3–6",
    min: 3,
    max: 6,
    minutes: "15 min",
    accent: "#4d6a22",
    pitch: "Une situation absurde. Chacun tient une étape secrète. Il faut les remettre dans l’ordre.",
    steps: [
      "La situation est publique. Une ville sans ombre, un phare qui ment, un maire et un pigeon.",
      "Chaque joueur reçoit une étape : cause initiale, conséquence, événement intermédiaire ou situation finale.",
      "On place les étapes sur la chaîne. Le texte n’apparaît qu’une fois posé.",
      "L’hôte valide. Un seul ordre est causal.",
    ],
    constraint: "Vous ne voyez que votre étape tant qu’elle n’est pas posée. Le rôle (cause, conséquence, intermédiaire, fin) est privé aussi.",
    scoring: "Un point si l’ordre est celui de la chaîne.",
    example:
      "« Une ville entière se retrouve sans ombre. » L’un a l’éclipse, l’autre l’enfant qui montre le sol, le dernier la ville sans ombre.",
  },
  {
    slug: "intrus-logique",
    title: "L’Intrus Logique",
    players: "3–8",
    min: 3,
    max: 8,
    minutes: "10 min",
    accent: "#8a5a2b",
    pitch: "Chacun a sa série. Plusieurs classements semblent tenir. Un seul est celui du concepteur.",
    steps: [
      "Chaque joueur reçoit une série de mots ou de concepts, pas la même.",
      "Quatre classifications sont proposées. Chacune explique au moins une série.",
      "Une seule explique toutes les séries à la fois.",
      "On en choisit une. L’hôte valide.",
      "Les séries sont alors montrées ensemble.",
    ],
    constraint: "Votre série ne tranche pas. Il faut les autres.",
    scoring: "Un point pour la classification du concepteur.",
    example:
      "Horloge, rivière, bougie, calendrier, montagne : le temps qui passe, pas « des objets qu’on allume », parce qu’une autre série n’a rien à allumer.",
  },
  {
    slug: "memoire-collective",
    title: "Mémoire Collective",
    players: "3–6",
    min: 3,
    max: 6,
    minutes: "15 min",
    accent: "#3d4a8a",
    pitch: "L’histoire avance. Chacun ne retient qu’une catégorie, et n’a pas le droit de tout déverser.",
    steps: [
      "Les événements s’affichent un par un. Vous ne voyez que les personnages, ou les objets, ou les lieux, ou les horaires.",
      "Le salon est fermé pendant le récit.",
      "Ensuite, on ne peut pas réciter sa liste. Il faut poser une question. Quelqu’un d’autre répond en quelques mots.",
      "Un quiz demande qui était là, où, avec quoi, à quelle heure.",
    ],
    constraint: "Pas de déversement. Une question se termine par un point d’interrogation. La réponse tient en dix-huit mots.",
    scoring: "Un point par bonne réponse du quiz, quatre au plus.",
    example:
      "« Qui était dans la chambre 12 quand la lumière s’est éteinte ? » Seul celui qui a les personnages, ou les lieux, peut répondre. Les autres doivent demander.",
  },
  {
    slug: "contre-intuition",
    title: "Contre-Intuition",
    players: "3–8",
    min: 3,
    max: 8,
    minutes: "15 min",
    accent: "#9a3b2f",
    pitch: "Quelqu’un choisit en secret. Les autres doivent deviner comment cette personne réfléchit.",
    steps: [
      "Un personnage a des traits, des choix passés, et le choisissant ajoute une préférence exprimée pendant la manche.",
      "Le dilemme a trois réponses. Le choisissant tranche sans le dire, et sans commenter.",
      "Les autres se mettent d’accord par un vote. Une seule réponse.",
      "On révèle. La manche suivante garde ce choix parmi les précédents.",
    ],
    constraint: "Ce n’est pas la meilleure réponse qui compte. C’est la sienne. Le choisissant ne discute pas.",
    scoring: "Un point si la majorité a suivi son raisonnement.",
    example:
      "Sauver un livre, un animal inconnu ou une œuvre. Ava garde ce qui se relit. La table vote le livre.",
  },
  {
    slug: "cartographie-mentale",
    title: "Cartographie Mentale",
    players: "2–6",
    min: 2,
    max: 6,
    minutes: "20 min",
    accent: "#215c4a",
    pitch: "Une île, douze lieux, trois rangées et quatre colonnes. Personne n’a la carte entière.",
    steps: [
      "Chaque joueur reçoit des relations : à deux cases, à l’est, juste au nord, loin de…",
      "Le nord est en haut. Le contact ne se fait pas en diagonale.",
      "On pose les douze lieux. Un lieu déjà posé se déplace si on le rejoue.",
      "L’hôte valide. Le solveur n’a donné la donne que parce qu’une seule carte existait, et qu’aucune main ne suffisait.",
    ],
    constraint: "Les notes restent privées. La forêt à deux cases du volcan ne dit rien sans le reste.",
    scoring: "Un point si l’île est exacte.",
    example:
      "« La Forêt est à deux cases du Volcan. » « Le Village est à l’est du Lac. » « Le Phare ne touche pas la Plage. »",
  },
];

export function gameBySlug(slug: string): GameMeta | undefined {
  return GAMES.find((game) => game.slug === slug);
}
