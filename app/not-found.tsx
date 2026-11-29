import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-5 py-24">
      <h1 className="font-serif text-5xl">Cette page n’est pas à la table.</h1>
      <Link href="/" className="mt-6 inline-block text-terracotta">
        Retour aux douze jeux
      </Link>
    </main>
  );
}
