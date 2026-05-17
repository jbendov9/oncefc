import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { COMPETITION_CODES, fetchLeaguePlayers, fetchLeagueScorers } from "@/lib/football-api/client";
import { isLeagueCached } from "@/lib/football-api/cache";
import type { Prisma } from "@prisma/client";

const DEFAULT_SEASON = 2025;
const RESULTS_LIMIT  = 20;

// ── Seed: poblar DB desde football-data.org ───────────────────────────────────

async function seedLeagueIfNeeded(ligaSlug: string, season: number): Promise<void> {
  if (!process.env.FOOTBALL_DATA_API_KEY) return;

  const cached = await isLeagueCached(ligaSlug, season);
  if (cached) return;

  let players: Awaited<ReturnType<typeof fetchLeaguePlayers>>;
  try {
    players = await fetchLeaguePlayers(ligaSlug, season);
  } catch {
    return;
  }

  if (!players.length) return;

  await Promise.all(
    players.map((p) =>
      prisma.player.upsert({
        where:  { id: p.id },
        update: { name: p.name, club: p.club, nationality: p.nationality, position: p.position, foot: p.foot, imageUrl: p.imageUrl },
        create: p,
      })
    )
  );

  // Seed ratings from scorers endpoint (best-effort, won't block if it fails)
  try {
    const scorers = await fetchLeagueScorers(ligaSlug, season);
    await Promise.all(
      scorers.map((s) =>
        prisma.player.updateMany({
          where: { id: s.playerId },
          data:  { rating: s.rating },
        })
      )
    );
  } catch {
    // Non-critical — players without ratings get a default in scoring
  }
}

// ── Handler ───────────────────────────────────────────────────────────────────

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const liga     = searchParams.get("liga")     ?? "todas";
  const foot     = searchParams.get("foot")     ?? "";
  const position = searchParams.get("position") ?? "";
  const search   = searchParams.get("search")   ?? "";
  const season   = Number(searchParams.get("season") ?? DEFAULT_SEASON);
  const nationalitiesRaw = searchParams.get("nationalities") ?? "";

  const nationalities = nationalitiesRaw
    ? nationalitiesRaw.split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const targetLigas: string[] =
    liga === "todas" ? Object.keys(COMPETITION_CODES) : [liga];

  await Promise.all(targetLigas.map((l) => seedLeagueIfNeeded(l, season)));

  const where: Prisma.PlayerWhereInput = {
    season,
    liga: liga === "todas" ? { in: Object.keys(COMPETITION_CODES) } : liga,
    ...(foot          && { foot }),
    ...(position      && { position }),
    ...(nationalities.length && { nationality: { in: nationalities } }),
    ...(search        && { name: { contains: search, mode: "insensitive" as const } }),
  };

  const players = await prisma.player.findMany({
    where,
    take:    RESULTS_LIMIT,
    orderBy: { name: "asc" },
    select: {
      id: true, name: true, club: true, liga: true,
      nationality: true, position: true, foot: true, imageUrl: true,
    },
  });

  return NextResponse.json({ players });
}
