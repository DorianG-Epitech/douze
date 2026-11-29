import type { Action, ChatLine, RoomView } from "../lib/protocol";
import type { Ctx } from "./engine";
import { engineFor } from "./games/registry";

const COLORS = ["#c24d2c", "#1f6a4a", "#2c6eaa", "#a56b12", "#6d4ca8", "#a33b55", "#1d7a84", "#4d6a22"];
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";

type ChatItem = { id: string; playerId: string | null; text: string; at: number; system?: boolean };

type Player = {
  id: string;
  token: string;
  nickname: string;
  color: string;
  connected: boolean;
  generation: number;
  lastChat: number;
  left: boolean;
};

type Room = {
  code: string;
  gameId: string;
  hostId: string;
  players: Player[];
  chat: ChatItem[];
  seed: number;
  state: unknown | null;
  updated: number;
  startedIds: string[] | null;
  actions: { playerId: string; action: Action; now: number }[];
};

export type RoomJournal = {
  code: string;
  gameId: string;
  hostId: string;
  players: Player[];
  chat: ChatItem[];
  seed: number;
  updated: number;
  startedIds: string[] | null;
  actions: { playerId: string; action: Action; now: number }[];
};

const rooms = new Map<string, Room>();

export type SeatResult =
  | { ok: true; code: string; playerId: string; token: string; generation: number }
  | { ok: false; error: string };

