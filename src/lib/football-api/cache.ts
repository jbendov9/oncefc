import { prisma } from "@/lib/db/prisma";
import type { Player } from "@prisma/client";

// Número mínimo de jugadores en DB para considerar una liga "cacheada"
const MIN_CACHED_PLAYERS = 400;

/**
 * Devuelve true si la liga+temporada ya tiene suficientes jugadores en DB.
 * Se usa para evitar llamadas innecesarias a la API.
 */
export async function isLeagueCached(ligaSlug: string, season: number): Promise<boolean> {
  const count = await prisma.player.count({
    where: { liga: ligaSlug, season },
  });
  return count >= MIN_CACHED_PLAYERS;
}

/**
 * Guarda jugadores en DB con upsert (actualiza si ya existe el id).
 * Los jugadores vienen del wrapper de API sin el campo `id` (se usa el de API-Football).
 */
export async function savePlayers(
  players: Array<Omit<Player, "id"> & { apiId: number }>
): Promise<void> {
  await Promise.all(
    players.map((p) =>
      prisma.player.upsert({
        where:  { id: p.apiId },
        update: {
          name:        p.name,
          club:        p.club,
          nationality: p.nationality,
          position:    p.position,
          foot:        p.foot,
          imageUrl:    p.imageUrl,
        },
        create: {
          id:          p.apiId,
          name:        p.name,
          club:        p.club,
          liga:        p.liga,
          nationality: p.nationality,
          position:    p.position,
          foot:        p.foot,
          imageUrl:    p.imageUrl,
          season:      p.season,
        },
      })
    )
  );
}

/**
 * Versión que recibe el id de API-Football explícitamente desde la respuesta mapeada.
 * El wrapper client.ts no incluye el id en el objeto para que encaje con Player sin id;
 * esta función recibe la respuesta raw antes del mapeo.
 */
export async function saveRawApiPlayers(
  entries: Array<{
    player: { id: number; name: string; nationality: string; photo: string; foot: string };
    statistics: Array<{ team: { name: string }; games: { position: string } }>;
  }>,
  ligaSlug: string,
  season: number
): Promise<void> {
  const API_POSITION_MAP: Record<string, string> = {
    Goalkeeper: "GK",
    Defender:   "DEF",
    Midfielder: "MID",
    Attacker:   "FWD",
  };

  const toUpsert = entries.flatMap((entry) => {
    const stat = entry.statistics[0];
    if (!stat) return [];
    const position = API_POSITION_MAP[stat.games.position ?? ""] ?? "FWD";
    const foot = normalizeFoot(entry.player.foot);
    return [{
      id:          entry.player.id,
      name:        entry.player.name,
      club:        stat.team.name,
      liga:        ligaSlug,
      nationality: entry.player.nationality ?? "",
      position,
      foot,
      imageUrl:    entry.player.photo ?? null,
      season,
    }];
  });

  await Promise.all(
    toUpsert.map((p) =>
      prisma.player.upsert({
        where:  { id: p.id },
        update: { name: p.name, club: p.club, nationality: p.nationality, position: p.position, foot: p.foot, imageUrl: p.imageUrl },
        create: p,
      })
    )
  );
}

function normalizeFoot(foot: string): string {
  const f = (foot ?? "").toLowerCase();
  if (f === "left")  return "left";
  if (f === "right") return "right";
  if (f === "both")  return "both";
  return "right";
}
