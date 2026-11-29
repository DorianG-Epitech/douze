export type VoteState = {
  options: { id: string; label: string; detail?: string }[];
  myVote: string | null;
  cast: number;
  needed: number;
  canVote: boolean;
};

export type SignalView = {
  kind: "signal-perdu";
  round: number;
  score: number;
  phase: "compose" | "guess" | "reveal";
  coach: string;
  role: "emetteur" | "recepteur";
  emetteur: string;
  sequence: string[] | null;
  sent: boolean;
  secret: { text: string; family: string } | null;
  options: { id: string; text: string }[] | null;
  lexicon: { symbol: string; glosses: string[] }[];
  shifted: string[];
  vote: VoteState | null;
  blocked: boolean;
  result: { success: boolean; correctText: string } | null;
};

export type AngleView = {
  kind: "angle-mort";
  round: number;
  score: number;
  phase: "describe" | "assemble" | "reveal";
  coach: string;
  title: string;
  prompt: string;
  mine: { attribute: string; attributeLabel: string; value: string; constraint: string; rule: string } | null;
  statements: { author: string; attributeLabel: string; text: string }[];
  fields: { id: string; label: string; options: string[]; value: string | null; mine: boolean }[];
  yourText: string | null;
  result: { success: boolean; truth: { label: string; value: string }[]; name: string } | null;
};

export type FrequenceView = {
  kind: "frequence-fantome";
  round: number;
  score: number;
  phase: "compose" | "listen" | "reveal";
  coach: string;
  role: "emetteur" | "recepteur";
  emetteur: string;
  sequence: string[] | null;
  sent: boolean;
  secret: { text: string } | null;
  options: { id: string; text: string }[] | null;
  vote: VoteState | null;
  blocked: boolean;
  result: { success: boolean; correctText: string } | null;
};

export type ParadoxeView = {
  kind: "paradoxe";
  round: number;
  score: number;
  phase: "explore" | "classify" | "reveal";
  coach: string;
  elements: { id: string; name: string; note: string }[];
  hint: string | null;
  examples: { text: string; fits: boolean }[];
  experiments: { text: string; fits: boolean; by: string }[];
  budgetLeft: number;
  tests: { id: string; text: string; mark: boolean | null; by: string | null }[] | null;
  proposal: string;
  result: {
    correct: number;
    total: number;
    rule: string;
    tests: { text: string; fits: boolean; yours: boolean | null }[];
  } | null;
};

export type GridCategory = {
  id: string;
  label: string;
  values: { id: string; short: string }[];
};

export type TemoinView = {
  kind: "dernier-temoin";
  round: number;
  score: number;
  phase: "deduce" | "reveal";
  coach: string;
  title: string;
  intro: string;
  people: { id: string; label: string }[];
  categories: GridCategory[];
  domain: string;
  clues: string[];
  marks: Record<string, "yes" | "no">;
  result: {
    success: boolean;
    outcome: string;
    truth: Record<string, Record<string, string>>;
    archive: { holder: string; text: string; domain: string }[];
  } | null;
};

export type IncompatiblesView = {
  kind: "incompatibles";
  round: number;
  score: number;
  phase: "deduce" | "reveal";
  coach: string;
  title: string;
  briefing: string;
  legend: string;
  fields: { id: string; label: string; options: { id: string; label: string }[] }[];
  clues: string[];
  draft: Record<string, string | null>;
  result: {
    success: boolean;
    solution: { label: string; value: string }[];
    archive: { holder: string; text: string }[];
  } | null;
};

export type MuseumWork = {
  id: string;
  author: string;
  imagined: string;
  room: string;
  neighbor: string;
};

export type MuseeView = {
  kind: "musee-invisible";
  round: number;
  score: number;
  phase: "describe" | "build" | "reveal";
  coach: string;
  role: "descripteur" | "visiteur";
  descripteur: string;
  turnName: string | null;
  yourTurn: boolean;
  description: string | null;
  intent: string | null;
  rooms: string[];
  works: MuseumWork[];
  blocked: boolean;
  result: { success: boolean; intent: string; description: string } | null;
};

export type ChaineView = {
  kind: "chaine-causale";
  round: number;
  score: number;
  phase: "order" | "reveal";
  coach: string;
  situation: string;
  mine: string | null;
  role: string | null;
  slots: { text: string | null; author: string | null; mine: boolean }[];
  result: { success: boolean; order: string[] } | null;
};

export type IntrusView = {
  kind: "intrus-logique";
  round: number;
  score: number;
  phase: "deduce" | "reveal";
  coach: string;
  story: string;
  series: string[][];
  options: { id: string; label: string }[];
  selected: string | null;
  result: {
    success: boolean;
    classification: string;
    archive: { holder: string; words: string[] }[];
  } | null;
};

