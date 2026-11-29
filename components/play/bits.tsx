"use client";

import type { VoteState } from "@/lib/protocol";
import { Button } from "@/components/ui/button";

export function Coach({ text }: { text: string }) {
  return <p className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm leading-relaxed text-foam/85">{text}</p>;
}

export function PrivateNote({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-terracotta/40 bg-terracotta/10 p-4">
      <p className="text-[11px] font-medium tracking-[0.16em] text-terracotta uppercase">{title}</p>
      <div className="mt-2 space-y-2 text-sm leading-relaxed">{children}</div>
    </section>
  );
}

export function Votes({ vote, onVote }: { vote: VoteState; onVote: (id: string) => void }) {
  if (vote.options.length === 0) {
    return <p className="text-sm text-muted">{vote.cast}/{vote.needed} ont voté. Vous ne votez pas cette manche.</p>;
  }
  return (
    <div className="space-y-2">
      <p className="text-xs tracking-wide text-muted uppercase">{vote.cast}/{vote.needed} ont voté · on peut changer d’avis</p>
      {vote.options.map((option) => (
        <button
          key={option.id}
          type="button"
          disabled={!vote.canVote}
          onClick={() => onVote(option.id)}
          className={`w-full rounded-2xl border px-4 py-3 text-left text-sm leading-snug transition-colors ${
            vote.myVote === option.id ? "border-terracotta bg-terracotta/20" : "border-white/10 bg-white/5 hover:bg-white/10"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Advance({
  phase,
  reveal,
  blocked,
  onNext,
  onSkip,
}: {
  phase: string;
  reveal: boolean;
  blocked: boolean;
  onNext: () => void;
  onSkip: () => void;
}) {
  if (reveal || phase === "reveal") {
    return (
      <Button variant="night" onClick={onNext}>
        Manche suivante
      </Button>
    );
  }
  if (!blocked) return null;
  return (
    <Button variant="ghost" onClick={onSkip}>
      Le joueur clé est parti — passer la manche
    </Button>
  );
}

export function HostLock({
  host,
  hostOnline,
  disabled,
  label,
  onClick,
}: {
  host: boolean;
  hostOnline: boolean;
  disabled?: boolean;
  label: string;
  onClick: () => void;
}) {
  if (!host && hostOnline) return <p className="text-xs text-muted">L’hôte valide pour toute la table, afin d’éviter un clic de trop.</p>;
  return (
    <Button variant="night" disabled={disabled} onClick={onClick}>
      {label}
    </Button>
  );
}
