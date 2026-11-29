"use client";

import { useState } from "react";
import type { AngleView, FrequenceView, MemoireView, SignalView } from "@/lib/protocol";
import { SOUND_TOKENS } from "@/lib/symbols";
import { SIGNAL_SYMBOLS } from "@/lib/symbols";
import { playSequence } from "@/lib/audio";
import { AbstractMark, SoundMark } from "@/components/glyphs";
import { Button } from "@/components/ui/button";
import { Advance, Coach, HostLock, PrivateNote, Votes } from "./bits";

type Send = (action: import("@/lib/protocol").Action) => void;
type Lock = { host: boolean; hostOnline: boolean };

export function SignalBoard({ view, send, lock }: { view: SignalView; send: Send; lock: Lock }) {
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {view.lexicon.map((entry) => (
          <div key={entry.symbol} className={`min-w-24 rounded-2xl px-2 py-2 text-center ${view.shifted.includes(entry.symbol) ? "bg-terracotta/20" : "bg-white/5"}`}>
            <AbstractMark id={entry.symbol} className="mx-auto h-6 w-6" />
            <p className="mt-1 text-[10px] leading-tight text-muted">{entry.glosses.join(" · ")}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted">Émetteur : {view.emetteur}{view.shifted.length ? " · en terracotta, un sens vient de changer" : ""}</p>
      {view.secret && (
        <PrivateNote title="Situation à transmettre">
          <p className="font-serif text-xl leading-snug">{view.secret.text}</p>
          <p className="text-xs text-muted">{view.secret.family}</p>
        </PrivateNote>
      )}
      {view.role === "emetteur" && view.phase === "compose" && (
        <SequenceEditor
          sequence={view.sequence ?? []}
          min={5}
          max={5}
          onChange={(symbols) => send({ type: "set-sequence", symbols })}
          onSend={() => send({ type: "send-signal" })}
          kind="signal"
        />
      )}
      {view.sequence && view.sent && <SignalStrip symbols={view.sequence} />}
      {view.options && view.phase !== "guess" && view.phase !== "reveal" && (
        <OptionList options={view.options} />
      )}
      {view.vote && <Votes vote={view.vote} onVote={(optionId) => send({ type: "vote", optionId })} />}
      {view.result && (
        <p className={`rounded-2xl px-4 py-3 text-sm ${view.result.success ? "bg-pine/30" : "bg-white/5"}`}>
          {view.result.success ? "Trouvé." : "Raté."} C’était : {view.result.correctText}
        </p>
      )}
      <Advance phase={view.phase} reveal={view.phase === "reveal"} blocked={view.blocked} onNext={() => send({ type: "next-round" })} onSkip={() => send({ type: "skip-round" })} />
      <span className="hidden">{lock.host}</span>
    </div>
  );
}

export function FrequenceBoard({ view, send }: { view: FrequenceView; send: Send; lock: Lock }) {
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <p className="text-xs text-muted">Émetteur : {view.emetteur}</p>
      {view.secret && (
        <PrivateNote title="Notion à faire entendre">
          <p className="font-serif text-xl leading-snug">{view.secret.text}</p>
        </PrivateNote>
      )}
      {view.role === "emetteur" && view.phase === "compose" && (
        <SequenceEditor
          sequence={view.sequence ?? []}
          min={4}
          max={8}
          onChange={(symbols) => send({ type: "set-sequence", symbols })}
          onSend={() => send({ type: "send-signal" })}
          kind="sound"
        />
      )}
      {view.sequence && view.sent && (
        <div className="space-y-3">
          <SoundStrip tokens={view.sequence} />
          <Button variant="night" onClick={() => playSequence(view.sequence!)}>
            Écouter la fréquence
          </Button>
        </div>
      )}
      {view.options && view.phase === "compose" && <OptionList options={view.options} />}
      {view.vote && <Votes vote={view.vote} onVote={(optionId) => send({ type: "vote", optionId })} />}
      {view.result && (
        <p className={`rounded-2xl px-4 py-3 text-sm ${view.result.success ? "bg-pine/30" : "bg-white/5"}`}>
          {view.result.success ? "Reconnu." : "À côté."} C’était : {view.result.correctText}
        </p>
      )}
      <Advance phase={view.phase} reveal={view.phase === "reveal"} blocked={view.blocked} onNext={() => send({ type: "next-round" })} onSkip={() => send({ type: "skip-round" })} />
    </div>
  );
}

function OptionList({ options }: { options: { id: string; text: string }[] }) {
  return (
    <ul className="space-y-2">
      {options.map((option, index) => (
        <li key={option.id} className="rounded-2xl border border-white/10 px-4 py-3 text-sm">
          <span className="mr-2 text-muted">{index + 1}.</span>
          {option.text}
        </li>
      ))}
    </ul>
  );
}

function SignalStrip({ symbols }: { symbols: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {symbols.map((id, index) => (
        <div key={`${id}-${index}`} className="flex h-16 w-16 items-center justify-center rounded-2xl bg-foam text-ink">
          <AbstractMark id={id} />
        </div>
      ))}
    </div>
  );
}

function SoundStrip({ tokens }: { tokens: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tokens.map((id, index) => (
        <div key={`${id}-${index}`} className="flex h-16 min-w-16 flex-col items-center justify-center rounded-2xl bg-foam px-2 text-ink">
          <SoundMark id={id} />
          <span className="text-[10px]">{SOUND_TOKENS.find((token) => token.id === id)?.label}</span>
        </div>
      ))}
    </div>
  );
}

