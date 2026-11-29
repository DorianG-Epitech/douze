"use client";

import { useEffect, useRef, useState } from "react";
import type { DataConnection, Peer } from "peerjs";
import type { Action, RoomView } from "@/lib/protocol";
import {
  act,
  chat,
  createTable,
  disconnect,
  forgetJournal,
  hydrateJournal,
  joinTable,
  leave,
  reconnect,
  see,
  startGame,
} from "@/server/rooms";

const OPTIONS = {
  host: "0.peerjs.com",
  port: 443,
  path: "/",
  secure: true,
  debug: 0,
};

type Wire =
  | { op: "join"; nickname: string }
  | { op: "reconnect"; playerId: string; token: string }
  | { op: "start" }
  | { op: "action"; action: Action }
  | { op: "chat"; text: string }
  | { op: "leave" }
  | { op: "ping" }
  | { op: "hello"; code: string; playerId: string; token: string }
  | { op: "state"; view: RoomView }
  | { op: "error"; message: string }
  | { op: "left" }
  | { op: "closed" }
  | { op: "pong" };

type Seat = { playerId: string; token: string; host: boolean };
type PeerError = { type?: string; message?: string };

let handedPeer: Peer | null = null;

export function peerIdFor(code: string) {
  return `douze-${code.toLowerCase()}`;
}

export function tablePath(code: string) {
  return `/table/?code=${code}`;
}

export function absoluteTableUrl(code: string) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${window.location.origin}${base}${tablePath(code)}`;
}

function homePath() {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${base}/`;
}

