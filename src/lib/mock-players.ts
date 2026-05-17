import type { PositionId } from "@/types/draft";

export interface MockPlayer {
  id: string;
  name: string;
  club: string;
  nationality: string;
  foot: "left" | "right" | "both";
}

const PLAYERS: Record<string, MockPlayer[]> = {
  GK: [
    { id: "m1", name: "Ter Stegen",  club: "Barcelona",      nationality: "Alemania",  foot: "right" },
    { id: "m2", name: "Courtois",    club: "Real Madrid",    nationality: "Bélgica",   foot: "right" },
    { id: "m3", name: "Alisson",     club: "Liverpool",      nationality: "Brasil",    foot: "right" },
    { id: "m4", name: "Oblak",       club: "Atlético",       nationality: "Eslovenia", foot: "right" },
  ],
  LAT: [
    { id: "m5",  name: "Carvajal",   club: "Real Madrid",    nationality: "España",    foot: "right" },
    { id: "m6",  name: "Davies",     club: "Bayern",         nationality: "Canadá",    foot: "left"  },
    { id: "m7",  name: "Alexander-Arnold", club: "Liverpool", nationality: "Inglaterra", foot: "right" },
    { id: "m8",  name: "Grimaldo",   club: "Leverkusen",     nationality: "España",    foot: "left"  },
  ],
  CB: [
    { id: "m9",  name: "Rüdiger",    club: "Real Madrid",    nationality: "Alemania",  foot: "right" },
    { id: "m10", name: "Van Dijk",   club: "Liverpool",      nationality: "Holanda",   foot: "right" },
    { id: "m11", name: "Militão",    club: "Real Madrid",    nationality: "Brasil",    foot: "right" },
    { id: "m12", name: "Bastoni",    club: "Inter",          nationality: "Italia",    foot: "left"  },
  ],
  MID: [
    { id: "m13", name: "Kroos",      club: "Real Madrid",    nationality: "Alemania",  foot: "right" },
    { id: "m14", name: "De Bruyne",  club: "Man City",       nationality: "Bélgica",   foot: "right" },
    { id: "m15", name: "Pedri",      club: "Barcelona",      nationality: "España",    foot: "left"  },
    { id: "m16", name: "Bellingham", club: "Real Madrid",    nationality: "Inglaterra", foot: "right" },
  ],
  EXT: [
    { id: "m17", name: "Vinicius",   club: "Real Madrid",    nationality: "Brasil",    foot: "left"  },
    { id: "m18", name: "Salah",      club: "Liverpool",      nationality: "Egipto",    foot: "left"  },
    { id: "m19", name: "Sané",       club: "Bayern",         nationality: "Alemania",  foot: "left"  },
    { id: "m20", name: "Yamal",      club: "Barcelona",      nationality: "España",    foot: "right" },
  ],
  ST: [
    { id: "m21", name: "Haaland",    club: "Man City",       nationality: "Noruega",   foot: "both"  },
    { id: "m22", name: "Mbappé",     club: "Real Madrid",    nationality: "Francia",   foot: "right" },
    { id: "m23", name: "Lewandowski", club: "Barcelona",     nationality: "Polonia",   foot: "right" },
    { id: "m24", name: "Kane",       club: "Bayern",         nationality: "Inglaterra", foot: "right" },
  ],
};

function categoryFor(posId: PositionId): string {
  if (posId === "POR")                    return "GK";
  if (posId === "LI" || posId === "LD")   return "LAT";
  if (posId === "DFC_I" || posId === "DFC_D") return "CB";
  if (posId === "MC" || posId === "MC_I" || posId === "MC_D") return "MID";
  if (posId === "EI" || posId === "ED")   return "EXT";
  return "ST"; // DC
}

export function getPlayersForPosition(posId: PositionId): MockPlayer[] {
  return PLAYERS[categoryFor(posId)] ?? [];
}

export function getCategoryLabel(posId: PositionId): string {
  const map: Record<string, string> = {
    GK: "Porteros", LAT: "Laterales", CB: "Centrales",
    MID: "Mediocampistas", EXT: "Extremos", ST: "Delanteros",
  };
  return map[categoryFor(posId)] ?? "Jugadores";
}
