"use client";

import { useEffect, useState } from "react";
import type { CarteView, IncompatiblesView, IntrusView, ParadoxeView, TemoinView } from "@/lib/protocol";
import { Button } from "@/components/ui/button";
import { Advance, Coach, HostLock, PrivateNote } from "./bits";

type Send = (action: import("@/lib/protocol").Action) => void;
type Lock = { host: boolean; hostOnline: boolean };

export function ParadoxeBoard({ view, send, lock }: { view: ParadoxeView; send: Send; lock: Lock }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [draft, setDraft] = useState(view.proposal);
  useEffect(() => setDraft(view.proposal), [view.proposal]);
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      {view.hint && <PrivateNote title="Indice partiel, à ne pas lire tel quel"><p>{view.hint}</p></PrivateNote>}
      <div className="grid gap-2 sm:grid-cols-2">
        {view.examples.map((item) => (
          <p key={item.text} className="rounded-2xl bg-white/5 px-4 py-3 text-sm">
            <span className={item.fits ? "text-ok" : "text-danger"}>{item.fits ? "OUI" : "NON"}</span>
            <span className="mx-2 text-muted">·</span>
            {item.text}
          </p>
        ))}
      </div>
      {view.experiments.length > 0 && (
        <ul className="space-y-1 text-sm">
          {view.experiments.map((item) => (
            <li key={item.text}>
              <span className={item.fits ? "text-ok" : "text-danger"}>{item.fits ? "OUI" : "NON"}</span> · {item.text}
              <span className="text-muted"> — {item.by}</span>
            </li>
          ))}
        </ul>
      )}
      {view.phase === "explore" && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            {view.elements.map((el) => {
              const on = picked.includes(el.id);
              return (
                <button key={el.id} type="button" title={el.note} onClick={() => setPicked(on ? picked.filter((id) => id !== el.id) : picked.length >= 3 ? picked : [...picked, el.id])} className={`rounded-full px-3 py-1 text-xs ${on ? "bg-foam text-ink" : "bg-white/10"}`}>
                  {el.name}
                </button>
              );
            })}
          </div>
          <Button variant="night" disabled={picked.length !== 3 || view.budgetLeft === 0} onClick={() => { send({ type: "try-combo", ids: picked }); setPicked([]); }}>
            Proposer ces trois · {view.budgetLeft}
          </Button>
        </div>
      )}
      {view.phase === "explore" && (
        <Button variant="ghost" onClick={() => send({ type: "to-test" })}>
          Passer au test
        </Button>
      )}
      {view.tests && view.phase !== "reveal" && (
        <div className="space-y-2">
          {view.tests.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/5 px-3 py-2">
              <p className="text-sm">{item.text}</p>
              <div className="flex gap-1">
                <button type="button" onClick={() => send({ type: "mark", testId: item.id, fits: true })} className={`rounded-full px-3 py-1 text-xs ${item.mark === true ? "bg-pine text-foam" : "bg-white/10"}`}>Oui</button>
                <button type="button" onClick={() => send({ type: "mark", testId: item.id, fits: false })} className={`rounded-full px-3 py-1 text-xs ${item.mark === false ? "bg-terracotta text-foam" : "bg-white/10"}`}>Non</button>
              </div>
            </div>
          ))}
          <HostLock {...lock} label="Valider le classement" onClick={() => send({ type: "submit" })} />
        </div>
      )}
      <label className="block text-xs text-muted">
        Règle supposée, pour vous
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => send({ type: "set-proposal", text: draft })}
          className="mt-1 h-20 w-full rounded-2xl border border-white/10 bg-night-3 p-3 text-sm text-foam"
          placeholder="Nous pensons que…"
        />
      </label>
      {view.result && (
        <div className="rounded-2xl bg-white/5 p-4 text-sm">
          <p className="font-serif text-xl">{view.result.correct}/{view.result.total}</p>
          <p className="mt-2">{view.result.rule}</p>
        </div>
      )}
      {view.phase === "reveal" && <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />}
    </div>
  );
}

