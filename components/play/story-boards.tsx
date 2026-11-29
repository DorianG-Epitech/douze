"use client";

import { useState } from "react";
import type { ChaineView, ContreView, MuseeView } from "@/lib/protocol";
import { Button } from "@/components/ui/button";
import { Advance, Coach, PrivateNote, Votes } from "./bits";

type Send = (action: import("@/lib/protocol").Action) => void;

export function MuseeBoard({ view, send }: { view: MuseeView; send: Send }) {
  const [text, setText] = useState("");
  const [intent, setIntent] = useState("");
  const [imagined, setImagined] = useState("");
  const [room, setRoom] = useState(view.rooms[0] ?? "");
  const [neighbor, setNeighbor] = useState("");
  const complete = view.phase === "build" && !view.yourTurn && view.turnName === null && view.works.length > 0;
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <p className="text-xs text-muted">Descripteur : {view.descripteur}</p>
      {view.description && <blockquote className="border-l-2 border-terracotta pl-4 font-serif text-xl">{view.description}</blockquote>}
      {view.intent && view.phase !== "reveal" && <PrivateNote title="Ce que vous avez en tête"><p>{view.intent}</p></PrivateNote>}
      {view.role === "descripteur" && view.phase === "describe" && (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); send({ type: "museum-describe", text, intent }); }}>
          <textarea value={text} onChange={(event) => setText(event.target.value)} placeholder="Une phrase sans nom concret" className="h-24 w-full rounded-2xl border border-white/15 bg-night-3 p-3 text-sm" />
          <input value={intent} onChange={(event) => setIntent(event.target.value)} placeholder="Pour vous seul : l’objet concret" className="h-12 w-full rounded-2xl border border-white/15 bg-night-3 px-3 text-sm" />
          <Button variant="night" type="submit">Ouvrir le musée</Button>
        </form>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {view.works.map((work) => (
          <article key={work.id} className="rounded-3xl border border-white/10 bg-white/5 p-4">
            <p className="text-[11px] text-muted">{work.author} · {work.room}</p>
            <h3 className="font-serif text-xl">{work.imagined}</h3>
            <p className="mt-1 text-sm text-foam/80">À côté : {work.neighbor}</p>
          </article>
        ))}
      </div>
      {view.yourTurn && (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); send({ type: "museum-add", imagined, room, neighbor }); setImagined(""); setNeighbor(""); }}>
          <input value={imagined} onChange={(event) => setImagined(event.target.value)} placeholder="L’objet que vous imaginez" className="h-12 w-full rounded-2xl border border-white/15 bg-night-3 px-3 text-sm" />
          <div className="flex flex-wrap gap-2">
            {view.rooms.map((name) => (
              <button key={name} type="button" onClick={() => setRoom(name)} className={`rounded-full px-3 py-1 text-xs ${room === name ? "bg-foam text-ink" : "bg-white/10"}`}>{name}</button>
            ))}
          </div>
          <textarea value={neighbor} onChange={(event) => setNeighbor(event.target.value)} placeholder="Une œuvre qui pourrait exister à côté" className="h-20 w-full rounded-2xl border border-white/15 bg-night-3 p-3 text-sm" />
          <Button variant="night" type="submit">Ajouter au musée</Button>
        </form>
      )}
      {complete && view.role === "descripteur" && (
        <div className="flex gap-2">
          <Button variant="pine" onClick={() => send({ type: "museum-judge", match: true })}>Le musée tient</Button>
          <Button variant="ghost" onClick={() => send({ type: "museum-judge", match: false })}>Ça ne rejoint pas l’intention</Button>
        </div>
      )}
      {view.result && <p className="text-sm">Intention : {view.result.intent}</p>}
      <Advance phase={view.phase} reveal={view.phase === "reveal"} blocked={view.blocked} onNext={() => send({ type: "next-round" })} onSkip={() => send({ type: "skip-round" })} />
    </div>
  );
}

export function ChaineBoard({ view, send }: { view: ChaineView; send: Send }) {
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <p className="font-serif text-2xl">{view.situation}</p>
      {view.mine && <PrivateNote title={view.role ?? "Votre étape"}><p>{view.mine}</p></PrivateNote>}
      <ol className="space-y-2">
        {view.slots.map((slot, index) => (
          <li key={index}>
            <button type="button" disabled={view.phase !== "order"} onClick={() => send({ type: "order-slot", slot: index })} className={`w-full rounded-2xl border px-4 py-3 text-left text-sm ${slot.mine ? "border-terracotta" : "border-white/10"}`}>
              <span className="text-muted">{index + 1}. </span>
              {slot.text ?? "Placer mon étape ici"}
            </button>
          </li>
        ))}
      </ol>
      {view.phase === "order" && <Button variant="night" onClick={() => send({ type: "submit" })}>Valider l’ordre</Button>}
      {view.result && (
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          {view.result.order.map((step) => <li key={step}>{step}</li>)}
        </ol>
      )}
      {view.phase === "reveal" && <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />}
    </div>
  );
}

export function ContreBoard({ view, send }: { view: ContreView; send: Send }) {
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <PrivateNote title={view.persona}>
        {view.traits.map((trait) => <p key={trait}>{trait}</p>)}
        {view.past.map((item) => <p key={item} className="text-muted">{item}</p>)}
      </PrivateNote>
      <p className="font-serif text-2xl">{view.dilemma}</p>
      {view.role === "choisissant" && view.phase === "choose" && (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            const preference = String(data.get("preference") ?? "");
            const optionId = String(data.get("option") ?? "");
            send({ type: "set-proposal", text: preference });
            send({ type: "secret-choice", optionId });
          }}
        >
          <input name="preference" placeholder="Une préférence, pas la réponse" className="h-12 w-full rounded-2xl border border-white/15 bg-night-3 px-3 text-sm" />
          {view.options.map((option) => (
            <label key={option.id} className="flex items-center gap-2 rounded-2xl border border-white/10 px-4 py-3 text-sm">
              <input type="radio" name="option" value={option.id} />
              {option.label}
            </label>
          ))}
          <Button variant="night" type="submit">Choisir comme cette personne</Button>
        </form>
      )}
      {view.myChoice && <p className="text-sm text-muted">Votre choix est posé.</p>}
      {view.vote && <Votes vote={view.vote} onVote={(optionId) => send({ type: "vote", optionId })} />}
      {view.result && <p className="text-sm">{view.persona} a choisi : {view.result.choice}</p>}
      {view.phase === "reveal" && <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />}
    </div>
  );
}