function SequenceEditor({
  sequence,
  min,
  max,
  onChange,
  onSend,
  kind,
}: {
  sequence: string[];
  min: number;
  max: number;
  onChange: (next: string[]) => void;
  onSend: () => void;
  kind: "signal" | "sound";
}) {
  const ready = sequence.length >= min && sequence.length <= max;
  return (
    <div className="space-y-3">
      <div className="flex min-h-20 flex-wrap gap-2 rounded-3xl border border-dashed border-white/20 p-3">
        {sequence.length === 0 && <p className="text-sm text-muted">Le signal est encore vide.</p>}
        {sequence.map((id, index) => (
          <button key={`${id}-${index}`} type="button" onClick={() => onChange(sequence.filter((_, i) => i !== index))} className="rounded-2xl bg-foam px-2 py-1 text-ink">
            {kind === "signal" ? <AbstractMark id={id} /> : <SoundMark id={id} />}
          </button>
        ))}
      </div>
      <div className={`grid gap-2 ${kind === "signal" ? "grid-cols-4 sm:grid-cols-8" : "grid-cols-3 sm:grid-cols-6"}`}>
        {(kind === "signal" ? SIGNAL_SYMBOLS.map((id) => ({ id, label: "" })) : SOUND_TOKENS).map((token) => (
          <button
            key={token.id}
            type="button"
            disabled={sequence.length >= max}
            onClick={() => onChange([...sequence, token.id])}
            className="flex flex-col items-center rounded-2xl bg-white/5 px-1 py-2 text-foam hover:bg-white/10 disabled:opacity-40"
          >
            {kind === "signal" ? <AbstractMark id={token.id} className="h-7 w-7" /> : <SoundMark id={token.id} className="h-7 w-8" />}
            {token.label && <span className="mt-1 text-[10px] text-muted">{token.label}</span>}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {kind === "sound" && (
          <Button variant="ghost" disabled={sequence.length === 0} onClick={() => playSequence(sequence)}>
            Écouter
          </Button>
        )}
        <Button variant="night" disabled={!ready} onClick={onSend}>
          Envoyer le signal ({sequence.length}/{kind === "signal" ? "5" : "4–8"})
        </Button>
      </div>
    </div>
  );
}

export function AngleBoard({ view, send }: { view: AngleView; send: Send; lock: Lock }) {
  const [text, setText] = useState("");
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <p className="text-sm text-muted">{view.prompt}</p>
      {view.mine && (
        <PrivateNote title={view.mine.attributeLabel}>
          <p className="font-serif text-2xl">{view.mine.value}</p>
          <p>Contrainte : {view.mine.constraint}</p>
        </PrivateNote>
      )}
      {view.phase === "describe" && view.mine && !view.yourText && (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); send({ type: "describe", text }); }}>
          <textarea value={text} onChange={(event) => setText(event.target.value)} className="h-24 w-full rounded-2xl border border-white/15 bg-night-3 p-3 text-sm" placeholder="Décrivez seulement ce que vous savez" />
          <Button variant="night" type="submit">Poser la description</Button>
        </form>
      )}
      {view.statements.map((item) => (
        <p key={item.author} className="rounded-2xl bg-white/5 px-4 py-3 text-sm"><span className="text-muted">{item.author} · {item.attributeLabel}. </span>{item.text}</p>
      ))}
      {view.phase !== "describe" && view.fields.map((field) => (
        <div key={field.id}>
          <p className="mb-1 text-xs tracking-wide text-muted uppercase">{field.label}{field.mine ? " · la vôtre, à faire remplir" : ""}</p>
          <div className="flex flex-wrap gap-2">
            {field.options.map((option) => (
              <button key={option} type="button" disabled={field.mine || view.phase !== "assemble"} onClick={() => send({ type: "set-field", field: field.id, value: field.value === option ? null : option })} className={`rounded-full px-3 py-1 text-xs ${field.value === option ? "bg-foam text-ink" : "bg-white/10"}`}>
                {option}
              </button>
            ))}
          </div>
        </div>
      ))}
      {view.phase === "assemble" && <Button variant="night" onClick={() => send({ type: "submit" })}>Valider la créature</Button>}
      {view.result && <p className="text-sm">{view.result.name}. {view.result.truth.map((item) => `${item.label} : ${item.value}`).join(" · ")}</p>}
      {view.phase === "reveal" && <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />}
    </div>
  );
}