export function TemoinBoard({ view, send, lock }: { view: TemoinView; send: Send; lock: Lock }) {
  const [cat, setCat] = useState(view.categories[0]?.id ?? "lieu");
  const category = view.categories.find((item) => item.id === cat) ?? view.categories[0]!;
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <div>
        <p className="font-serif text-2xl">{view.title}</p>
        <p className="text-sm text-muted">{view.intro}</p>
        <p className="mt-1 text-xs tracking-wide text-terracotta uppercase">{view.domain}</p>
      </div>
      <PrivateNote title="Vos bribes">
        {view.clues.length === 0 ? <p>Aucune note dans cette donne.</p> : view.clues.map((clue) => <p key={clue}>{clue}</p>)}
      </PrivateNote>
      <div className="flex gap-2">
        {view.categories.map((item) => (
          <button key={item.id} type="button" onClick={() => setCat(item.id)} className={`rounded-full px-3 py-1 text-xs ${item.id === category.id ? "bg-foam text-ink" : "bg-white/10"}`}>
            {item.label}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[320px] gap-1" style={{ gridTemplateColumns: `88px repeat(${category.values.length}, minmax(64px, 1fr))` }}>
          <div />
          {category.values.map((value) => (
            <div key={value.id} className="px-1 text-center text-[11px] text-muted">{value.short}</div>
          ))}
          {view.people.map((person) => (
            <Row key={person.id} person={person.label}>
              {category.values.map((value) => {
                const mark = view.marks[`${category.id}:${person.id}:${value.id}`];
                const truth = view.result?.truth[category.id]?.[person.id] === value.id;
                return (
                  <button
                    key={value.id}
                    type="button"
                    disabled={view.phase !== "deduce"}
                    onClick={() => send({ type: "cycle", category: category.id, row: person.id, value: value.id })}
                    className={`h-12 rounded-xl border text-sm ${
                      mark === "yes" ? "border-terracotta bg-terracotta text-foam" : mark === "no" ? "border-white/10 text-muted line-through" : "border-white/10"
                    } ${view.phase === "reveal" && truth ? "ring-2 ring-ok" : ""}`}
                  >
                    {mark === "yes" ? "oui" : mark === "no" ? "non" : ""}
                  </button>
                );
              })}
            </Row>
          ))}
        </div>
      </div>
      {view.phase === "deduce" ? (
        <HostLock {...lock} label="Valider la soirée" onClick={() => send({ type: "submit" })} />
      ) : (
        <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />
      )}
      {view.result && (
        <>
          <p className="text-sm">{view.result.outcome}</p>
          <Archive items={view.result.archive} />
        </>
      )}
    </div>
  );
}

function Row({ person, children }: { person: string; children: React.ReactNode }) {
  return (
    <>
      <div className="flex items-center text-sm">{person}</div>
      {children}
    </>
  );
}

export function IncompatBoard({ view, send, lock }: { view: IncompatiblesView; send: Send; lock: Lock }) {
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <p className="text-sm text-muted">{view.legend}</p>
      <PrivateNote title="Vos indices">
        {view.clues.map((clue) => <p key={clue}>{clue}</p>)}
      </PrivateNote>
      {view.fields.map((field) => (
        <div key={field.id}>
          <p className="mb-1 text-xs tracking-wide text-muted uppercase">{field.label}</p>
          <div className="flex flex-wrap gap-2">
            {field.options.map((option) => (
              <button key={option.id} type="button" disabled={view.phase !== "deduce"} onClick={() => send({ type: "set-field", field: field.id, value: view.draft[field.id] === option.id ? null : option.id })} className={`rounded-full px-3 py-1 text-sm ${view.draft[field.id] === option.id ? "bg-foam text-ink" : "bg-white/10"}`}>
                {option.label}
              </button>
            ))}
          </div>
        </div>
      ))}
      {view.phase === "deduce" ? (
        <HostLock {...lock} label="Valider la combinaison" onClick={() => send({ type: "submit" })} />
      ) : (
        <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />
      )}
      {view.result && (
        <>
          <p className="text-sm">{view.result.solution.map((item) => `${item.label} : ${item.value}`).join(" · ")}</p>
          <Archive items={view.result.archive} />
        </>
      )}
    </div>
  );
}

export function IntrusBoard({ view, send, lock }: { view: IntrusView; send: Send; lock: Lock }) {
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <p className="text-sm text-muted">{view.story}</p>
      <PrivateNote title="Vos séries">
        {view.series.map((words) => <p key={words.join("-")}>{words.join(", ")}</p>)}
      </PrivateNote>
      <div className="space-y-2">
        {view.options.map((option) => (
          <button key={option.id} type="button" disabled={view.phase !== "deduce"} onClick={() => send({ type: "select-word", id: option.id })} className={`w-full rounded-2xl border px-4 py-3 text-left text-sm ${view.selected === option.id ? "border-terracotta bg-terracotta/20" : "border-white/10"} ${view.result?.classification === option.label ? "ring-2 ring-ok" : ""}`}>
            {option.label}
          </button>
        ))}
      </div>
      {view.phase === "deduce" ? (
        <HostLock {...lock} label="Valider la classification" onClick={() => send({ type: "submit" })} />
      ) : (
        <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />
      )}
      {view.result && (
        <ul className="space-y-1 text-sm text-muted">
          {view.result.archive.map((item) => <li key={item.words.join()}>{item.holder} : {item.words.join(", ")}</li>)}
        </ul>
      )}
    </div>
  );
}