export type MemoireView = {
  kind: "memoire-collective";
  round: number;
  score: number;
  phase: "story" | "questions" | "quiz" | "reveal";
  coach: string;
  title: string;
  intro: string;
  category: string;
  notes: string[];
  eventLabel: string | null;
  ready: number;
  readyNeeded: number;
  youReady: boolean;
  log: { asker: string; question: string; reply: string | null; replier: string | null }[];
  pending: boolean;
  youMayReply: boolean;
  questions: { id: string; prompt: string; options: string[]; chosen: string | null }[] | null;
  result: { correct: number; total: number; answers: { prompt: string; answer: string }[] } | null;
};

export type ContreView = {
  kind: "contre-intuition";
  round: number;
  score: number;
  phase: "choose" | "predict" | "reveal";
  coach: string;
  role: "choisissant" | "devin";
  choisissant: string;
  persona: string;
  traits: string[];
  past: string[];
  dilemma: string;
  options: { id: string; label: string }[];
  myChoice: string | null;
  vote: VoteState | null;
  result: { success: boolean; choice: string } | null;
};

export type CarteView = {
  kind: "cartographie-mentale";
  round: number;
  score: number;
  phase: "deduce" | "reveal";
  coach: string;
  title: string;
  intro: string;
  landmarks: { id: string; label: string }[];
  clues: string[];
  grid: (string | null)[][];
  result: {
    success: boolean;
    truth: string[][];
    archive: { holder: string; text: string }[];
  } | null;
};

export type GameView =
  | SignalView
  | AngleView
  | FrequenceView
  | ParadoxeView
  | TemoinView
  | IncompatiblesView
  | MuseeView
  | ChaineView
  | IntrusView
  | MemoireView
  | ContreView
  | CarteView;

export type PublicPlayer = {
  id: string;
  nickname: string;
  host: boolean;
  connected: boolean;
  color: string;
  you: boolean;
};

export type ChatLine = {
  id: string;
  nickname: string;
  color: string;
  text: string;
  at: number;
  system?: boolean;
};

export type RoomView = {
  code: string;
  gameId: string;
  status: "lobby" | "playing";
  you: { id: string; nickname: string; host: boolean; color: string };
  players: PublicPlayer[];
  chat: ChatLine[];
  chatEnabled: boolean;
  chatHint: string | null;
  minPlayers: number;
  maxPlayers: number;
  game: GameView | null;
};

export type Action =
  | { type: "set-sequence"; symbols: string[] }
  | { type: "send-signal" }
  | { type: "vote"; optionId: string }
  | { type: "place-cell"; r: number; c: number; iconId: string | null }
  | { type: "describe"; text: string }
  | { type: "set-field"; field: string; value: string | null }
  | { type: "try-combo"; ids: string[] }
  | { type: "order-slot"; slot: number }
  | { type: "museum-describe"; text: string; intent: string }
  | { type: "museum-add"; imagined: string; room: string; neighbor: string }
  | { type: "museum-judge"; match: boolean }
  | { type: "reply"; text: string }
  | { type: "quiz-answer"; questionId: string; option: string }
  | { type: "secret-choice"; optionId: string }
  | { type: "submit" }
  | { type: "next-round" }
  | { type: "skip-round" }
  | { type: "experiment"; text: string }
  | { type: "mark"; testId: string; fits: boolean }
  | { type: "set-proposal"; text: string }
  | { type: "to-test" }
  | { type: "cycle"; category: string; row: string; value: string }
  | { type: "toggle-person"; id: string }
  | { type: "add-artwork"; title: string; cartel: string }
  | { type: "set-proximity"; artworkId: string; proximity: "salle" | "couloir" | "dehors" }
  | { type: "lock-proximity" }
  | { type: "add-link"; text: string }
  | { type: "react"; value: "tient" | "casse" }
  | { type: "select-word"; id: string }
  | { type: "place-item"; slot: number; itemId: string | null }
  | { type: "memory-ready" }
  | { type: "ask"; text: string }
  | { type: "answer"; value: "oui" | "non" | "sans-objet" }
  | { type: "judge"; value: "juste" | "faux" }
  | { type: "give-up" }
  | { type: "place-landmark"; r: number; c: number; landmarkId: string | null };

export type ClientMessage =
  | { op: "create"; gameId: string; nickname: string }
  | { op: "join"; code: string; nickname: string }
  | { op: "reconnect"; code: string; playerId: string; token: string }
  | { op: "start" }
  | { op: "chat"; text: string }
  | { op: "action"; action: Action }
  | { op: "leave" };

export type ServerMessage =
  | { op: "hello"; code: string; playerId: string; token: string }
  | { op: "state"; view: RoomView }
  | { op: "error"; message: string }
  | { op: "left" };
