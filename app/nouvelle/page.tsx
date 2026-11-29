import { Suspense } from "react";
import { NewTable } from "./client";

export const metadata = { title: "Nouvelle table" };

export default function NewTablePage() {
  return (
    <Suspense fallback={<main className="grid min-h-dvh place-items-center px-5 font-serif text-3xl">Préparation…</main>}>
      <NewTable />
    </Suspense>
  );
}
