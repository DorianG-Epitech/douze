import Link from "next/link";
import { GAMES } from "@/lib/meta";
import { JoinForm } from "@/components/join-form";

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-20">
      <header className="flex items-center justify-between pt-6 text-[11px] tracking-[0.22em] text-ink-soft uppercase">
        <span>Salon coopératif</span>
        <span>Sans compte</span>
      </header>
      <section className="mt-10 grid items-end gap-8 lg:grid-cols-[1.4fr_0.7fr]">
        <div>
          <h1 className="font-serif text-7xl leading-none sm:text-8xl">Douze</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
            Douze jeux pour raisonner ensemble. Chacun reçoit autre chose : un rôle, une note, un angle mort. La table ne voit que ce que vous décidez de montrer.
          </p>
        </div>
        <JoinForm />
      </section>
      <section className="mt-14 grid gap-4 md:grid-cols-2">
        {GAMES.map((game, index) => (
          <Link
            key={game.slug}
            href={`/jeux/${game.slug}`}
            className="group rounded-3xl border border-line bg-white/55 p-5 transition-transform hover:-translate-y-0.5"
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-serif text-sm text-ink-soft">{String(index + 1).padStart(2, "0")}</p>
              <p className="text-xs text-ink-soft">{game.players} · {game.minutes}</p>
            </div>
            <div className="mt-3 h-1.5 w-12 rounded-full" style={{ background: game.accent }} />
            <h2 className="mt-3 font-serif text-3xl">{game.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{game.pitch}</p>
            <p className="mt-4 text-sm text-terracotta">Lire les règles</p>
          </Link>
        ))}
      </section>
      <footer className="mt-16 border-t border-line pt-6 text-sm text-ink-soft">
        Une table, un code, des écrans séparés. Les secrets restent sur le serveur : votre navigateur ne reçoit que ce que votre siège a le droit de voir.
      </footer>
    </main>
  );
}