function cleanNick(input: string): string | null {
  const text = input.replace(/\s+/g, " ").trim();
  if (text.length < 2 || text.length > 18) return null;
  if (!/^[\p{L}\p{N} '’.-]+$/u.test(text)) return null;
  return text;
}

function randomHex(bytes: number) {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  return [...buffer].map((value) => value.toString(16).padStart(2, "0")).join("");
}

function randomIndex(max: number) {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0]! % max;
}

function code(): string {
  let value = "";
  for (let i = 0; i < 4; i++) value += ALPHABET[randomIndex(ALPHABET.length)];
  return value;
}

function journalOf(room: Room): RoomJournal {
  return {
    code: room.code,
    gameId: room.gameId,
    hostId: room.hostId,
    players: room.players.map((player) => ({ ...player })),
    chat: room.chat.map((item) => ({ ...item })),
    seed: room.seed,
    updated: room.updated,
    startedIds: room.startedIds ? [...room.startedIds] : null,
    actions: room.actions.map((step) => ({ ...step, action: { ...step.action } })),
  };
}

function remember(room: Room) {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(`douze-journal:${room.code}`, JSON.stringify(journalOf(room)));
}

function ctxOf(room: Room): Ctx {
  return {
    hostId: room.hostId,
    players: room.players.filter((p) => !p.left).map((p) => ({ id: p.id, nickname: p.nickname, connected: p.connected })),
  };
}

function nudge(room: Room, now = Date.now()) {
  if (!room.state) return;
  const engine = engineFor(room.gameId);
  if (!engine?.nudge) return;
  room.state = engine.nudge(room.state, ctxOf(room), now);
}

function say(room: Room, text: string) {
  room.chat.push({ id: randomHex(4), playerId: null, text, at: Date.now(), system: true });
  if (room.chat.length > 200) room.chat.splice(0, room.chat.length - 200);
}

export function createTable(gameId: string, nickname: string, opts?: { seed?: number; code?: string }): SeatResult {
  const engine = engineFor(gameId);
  if (!engine) return { ok: false, error: "Ce jeu n’existe pas." };
  const name = cleanNick(nickname);
  if (!name) return { ok: false, error: "Le pseudo tient en 2 à 18 lettres." };
  let roomCode = opts?.code?.toUpperCase();
  if (roomCode && rooms.has(roomCode)) return { ok: false, error: "Ce code est déjà ouvert dans ce navigateur." };
  if (!roomCode) {
    roomCode = code();
    while (rooms.has(roomCode)) roomCode = code();
  }
  const player: Player = {
    id: randomHex(8),
    token: randomHex(18),
    nickname: name,
    color: COLORS[0]!,
    connected: true,
    generation: 1,
    lastChat: 0,
    left: false,
  };
  const room: Room = {
    code: roomCode,
    gameId,
    hostId: player.id,
    players: [player],
    chat: [],
    seed: opts?.seed ?? randomIndex(1_000_000_000),
    state: null,
    updated: Date.now(),
    startedIds: null,
    actions: [],
  };
  rooms.set(roomCode, room);
  say(room, `${name} ouvre la table.`);
  remember(room);
  return { ok: true, code: roomCode, playerId: player.id, token: player.token, generation: player.generation };
}

export function joinTable(roomCode: string, nickname: string): SeatResult {
  const room = rooms.get(roomCode.toUpperCase());
  if (!room) return { ok: false, error: "Aucune table avec ce code." };
  if (room.state) return { ok: false, error: "La partie a déjà commencé." };
  const engine = engineFor(room.gameId)!;
  const seated = room.players.filter((p) => !p.left);
  if (seated.length >= engine.max) return { ok: false, error: "La table est complète." };
  const name = cleanNick(nickname);
  if (!name) return { ok: false, error: "Le pseudo tient en 2 à 18 lettres." };
  if (seated.some((p) => p.nickname.toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: "Ce pseudo est déjà pris à cette table." };
  }
  const player: Player = {
    id: randomHex(8),
    token: randomHex(18),
    nickname: name,
    color: COLORS[seated.length % COLORS.length]!,
    connected: true,
    generation: 1,
    lastChat: 0,
    left: false,
  };
  room.players.push(player);
  room.updated = Date.now();
  say(room, `${name} s’assoit.`);
  remember(room);
  return { ok: true, code: room.code, playerId: player.id, token: player.token, generation: player.generation };
}

export function reconnect(roomCode: string, playerId: string, token: string): SeatResult {
  const room = rooms.get(roomCode.toUpperCase());
  if (!room) return { ok: false, error: "Cette table n’existe plus." };
  const player = room.players.find((p) => p.id === playerId && p.token === token && !p.left);
  if (!player) return { ok: false, error: "Impossible de reprendre cette place." };
  player.connected = true;
  player.generation += 1;
  room.updated = Date.now();
  nudge(room);
  remember(room);
  return { ok: true, code: room.code, playerId: player.id, token: player.token, generation: player.generation };
}

export function disconnect(roomCode: string, playerId: string, generation: number) {
  const room = rooms.get(roomCode);
  const player = room?.players.find((p) => p.id === playerId);
  if (!room || !player || player.generation !== generation) return;
  player.connected = false;
  room.updated = Date.now();
  nudge(room);
  remember(room);
}

export function leave(roomCode: string, playerId: string): string | null {
  const room = rooms.get(roomCode);
  if (!room) return "Table introuvable.";
  const player = room.players.find((p) => p.id === playerId);
  if (!player || player.left) return "Vous n’êtes plus à cette table.";
  player.left = true;
  player.connected = false;
  player.generation += 1;
  say(room, `${player.nickname} quitte la table.`);
  if (!room.state) {
    room.players = room.players.filter((p) => !p.left);
    if (room.players.length === 0) {
      rooms.delete(room.code);
      forgetJournal(room.code);
      return null;
    }
    if (!room.players.some((p) => p.id === room.hostId)) room.hostId = room.players[0]!.id;
  } else if (!room.players.some((p) => !p.left && p.connected) && room.hostId === playerId) {
    const next = room.players.find((p) => !p.left);
    if (next) room.hostId = next.id;
  }
  room.updated = Date.now();
  nudge(room);
  remember(room);
  return null;
}

export function startGame(roomCode: string, playerId: string): string | null {
  const room = rooms.get(roomCode);
  if (!room) return "Table introuvable.";
  if (room.hostId !== playerId) return "Seul l’hôte lance la manche.";
  if (room.state) return "La partie est déjà lancée.";
  const engine = engineFor(room.gameId)!;
  const seated = room.players.filter((p) => !p.left);
  if (seated.length < engine.min) return `Il faut au moins ${engine.min} joueurs.`;
  if (seated.length > engine.max) return `Maximum ${engine.max} joueurs.`;
  try {
    const ids = seated.map((p) => p.id);
    room.state = engine.create(ids, room.seed);
    room.startedIds = ids;
  } catch (error) {
    console.error(error);
    return "La donne n’a pas pu être préparée. Réessayez.";
  }
  say(room, "La manche commence.");
  room.updated = Date.now();
  nudge(room);
  remember(room);
  return null;
}

export function act(roomCode: string, playerId: string, action: Action, now = Date.now()): string | null {
  const room = rooms.get(roomCode);
  if (!room?.state) return "La partie n’a pas commencé.";
  const player = room.players.find((p) => p.id === playerId && !p.left);
  if (!player) return "Vous n’êtes plus à cette table.";
  const engine = engineFor(room.gameId)!;
  const result = engine.reduce(room.state, playerId, action, ctxOf(room), now);
  if (result.error) return result.error;
  room.state = result.state;
  room.actions.push({ playerId, action, now });
  room.updated = Date.now();
  nudge(room, now);
  remember(room);
  return null;
}

export function chat(roomCode: string, playerId: string, text: string): string | null {
  const room = rooms.get(roomCode);
  if (!room) return "Table introuvable.";
  const player = room.players.find((p) => p.id === playerId && !p.left);
  if (!player) return "Vous n’êtes plus à cette table.";
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length < 1 || clean.length > 400) return "Le message est vide, ou trop long.";
  if (Date.now() - player.lastChat < 350) return "Doucement : un message à la fois.";
  if (room.state) {
    const engine = engineFor(room.gameId)!;
    const projected = engine.project(room.state, playerId, ctxOf(room), Date.now());
    if (!projected.chatEnabled) return projected.chatHint ?? "Vous ne pouvez pas parler maintenant.";
    const blocked = engine.reviewChat?.(room.state, playerId, clean);
    if (blocked) return blocked;
  }
  player.lastChat = Date.now();
  room.chat.push({ id: randomHex(4), playerId, text: clean, at: Date.now() });
  if (room.chat.length > 200) room.chat.splice(0, room.chat.length - 200);
  room.updated = Date.now();
  remember(room);
  return null;
}

