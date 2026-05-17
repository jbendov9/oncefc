const BASE_URL = "https://api.football-data.org/v4";

export const COMPETITION_CODES: Record<string, string> = {
  laliga:     "PD",
  premier:    "PL",
  bundesliga: "BL1",
  seriea:     "SA",
  ligue1:     "FL1",
};

export const LIGA_LABELS: Record<string, string> = {
  laliga:     "LaLiga",
  premier:    "Premier League",
  bundesliga: "Bundesliga",
  seriea:     "Serie A",
  ligue1:     "Ligue 1",
};

// LIGA_IDS kept as alias so imports in other files no no break
export const LIGA_IDS: Record<string, string> = COMPETITION_CODES;

const POSITION_MAP: Record<string, string> = {
  // Porteros
  "Goalkeeper":         "GK",
  // Defensas
  "Defence":            "DEF",
  "Centre-Back":        "DEF",
  "Left-Back":          "DEF",
  "Right-Back":         "DEF",
  // Centrocampistas
  "Midfield":           "MID",
  "Central Midfield":   "MID",
  "Defensive Midfield": "MID",
  "Attacking Midfield": "MID",
  "Left Midfield":      "MID",
  "Right Midfield":     "MID",
  // Delanteros
  "Offence":            "FWD",
  "Centre-Forward":     "FWD",
  "Left Winger":        "FWD",
  "Right Winger":       "FWD",
};

interface FDTeam {
  id:   number;
  name: string;
  squad: Array<{
    id:          number;
    name:        string;
    position:    string | null;
    nationality: string | null;
    dateOfBirth: string | null;
  }>;
}

interface FDResponse {
  teams: FDTeam[];
}

export interface PlayerRecord {
  id:          number;
  name:        string;
  club:        string;
  liga:        string;
  nationality: string;
  position:    string;
  foot:        string;
  imageUrl:    string | null;
  season:      number;
}

export interface ScorerRecord {
  playerId: number;
  goals:    number;
  assists:  number;
  rating:   number;
}

interface FDScorer {
  player: { id: number };
  goals:  number;
  assists: number | null;
}

interface FDScorersResponse {
  scorers: FDScorer[];
}

/** Synthetic rating: 6.5 base + goals*0.15 + assists*0.08, capped at 9.5 */
function computeRating(goals: number, assists: number): number {
  return Math.min(9.5, 6.5 + goals * 0.15 + assists * 0.08);
}

export async function fetchLeagueScorers(
  ligaSlug: string,
  season: number
): Promise<ScorerRecord[]> {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY;
  if (!apiKey) return [];

  const code = COMPETITION_CODES[ligaSlug];
  if (!code) return [];

  const res = await fetch(
    `${BASE_URL}/competitions/${code}/scorers?season=${season}&limit=100`,
    { headers: { "X-Auth-Token": apiKey } }
  );

  if (!res.ok) return [];

  const data: FDScorersResponse = await res.json();

  return (data.scorers ?? []).map((s) => ({
    playerId: s.player.id,
    goals:    s.goals ?? 0,
    assists:  s.assists ?? 0,
    rating:   computeRating(s.goals ?? 0, s.assists ?? 0),
  }));
}

/**
 * Devuelve todos los jugadores de una liga en una sola petición.
 * football-data.org incluye squads completos en el endpoint de equipos.
 */
export async function fetchLeaguePlayers(
  ligaSlug: string,
  season: number
): Promise<PlayerRecord[]> {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY;
  if (!apiKey) throw new Error("FOOTBALL_DATA_API_KEY no configurada.");

  const code = COMPETITION_CODES[ligaSlug];
  if (!code) return [];

  const res = await fetch(
    `${BASE_URL}/competitions/${code}/teams?season=${season}`,
    { headers: { "X-Auth-Token": apiKey } }
  );

  if (!res.ok) {
    throw new Error(`football-data.org ${res.status}: ${await res.text()}`);
  }

  const data: FDResponse = await res.json();

  return data.teams.flatMap((team) =>
    (team.squad ?? []).flatMap((player) => {
      if (!player.id || !player.name) return [];
      return [{
        id:          player.id,
        name:        player.name,
        club:        team.name,
        liga:        ligaSlug,
        nationality: player.nationality ?? "",
        position:    POSITION_MAP[player.position ?? ""] ?? "FWD",
        foot:        "right",
        imageUrl:    null,
        season,
      }];
    })
  );
}
