"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function JoinForm() {
  const [code, setCode] = useState("");
  const router = useRouter();
  return (
    <form
      className="rounded-3xl border border-line bg-white/70 p-5 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        const clean = code.toUpperCase().replace(/[^A-Z]/g, "");
        if (clean.length === 4) router.push(`/table/?code=${clean}`);
      }}
    >
      <p className="text-xs tracking-[0.16em] text-ink-soft uppercase">Déjà une table</p>
      <h2 className="mt-1 font-serif text-3xl">Rejoindre</h2>
      <div className="mt-4 flex gap-2">
        <Input
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          placeholder="CODE"
          maxLength={4}
          aria-label="Code de la table"
          className="font-mono tracking-[0.25em] uppercase"
        />
        <Button variant="ink" type="submit">
          Entrer
        </Button>
      </div>
    </form>
  );
}