export function CarteBoard({ view, send, lock }: { view: CarteView; send: Send; lock: Lock }) {
  const [picked, setPicked] = useState<string | null>(null);
  const label = (id: string | null) => view.landmarks.find((item) => item.id === id)?.label ?? "";
  return (
    <div className="space-y-4">
      <Coach text={view.coach} />
      <div>
        <p className="font-serif text-2xl">{view.title}</p>
        <p className="text-sm text-muted">{view.intro}</p>
      </div>
      <PrivateNote title="Vos notes">
        {view.clues.map((clue) => <p key={clue}>{clue}</p>)}
      </PrivateNote>
      <div className="mx-auto grid max-w-xl grid-cols-4 gap-2">
        {view.grid.map((row, r) =>
          row.map((cell, c) => {
            const truth = view.result?.truth[r]?.[c];
            const wrong = view.phase === "reveal" && truth !== cell;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={view.phase !== "deduce"}
                onClick={() => send({ type: "place-landmark", r, c, landmarkId: picked })}
                className={`flex aspect-square items-center justify-center rounded-2xl border px-1 text-center text-xs ${
                  wrong ? "border-danger" : "border-white/10 bg-white/5"
                }`}
              >
                {label(cell) || "·"}
              </button>
            );
          }),
        )}
      </div>
      <p className="text-center text-[11px] tracking-[0.2em] text-muted uppercase">Nord</p>
      {view.phase === "deduce" && (
        <div className="flex flex-wrap gap-2">
          {view.landmarks.map((spot) => (
            <button key={spot.id} type="button" onClick={() => setPicked(picked === spot.id ? null : spot.id)} className={`rounded-full px-3 py-1 text-xs ${picked === spot.id ? "bg-foam text-ink" : "bg-white/10"}`}>
              {spot.label}
            </button>
          ))}
        </div>
      )}
      {view.phase === "deduce" ? (
        <HostLock {...lock} label="Valider la carte" onClick={() => send({ type: "submit" })} />
      ) : (
        <Advance phase="reveal" reveal blocked={false} onNext={() => send({ type: "next-round" })} onSkip={() => undefined} />
      )}
      {view.result && <Archive items={view.result.archive} />}
    </div>
  );
}

function Archive({ items }: { items: { holder: string; text: string }[] }) {
  return (
    <details className="rounded-2xl bg-white/5 p-4 text-sm">
      <summary className="cursor-pointer text-muted">Toutes les notes</summary>
      <ul className="mt-3 space-y-2">
        {items.map((item, index) => (
          <li key={`${item.holder}-${index}`}>
            <span className="text-muted">{item.holder}. </span>
            {item.text}
          </li>
        ))}
      </ul>
    </details>
  );
}
