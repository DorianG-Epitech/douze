"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { openHostTable } from "@/components/net/party";

export function OpenTable({ slug, title }: { slug: string; title: string }) {
  const [nick, setNick] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
      <p className="text-xs tracking-[0.16em] text-ink-soft uppercase">Nouvelle table</p>
      <h1 className="mt-2 font-serif text-5xl">{title}</h1>
      <p className="mt-3 text-ink-soft">
        Vous serez l’hôte : la partie tourne dans ce navigateur, et les autres s’y relient directement. Un code de quatre lettres leur suffit.
      </p>
      <form
        className="mt-6 space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          setPending(true);
          setError(null);
          void openHostTable(slug, nick).then((result) => {
            if (!result.ok) {
              setError(result.error);
              setPending(false);
              return;
            }
            router.push(`/table/?code=${result.code}`);
          });
        }}
      >
        <Input value={nick} onChange={(event) => setNick(event.target.value)} placeholder="Votre pseudo" autoFocus />
        {error && <p className="text-sm text-terracotta">{error}</p>}
        <Button variant="ink" type="submit" disabled={pending}>
          {pending ? "Ouverture…" : "Ouvrir la table"}
        </Button>
      </form>
    </main>
  );
}
