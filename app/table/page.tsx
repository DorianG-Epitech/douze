import { Suspense } from "react";
import { TableClient } from "./client";

export const metadata = { title: "Table" };

export default function TablePage() {
  return (
    <Suspense fallback={<main className="grid min-h-dvh place-items-center px-5 font-serif text-3xl">Ouverture de la table…</main>}>
      <TableClient />
    </Suspense>
  );
}
