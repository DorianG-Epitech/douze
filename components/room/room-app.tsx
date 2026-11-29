"use client";

import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import type { Action, GameView, RoomView } from "@/lib/protocol";
import { gameBySlug } from "@/lib/meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AngleBoard, FrequenceBoard, MemoireBoard, SignalBoard } from "@/components/play/signal-boards";
import { CarteBoard, IncompatBoard, IntrusBoard, ParadoxeBoard, TemoinBoard } from "@/components/play/logic-boards";
import { ChaineBoard, ContreBoard, MuseeBoard } from "@/components/play/story-boards";
import { absoluteTableUrl, useRoom } from "@/components/net/party";

export function RoomApp({ code }: { code: string }) {
  const { view, needName, online, error, sendRaw } = useRoom(code);
  const [nick, setNick] = useState("");
  const [tab, setTab] = useState<"table" | "salon">("table");

  if (!view) {
    if (!needName) {
      return (
        <main className="night-app grid min-h-dvh place-items-center px-5">
          <p className="font-serif text-3xl">Connexion à la table {code}…</p>
        </main>
      );
    }
    return (
      <main className="night-app grid min-h-dvh place-items-center px-5">
        <form
          className="w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-night-2 p-6"
          onSubmit={(event) => {
            event.preventDefault();
            sendRaw({ op: "join", nickname: nick });
          }}
        >
          <p className="text-xs tracking-[0.18em] text-muted uppercase">Table {code}</p>
          <h1 className="font-serif text-4xl">Prendre place</h1>
          <p className="text-sm text-muted">{online ? "Choisissez un pseudo. La table vous verra arriver." : "Connexion à la table…"}</p>
          <Input value={nick} onChange={(event) => setNick(event.target.value)} placeholder="Votre pseudo" className="border-white/15 bg-night-3 text-foam" autoFocus />
          {error && <p className="text-sm text-danger">{error}</p>}
          <Button variant="night" type="submit" disabled={!online}>
            S’asseoir
          </Button>
        </form>
      </main>
    );
  }

  const meta = gameBySlug(view.gameId);
  const lock = { host: view.you.host, hostOnline: view.players.some((player) => player.host && player.connected) };

  return (
    <div className="night-app lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className={`${tab === "salon" ? "hidden" : "flex"} min-h-dvh flex-col lg:flex`}>
        <header className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3">
          <div>
            <p className="text-[11px] tracking-[0.16em] text-muted uppercase">{view.status === "lobby" ? "Salon" : `Manche ${view.game?.round ?? 1} · ${view.game?.score ?? 0} pts`}</p>
            <h1 className="font-serif text-2xl leading-tight">{meta?.title ?? "Douze"}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-full border border-white/15 px-3 py-2 font-mono text-sm tracking-[0.2em]"
              onClick={() => void navigator.clipboard.writeText(absoluteTableUrl(view.code))}
            >
              {view.code}
            </button>
            {meta && <RulesDialog game={meta} />}
          </div>
        </header>
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 pb-24 lg:pb-6">
          {error && <p className="rounded-2xl bg-terracotta/20 px-4 py-2 text-sm">{error}</p>}
          {!online && <p className="text-sm text-muted">Reconnexion…</p>}
          <PlayerRow view={view} />
          {view.status === "lobby" || !view.game ? <Lobby view={view} sendRaw={sendRaw} /> : <Board game={view.game} send={(action) => sendRaw({ op: "action", action })} lock={lock} />}
        </div>
      </section>
      <aside className={`${tab === "table" ? "hidden" : "flex"} min-h-dvh flex-col border-white/10 lg:flex lg:border-l`}>
        <ChatPane view={view} sendRaw={sendRaw} />
      </aside>
      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 border-t border-white/10 bg-night/95 backdrop-blur lg:hidden">
        <button type="button" className="py-3 text-sm" onClick={() => setTab("table")}>Table</button>
        <button type="button" className="py-3 text-sm" onClick={() => setTab("salon")}>Salon</button>
      </nav>
    </div>
  );
}

function PlayerRow({ view }: { view: RoomView }) {
  return (
    <ul className="flex gap-2 overflow-x-auto pb-1">
      {view.players.map((player) => (
        <li key={player.id} className="flex shrink-0 items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-sm">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: player.connected ? player.color : "#5c564e" }} />
          {player.nickname}
          {player.host ? " ★" : ""}
          {!player.connected && <span className="text-xs text-muted">hors ligne</span>}
        </li>
      ))}
    </ul>
  );
}

