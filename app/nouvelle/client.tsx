"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { OpenTable } from "@/components/open-table";
import { gameBySlug } from "@/lib/meta";

export function NewTable() {
  const params = useSearchParams();
  const game = gameBySlug(params.get("jeu") ?? "");
  if (!game) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5">
        <h1 className="font-serif text-4xl">Ce jeu n’existe pas.</h1>
        <Link href="/" className="mt-4 text-sm underline">
          Retour aux douze
        </Link>
      </main>
    );
  }
  return <OpenTable slug={game.slug} title={game.title} />;
}