export function hydrateJournal(raw: string): SeatResult {
  const data = JSON.parse(raw) as RoomJournal;
  const room: Room = {
    ...data,
    state: null,
    players: data.players.map((player) => ({ ...player })),
    chat: data.chat.map((item) => ({ ...item })),
    actions: data.actions.map((step) => ({ ...step })),
  };
  if (room.startedIds) {
    const engine = engineFor(room.gameId);
    if (!engine) return { ok: false, error: "Ce jeu n’existe pas." };
    let state = engine.create(room.startedIds, room.seed);
    for (const step of room.actions) {
      const result = engine.reduce(state, step.playerId, step.action, ctxOf(room), step.now);
      if (!result.error) state = result.state;
    }
    room.state = state;
    nudge(room);
  }
  rooms.set(room.code, room);
  const host = room.players.find((player) => player.id === room.hostId && !player.left);
  if (!host) return { ok: false, error: "L’hôte n’est plus dans cette table." };
  host.connected = true;
  return { ok: true, code: room.code, playerId: host.id, token: host.token, generation: host.generation };
}

export function forgetJournal(roomCode: string) {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(`douze-journal:${roomCode}`);
}

export function see(roomCode: string, playerId: string, now = Date.now()): RoomView | null {
  const room = rooms.get(roomCode);
  if (!room) return null;
  const player = room.players.find((p) => p.id === playerId && !p.left);
  if (!player) return null;
  nudge(room, now);
  const engine = engineFor(room.gameId)!;
  const seated = room.players.filter((p) => !p.left);
  let game = null;
  let chatEnabled = true;
  let chatHint: string | null = null;
  if (room.state) {
    const projected = engine.project(room.state, playerId, ctxOf(room), now);
    game = projected.game;
    chatEnabled = projected.chatEnabled;
    chatHint = projected.chatHint;
  }
  const chatLines: ChatLine[] = room.chat.map((item) => {
    const author = item.playerId ? room.players.find((p) => p.id === item.playerId) : undefined;
    return {
      id: item.id,
      nickname: item.system ? "Table" : (author?.nickname ?? "Quelqu’un"),
      color: author?.color ?? "#8a8175",
      text: item.text,
      at: item.at,
      system: item.system,
    };
  });
  return {
    code: room.code,
    gameId: room.gameId,
    status: room.state ? "playing" : "lobby",
    you: { id: player.id, nickname: player.nickname, host: room.hostId === player.id, color: player.color },
    players: seated.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      host: p.id === room.hostId,
      connected: p.connected,
      color: p.color,
      you: p.id === player.id,
    })),
    chat: chatLines,
    chatEnabled,
    chatHint,
    minPlayers: engine.min,
    maxPlayers: engine.max,
    game,
  };
}

export function exportJournal(roomCode: string): string {
  const room = rooms.get(roomCode);
  if (!room) throw new Error("missing room");
  return JSON.stringify(journalOf(room));
}

export function testingEvict(roomCode: string) {
  rooms.delete(roomCode);
}

export function testingSeed(roomCode: string): number {
  const room = rooms.get(roomCode);
  if (!room) throw new Error("missing room");
  return room.seed;
}

export function testingIds(roomCode: string): string[] {
  const room = rooms.get(roomCode);
  if (!room) throw new Error("missing room");
  return room.players.filter((p) => !p.left).map((p) => p.id);
}

export function sweep(now = Date.now()) {
  for (const [code, room] of rooms) {
    const anyone = room.players.some((p) => p.connected && !p.left);
    if (!anyone && now - room.updated > 30 * 60 * 1000) rooms.delete(code);
    if (now - room.updated > 6 * 60 * 60 * 1000) rooms.delete(code);
  }
}