function Lobby({ view, sendRaw }: { view: RoomView; sendRaw: (payload: unknown) => void }) {
  const meta = gameBySlug(view.gameId);
  const ready = view.players.length >= view.minPlayers;
  return (
    <div className="space-y-4">
      <p className="max-w-xl text-lg leading-relaxed text-foam/85">{meta?.pitch}</p>
      <p className="text-sm text-muted">
        {view.players.length} autour de la table · il en faut {view.minPlayers} à {view.maxPlayers}. Partagez le code <strong className="text-foam">{view.code}</strong>. La partie est tenue par le navigateur de l’hôte : s’il ferme l’onglet, la table s’éteint.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        {view.you.host ? (
          <Button variant="night" disabled={!ready} onClick={() => sendRaw({ op: "start" })}>
            {ready ? "Lancer la manche" : `Encore ${view.minPlayers - view.players.length} joueur${view.minPlayers - view.players.length > 1 ? "s" : ""}`}
          </Button>
        ) : (
          <p className="text-sm text-muted">L’hôte lancera la manche quand vous serez assez.</p>
        )}
        <button type="button" className="text-sm text-muted underline" onClick={() => sendRaw({ op: "leave" })}>
          Quitter la table
        </button>
      </div>
    </div>
  );
}

function ChatPane({ view, sendRaw }: { view: RoomView; sendRaw: (payload: unknown) => void }) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [view.chat.length]);
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <p className="border-b border-white/10 px-4 py-3 text-xs tracking-[0.16em] text-muted uppercase">Salon</p>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {view.chat.length === 0 && <p className="text-sm text-muted">Le salon est calme. Dites ce que vous voyez, pas ce que les règles vous interdisent.</p>}
        {view.chat.map((line) => (
          <p key={line.id} className={`text-sm leading-relaxed ${line.system ? "text-muted" : ""}`}>
            {!line.system && <span style={{ color: line.color }}>{line.nickname}. </span>}
            {line.text}
          </p>
        ))}
        <div ref={end} />
      </div>
      <form
        className="border-t border-white/10 p-3 pb-20 lg:pb-3"
        onSubmit={(event) => {
          event.preventDefault();
          sendRaw({ op: "chat", text });
          setText("");
        }}
      >
        {!view.chatEnabled && <p className="mb-2 text-xs text-muted">{view.chatHint}</p>}
        <div className="flex gap-2">
          <Input
            value={text}
            disabled={!view.chatEnabled}
            onChange={(event) => setText(event.target.value)}
            placeholder={view.chatEnabled ? "Écrire à la table" : "Chat fermé"}
            className="border-white/15 bg-night-3 text-foam"
          />
          <Button variant="night" type="submit" disabled={!view.chatEnabled}>
            Dire
          </Button>
        </div>
      </form>
    </div>
  );
}

function Board({
  game,
  send,
  lock,
}: {
  game: GameView;
  send: (action: Action) => void;
  lock: { host: boolean; hostOnline: boolean };
}) {
  switch (game.kind) {
    case "signal-perdu":
      return <SignalBoard view={game} send={send} lock={lock} />;
    case "angle-mort":
      return <AngleBoard view={game} send={send} lock={lock} />;
    case "frequence-fantome":
      return <FrequenceBoard view={game} send={send} lock={lock} />;
    case "paradoxe":
      return <ParadoxeBoard view={game} send={send} lock={lock} />;
    case "dernier-temoin":
      return <TemoinBoard view={game} send={send} lock={lock} />;
    case "incompatibles":
      return <IncompatBoard view={game} send={send} lock={lock} />;
    case "musee-invisible":
      return <MuseeBoard view={game} send={send} />;
    case "chaine-causale":
      return <ChaineBoard view={game} send={send} />;
    case "intrus-logique":
      return <IntrusBoard view={game} send={send} lock={lock} />;
    case "memoire-collective":
      return <MemoireBoard view={game} send={send} lock={lock} />;
    case "contre-intuition":
      return <ContreBoard view={game} send={send} />;
    case "cartographie-mentale":
      return <CarteBoard view={game} send={send} lock={lock} />;
  }
}

function RulesDialog({ game }: { game: NonNullable<ReturnType<typeof gameBySlug>> }) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="rounded-full border border-white/15 px-3 py-2 text-sm">Règles</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-20 bg-black/60" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-30 max-h-[85dvh] w-[min(560px,calc(100%-1.5rem))] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl bg-paper p-6 text-ink">
          <Dialog.Title className="font-serif text-3xl">{game.title}</Dialog.Title>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
            {game.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-4 text-sm"><strong>Contrainte. </strong>{game.constraint}</p>
          <p className="mt-2 text-sm"><strong>Score. </strong>{game.scoring}</p>
          <Dialog.Close className="mt-5 text-sm underline">Fermer</Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
