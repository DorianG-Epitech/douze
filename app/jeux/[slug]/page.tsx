import Link from "next/link";
import { notFound } from "next/navigation";
import { GAMES, gameBySlug } from "@/lib/meta";

export function generateStaticParams() {
  return GAMES.map((game) => ({ slug: game.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const game = gameBySlug(slug);
  return { title: game?.title ?? "Jeu" };
}

export default async function RulesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const game = gameBySlug(slug);
  if (!game) notFound();
  return (
    <main className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/" className="text-sm text-ink-soft">
        ← Tous les jeux
      </Link>
      <p className="mt-8 text-xs tracking-[0.16em] text-ink-soft uppercase">{game.players} · {game.minutes}</p>
      <h1 className="mt-2 font-serif text-6xl leading-none">{game.title}</h1>
      <p className="mt-5 text-lg leading-relaxed text-ink-soft">{game.pitch}</p>
      <ol className="mt-8 space-y-4">
        {game.steps.map((step, index) => (
          <li key={step} className="flex gap-4">
            <span className="font-serif text-2xl text-terracotta">{index + 1}</span>
            <p className="pt-1 leading-relaxed">{step}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 space-y-3 rounded-3xl bg-white/70 p-5 text-sm leading-relaxed">
        <p><strong>Contrainte. </strong>{game.constraint}</p>
        <p><strong>Score. </strong>{game.scoring}</p>
        <p><strong>Exemple. </strong>{game.example}</p>
      </div>
      <Link href={`/nouvelle/?jeu=${game.slug}`} className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-6 text-foam">
        Ouvrir une table
      </Link>
    </main>
  );
}