function readSeat(code: string): Seat | null {
  const raw = sessionStorage.getItem(`douze:${code}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Seat;
  } catch {
    return null;
  }
}

function writeSeat(code: string, seat: Seat) {
  sessionStorage.setItem(`douze:${code}`, JSON.stringify(seat));
}

async function loadPeer() {
  const mod = await import("peerjs");
  return mod.default;
}

function openPeer(PeerCtor: typeof Peer, id?: string): Promise<Peer> {
  return new Promise((resolve, reject) => {
    const peer = id ? new PeerCtor(id, OPTIONS) : new PeerCtor(OPTIONS);
    const onError = (error: PeerError) => {
      peer.destroy();
      reject(error);
    };
    peer.once("open", () => {
      peer.off("error", onError);
      resolve(peer);
    });
    peer.once("error", onError);
  });
}

async function claimHostPeer(code: string): Promise<Peer> {
  const PeerCtor = await loadPeer();
  if (handedPeer && !handedPeer.destroyed) {
    const peer = handedPeer;
    handedPeer = null;
    if (peer.open) return peer;
    await new Promise<void>((resolve, reject) => {
      peer.once("open", () => resolve());
      peer.once("error", (error: PeerError) => reject(error));
    });
    return peer;
  }
  let last: PeerError | null = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      return await openPeer(PeerCtor, peerIdFor(code));
    } catch (error) {
      last = error as PeerError;
      if (last.type !== "unavailable-id") throw last;
      await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
    }
  }
  throw last ?? { type: "unavailable-id", message: "identifiant pris" };
}

export async function openHostTable(gameId: string, nickname: string) {
  const PeerCtor = await loadPeer();
  let last = "Impossible d’ouvrir la table.";
  for (let attempt = 0; attempt < 5; attempt++) {
    const seat = createTable(gameId, nickname);
    if (!seat.ok) return seat;
    try {
      const peer = await openPeer(PeerCtor, peerIdFor(seat.code));
      handedPeer = peer;
      writeSeat(seat.code, { playerId: seat.playerId, token: seat.token, host: true });
      return seat;
    } catch (error) {
      leave(seat.code, seat.playerId);
      const type = (error as PeerError).type;
      if (type === "unavailable-id") {
        last = "Ce code est déjà pris. Nouvel essai…";
        continue;
      }
      return { ok: false as const, error: "Le courtier WebRTC ne répond pas. Réessayez dans un instant." };
    }
  }
  return { ok: false as const, error: last };
}

function sendWhenOpen(conn: DataConnection, message: Wire) {
  if (conn.open) conn.send(message);
  else conn.once("open", () => conn.send(message));
}

export function useRoom(code: string) {
  const [view, setView] = useState<RoomView | null>(null);
  const [online, setOnline] = useState(false);
  const [needName, setNeedName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sendRef = useRef<(payload: unknown) => void>(() => setError("Connexion interrompue."));

  useEffect(() => {
    let cancelled = false;
    let peer: Peer | null = null;
    const links = new Map<string, DataConnection>();
    const bound = new WeakMap<DataConnection, { playerId: string; generation: number }>();
    let retry = 0;
    let timer = 0;

    const fail = (message: string) => {
      if (cancelled) return;
      setError(message);
      window.setTimeout(() => setError(null), 6000);
    };

    const publish = (playerId: string) => {
      if (cancelled) return;
      setView(see(code, playerId));
      for (const [id, conn] of links) {
        const next = see(code, id);
        if (next) sendWhenOpen(conn, { op: "state", view: next });
      }
    };

    const apply = (playerId: string, message: Wire, origin?: DataConnection) => {
      if (message.op === "start") {
        const problem = startGame(code, playerId);
        if (problem) fail(problem);
        else publish(readSeat(code)?.playerId ?? playerId);
      } else if (message.op === "action") {
        const problem = act(code, playerId, message.action);
        if (problem) {
          if (origin) sendWhenOpen(origin, { op: "error", message: problem });
          else fail(problem);
        } else publish(readSeat(code)?.playerId ?? playerId);
      } else if (message.op === "chat") {
        const problem = chat(code, playerId, message.text);
        if (problem) {
          if (origin) sendWhenOpen(origin, { op: "error", message: problem });
          else fail(problem);
        } else publish(readSeat(code)?.playerId ?? playerId);
      } else if (message.op === "leave") {
        const seat = readSeat(code);
        if (seat?.playerId === playerId) {
          for (const conn of links.values()) sendWhenOpen(conn, { op: "closed" });
          leave(code, playerId);
          forgetJournal(code);
          sessionStorage.removeItem(`douze:${code}`);
          window.location.href = homePath();
          return;
        }
        leave(code, playerId);
        if (origin) sendWhenOpen(origin, { op: "left" });
        links.delete(playerId);
        publish(seat?.playerId ?? playerId);
      } else if (message.op === "ping" && origin) {
        sendWhenOpen(origin, { op: "pong" });
      }
    };

    const welcome = (conn: DataConnection, playerId: string, token: string, generation: number) => {
      const previous = links.get(playerId);
      if (previous && previous !== conn) previous.close();
      links.set(playerId, conn);
      bound.set(conn, { playerId, generation });
      sendWhenOpen(conn, { op: "hello", code, playerId, token });
      publish(readSeat(code)?.playerId ?? playerId);
    };

    const onGuest = (conn: DataConnection) => {
      conn.on("data", (raw) => {
        const message = raw as Wire;
        if (message.op === "join") {
          const result = joinTable(code, message.nickname);
          if (!result.ok) sendWhenOpen(conn, { op: "error", message: result.error });
          else welcome(conn, result.playerId, result.token, result.generation);
          return;
        }
        if (message.op === "reconnect") {
          const result = reconnect(code, message.playerId, message.token);
          if (!result.ok) sendWhenOpen(conn, { op: "error", message: result.error });
          else welcome(conn, result.playerId, result.token, result.generation);
          return;
        }
        const info = bound.get(conn);
        if (!info) return;
        apply(info.playerId, message, conn);
      });
      conn.on("close", () => {
        const info = bound.get(conn);
        if (!info || links.get(info.playerId) !== conn) return;
        links.delete(info.playerId);
        disconnect(code, info.playerId, info.generation);
        const seat = readSeat(code);
        if (seat) publish(seat.playerId);
      });
    };

    const startHost = async (seat: Seat) => {
      const journal = sessionStorage.getItem(`douze-journal:${code}`);
      if (!journal) {
        fail("Cette table n’est plus dans ce navigateur.");
        setNeedName(true);
        return;
      }
      if (!see(code, seat.playerId)) {
        const restored = hydrateJournal(journal);
        if (!restored.ok) {
          fail(restored.error);
          return;
        }
      }
      try {
        peer = await claimHostPeer(code);
      } catch (error) {
        const type = (error as PeerError).type;
        fail(type === "unavailable-id" ? "Cette table est déjà ouverte dans un autre onglet." : "Le courtier WebRTC ne répond pas.");
        return;
      }
      if (cancelled) {
        peer.destroy();
        return;
      }
      setOnline(true);
      setNeedName(false);
      sendRef.current = (payload) => apply(seat.playerId, payload as Wire);
      publish(seat.playerId);
      peer.on("connection", onGuest);
      peer.on("disconnected", () => {
        if (!peer?.destroyed) peer?.reconnect();
      });
      peer.on("error", () => setOnline(false));
    };

    const startGuest = async () => {
      const PeerCtor = await loadPeer();
      try {
        peer = await openPeer(PeerCtor);
      } catch {
        if (!cancelled) fail("Le courtier WebRTC ne répond pas.");
        return;
      }
      if (cancelled) {
        peer.destroy();
        return;
      }
      const connect = () => {
        if (!peer || cancelled) return;
        const conn = peer.connect(peerIdFor(code), { reliable: true, serialization: "json" });
        const seat = readSeat(code);
        conn.on("open", () => {
          if (cancelled) return;
          retry = 0;
          setOnline(true);
          if (seat && !seat.host) conn.send({ op: "reconnect", playerId: seat.playerId, token: seat.token });
          else setNeedName(true);
        });
        conn.on("data", (raw) => {
          const message = raw as Wire;
          if (message.op === "hello") {
            writeSeat(code, { playerId: message.playerId, token: message.token, host: false });
            setNeedName(false);
          } else if (message.op === "state") {
            setView(message.view);
            setNeedName(false);
          } else if (message.op === "error") {
            fail(message.message);
            if (message.message.includes("reprendre") || message.message.includes("n’existe plus") || message.message.includes("déjà commencé")) {
              sessionStorage.removeItem(`douze:${code}`);
              setNeedName(true);
              setView(null);
            }
          } else if (message.op === "left" || message.op === "closed") {
            sessionStorage.removeItem(`douze:${code}`);
            if (message.op === "closed") fail("L’hôte a fermé la table.");
            window.setTimeout(() => {
              window.location.href = homePath();
            }, message.op === "closed" ? 1200 : 0);
          }
        });
        conn.on("close", () => {
          setOnline(false);
          if (cancelled) return;
          timer = window.setTimeout(connect, Math.min(4000, 500 * 2 ** retry));
          retry += 1;
        });
        sendRef.current = (payload) => {
          if (!conn.open) {
            setError("Connexion interrompue.");
            return;
          }
          conn.send(payload);
        };
      };
      peer.on("error", (error: PeerError) => {
        if (error.type === "peer-unavailable") {
          setOnline(false);
          fail("L’hôte n’est pas en ligne. La table vit dans son navigateur.");
        }
      });
      peer.on("disconnected", () => {
        if (!peer?.destroyed) peer?.reconnect();
      });
      connect();
    };

    const seat = readSeat(code);
    if (seat?.host) void startHost(seat);
    else void startGuest();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      peer?.destroy();
    };
  }, [code]);

  return {
    view,
    online,
    needName,
    error,
    sendRaw: (payload: unknown) => sendRef.current(payload),
  };
}