export function MemoireBoard({ view, send, lock }: { view: MemoireView; send: Send; lock: Lock }) {
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState("");
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <div>
        <p className="font-serif text-2xl">{view.title}</p>
        <p className="text-sm text-muted">{view.intro}</p>
        <p className="mt-1 text-xs tracking-wide text-terracotta uppercase">Vous retenez : {view.category}</p>
      </div>
      {view.eventLabel && <p className="text-sm">{view.eventLabel}</p>}
      <PrivateNote title="Votre carnet">
        {view.notes.map((note) => <p key={note}>{note}</p>)}
      </PrivateNote>
      {view.phase === "story" && (
        <Button variant="night" disabled={view.youReady} onClick={() => send({ type: "memory-ready" })}>
          {view.youReady ? `Retenu · ${view.ready}/${view.readyNeeded}` : "Retenu, on continue"}
        </Button>
      )}
      <ul className="space-y-2">
        {view.log.map((entry, index) => (
          <li key={index} className="rounded-2xl bg-white/5 px-4 py-3 text-sm">
            <p>{entry.asker} : {entry.question}</p>
            {entry.reply && <p className="mt-1 text-muted">{entry.replier} : {entry.reply}</p>}
          </li>
        ))}
      </ul>
      {view.phase === "questions" && !view.pending && (
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); send({ type: "ask", text: question }); setQuestion(""); }}>
          <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Une question aux autres" className="h-12 flex-1 rounded-2xl border border-white/15 bg-night-3 px-3 text-sm" />
          <Button variant="night" type="submit">Demander</Button>
        </form>
      )}
      {view.youMayReply && (
        <form className="flex gap-2" onSubmit={(event) => { event.preventDefault(); send({ type: "reply", text: reply }); setReply(""); }}>
          <input value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Réponse courte, depuis votre catégorie" className="h-12 flex-1 rounded-2xl border border-white/15 bg-night-3 px-3 text-sm" />
          <Button variant="night" type="submit">Répondre</Button>
        </form>
      )}
      {view.phase === "questions" && <Button variant="ghost" onClick={() => send({ type: "to-test" })}>Passer au quiz</Button>}
      {view.questions && view.phase !== "reveal" && view.questions.map((question) => (
        <div key={question.id} className="space-y-2">
          <p className="text-sm">{question.prompt}</p>
          <div className="flex flex-wrap gap-2">
            {question.options.map((option) => (
              <button key={option} type="button" onClick={() => send({ type: "quiz-answer", questionId: question.id, option })} className={`rounded-full px-3 py-1 text-xs ${question.chosen === option ? "bg-foam text-ink" : "bg-white/10"}`}>{option}</button>
            ))}
          </div>
        </div>
      ))}
      {view.phase === "quiz" && <HostLock {...lock} label="Valider le quiz" onClick={() => send({ type: "submit" })} />}
      {view.result && (
        <div className="space-y-1 text-sm">
          {view.result.answers.map((item) => <p key={item.prompt}>{item.prompt} — {item.answer}</p>)}
        </div>
      )}
      {view.phase === "reveal" && <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />}
    </div>
  );
}
