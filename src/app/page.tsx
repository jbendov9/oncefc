import { prisma } from "@/lib/db/prisma";
import Header from "@/components/layout/Header";
import Link from "next/link";

// Siempre renderizar en el servidor, nunca cachear estáticamente
// (necesita DB en tiempo real para el ranking y el contador de partidas)
export const dynamic = "force-dynamic";

// ── Daily tema rotation (fallback if no DailyTema in DB) ─────────────────────

const TEMA_ROTATION = [
  { slug: "sudamericanos", title: "Sudamericanos",  emoji: "🌎" },
  { slug: "zurdos",        title: "Zurdos",         emoji: "🦶" },
  { slug: "espanoles",     title: "Españoles",      emoji: "🇪🇸" },
  { slug: "africanos",     title: "Africanos",      emoji: "🌍" },
  { slug: "sub23",         title: "Sub-23",         emoji: "🌱" },
  { slug: "veteranos",     title: "Veteranos",      emoji: "🧓" },
];

function getDailyTema() {
  const dayOfYear = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86_400_000
  );
  return TEMA_ROTATION[dayOfYear % TEMA_ROTATION.length];
}

// ── Coming-soon games ─────────────────────────────────────────────────────────

const COMING_SOON = [
  { title: "Campo",     emoji: "🟩", desc: "Rellena la cuadrícula con jugadores que cumplan los criterios de fila y columna." },
  { title: "Cadena",    emoji: "🔗", desc: "Conecta jugadores por clubes, ligas o selecciones sin repetir." },
  { title: "Élite",     emoji: "🏆", desc: "Adivina el Top 10 de goleadores, asistentes o el ranking de tu liga." },
  { title: "Cartonazo", emoji: "🎱", desc: "Bingo de fútbol: completa tu cartón con jugadores de las grandes ligas." },
  { title: "Legado",    emoji: "📜", desc: "¿Reconoces al jugador con solo sus estadísticas de carrera?" },
];

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const tema = getDailyTema();

  // Today UTC range
  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const endOfDay   = new Date(startOfDay.getTime() + 86_400_000);

  // Partidas jugadas hoy (solo + multi)
  const [gamesCount, rankingRaw] = await Promise.all([
    prisma.draftRoom.count({
      where: { status: "FINISHED", createdAt: { gte: startOfDay, lt: endOfDay } },
    }),
    prisma.draftRoom.findMany({
      where: {
        solo:      true,
        status:    "FINISHED",
        tema:      tema.slug,
        createdAt: { gte: startOfDay, lt: endOfDay },
      },
      include: {
        participants: {
          include: { user: { select: { username: true } } },
          orderBy: { points: "desc" },
          take: 1,
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const ranking = rankingRaw
    .flatMap((r) => r.participants.map((p) => ({ username: p.user.username, points: p.points })))
    .sort((a, b) => b.points - a.points)
    .slice(0, 5)
    .map((e, i) => ({ ...e, rank: i + 1 }));

  return (
    <>
      <Header />
      <main className="flex-1 max-w-5xl mx-auto px-4 py-8 w-full">

        {/* Hero */}
        <section className="mb-8">
          <h1 className="text-2xl font-black text-[#0f2d6b] mb-1">Juegos de fútbol</h1>
          <p className="text-gray-500 text-sm">
            Datos reales · LaLiga, Premier League, Bundesliga, Serie A y Ligue 1
          </p>
        </section>

        {/* Game grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-10">

          {/* Draft — destacado, ocupa 2 columnas */}
          <Link
            href="/draft"
            className="group relative flex flex-col gap-4 rounded-2xl p-6 bg-[#0f2d6b] text-white transition-all hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 sm:col-span-2 lg:col-span-2"
          >
            {/* Badges */}
            <div className="flex flex-wrap gap-2">
              <span className="text-xs font-bold bg-[#c8f135] text-[#0f2d6b] px-2.5 py-0.5 rounded-full">
                Multijugador + Solitario
              </span>
              <span className="text-xs font-semibold bg-white/10 text-white/80 px-2.5 py-0.5 rounded-full">
                {gamesCount > 0 ? `${gamesCount} partida${gamesCount !== 1 ? "s" : ""} hoy` : "Sé el primero hoy"}
              </span>
            </div>

            {/* Title row */}
            <div className="flex items-center gap-3">
              <span className="text-4xl">⚽</span>
              <div>
                <h2 className="text-2xl font-black leading-tight">Draft</h2>
                <p className="text-white/60 text-sm mt-0.5">
                  Construye tu XI bajo una temática y compite en tiempo real.
                </p>
              </div>
            </div>

            {/* Daily tema chip */}
            <div className="flex items-center gap-2 bg-white/10 rounded-xl px-4 py-2.5 w-fit">
              <span className="text-xl">{tema.emoji}</span>
              <div>
                <p className="text-[10px] text-white/50 uppercase tracking-wider leading-none mb-0.5">
                  Temática del día
                </p>
                <p className="text-sm font-bold text-white">{tema.title}</p>
              </div>
            </div>

            <span className="text-sm font-semibold text-[#c8f135] mt-auto group-hover:underline">
              Jugar →
            </span>
          </Link>

          {/* Coming-soon cards */}
          {COMING_SOON.map((game) => (
            <div
              key={game.title}
              className="relative flex flex-col gap-3 rounded-2xl p-5 bg-white border border-gray-100 opacity-50 cursor-not-allowed select-none"
            >
              <span className="absolute top-3 right-3 text-xs font-bold bg-gray-200 text-gray-500 px-2 py-0.5 rounded-full">
                Próximamente
              </span>
              <span className="text-3xl">{game.emoji}</span>
              <div>
                <h2 className="font-bold text-lg leading-tight text-gray-900">{game.title}</h2>
                <p className="text-sm mt-1 text-gray-500">{game.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Daily ranking */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
              Ranking solitario hoy
            </h2>
            <span className="text-xs text-gray-400">— {tema.emoji} {tema.title}</span>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {ranking.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">
                Nadie ha jugado en solitario hoy todavía.{" "}
                <Link href="/draft" className="text-[#1a56db] font-semibold hover:underline">
                  Sé el primero
                </Link>
              </p>
            ) : (
              <ul className="divide-y divide-gray-50">
                {ranking.map((e) => (
                  <li key={e.rank} className="flex items-center gap-3 px-5 py-3">
                    <span className={`text-sm font-black w-6 shrink-0 ${
                      e.rank === 1 ? "text-yellow-500"
                      : e.rank === 2 ? "text-gray-400"
                      : e.rank === 3 ? "text-amber-600"
                      : "text-gray-300"
                    }`}>
                      #{e.rank}
                    </span>
                    <span className="flex-1 text-sm font-medium text-gray-800 truncate">
                      {e.username}
                    </span>
                    <span className="text-sm font-black text-[#0f2d6b] shrink-0">
                      {e.points.toFixed ? e.points.toFixed(1) : e.points} pts
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

      </main>

      <footer className="bg-[#0f2d6b] text-white/40 text-xs text-center py-4 mt-auto">
        © {new Date().getFullYear()} OnceFC · Datos vía football-data.org
      </footer>
    </>
  );
}
