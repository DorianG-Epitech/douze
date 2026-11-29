export const SIGNAL_SYMBOLS = [
  "cercle",
  "carre",
  "triangle",
  "vague",
  "etoile",
  "lune",
  "oeil",
  "cle",
  "flamme",
  "goutte",
  "montagne",
  "chemin",
  "coeur",
  "eclair",
  "spirale",
  "points",
] as const;

export type SignalSymbol = (typeof SIGNAL_SYMBOLS)[number];

export const OBJECT_ICONS: { id: string; label: string }[] = [
  { id: "ancre", label: "Ancre" },
  { id: "cle", label: "Clé" },
  { id: "lune", label: "Lune" },
  { id: "etoile", label: "Étoile" },
  { id: "flamme", label: "Flamme" },
  { id: "goutte", label: "Goutte" },
  { id: "montagne", label: "Montagne" },
  { id: "oeil", label: "Œil" },
  { id: "livre", label: "Livre" },
  { id: "cloche", label: "Cloche" },
  { id: "coquillage", label: "Coquillage" },
  { id: "boussole", label: "Boussole" },
  { id: "couronne", label: "Couronne" },
  { id: "feuille", label: "Feuille" },
  { id: "eclair", label: "Éclair" },
  { id: "tasse", label: "Tasse" },
  { id: "masque", label: "Masque" },
  { id: "poisson", label: "Poisson" },
  { id: "soleil", label: "Soleil" },
  { id: "pont", label: "Pont" },
];

export const SOUND_TOKENS: { id: string; label: string; hint: string }[] = [
  { id: "silence", label: "Écart", hint: "un silence, une distance" },
  { id: "court", label: "Éclat", hint: "bref, une intensité" },
  { id: "long", label: "Durée", hint: "tenu, le temps qui reste" },
  { id: "grave", label: "Poids", hint: "sourd, ce qui pèse" },
  { id: "tenue", label: "Persistance", hint: "grave et long, ce qui ne lâche pas" },
  { id: "rafale", label: "Répétition", hint: "trois coups, le retour" },
];
