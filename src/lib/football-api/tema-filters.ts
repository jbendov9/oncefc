// Mapea el slug de temática a los filtros que se pasan a /api/players

export interface TemaApiFilters {
  foot?:         string;   // "left" | "right" | "both"
  nationalities?: string[]; // lista de países para filtrar
  // Nota: age_max / age_min requieren post-processing en la ruta API
  // porque API-Football no filtra por edad directamente
}

const SOUTH_AMERICAN_COUNTRIES = [
  "Argentina", "Brazil", "Colombia", "Uruguay", "Chile",
  "Peru", "Ecuador", "Paraguay", "Bolivia", "Venezuela",
];

const AFRICAN_COUNTRIES = [
  "Nigeria", "Ghana", "Senegal", "Ivory Coast", "Egypt",
  "Morocco", "Cameroon", "Mali", "Algeria", "Tunisia",
  "South Africa", "Guinea", "Congo DR", "Gabon", "Zambia",
];

const EUROPEAN_COUNTRIES = [
  "Spain", "France", "Germany", "Italy", "Portugal",
  "England", "Netherlands", "Belgium", "Croatia", "Denmark",
  "Sweden", "Norway", "Poland", "Czech Republic", "Serbia",
  "Austria", "Switzerland", "Slovakia", "Hungary", "Romania",
];

export const TEMA_FILTERS: Record<string, TemaApiFilters> = {
  zurdos:        {}, // API-Football no devuelve pierna dominante en el endpoint de stats
  sudamericanos: { nationalities: SOUTH_AMERICAN_COUNTRIES },
  africanos:     { nationalities: AFRICAN_COUNTRIES },
  espanoles:     { nationalities: ["Spain"] },
  europeos:      { nationalities: EUROPEAN_COUNTRIES },
  // sub23 y veteranos se filtran por edad en la ruta API
  // (no tienen filtro en este mapa)
  sub23:         {},
  veteranos:     {},
  laliga_only:   {},
  champions:     {},
  goleadores:    {},
};

/**
 * Convierte los filtros de temática a query params para /api/players.
 */
export function temaToQueryParams(
  temaSlug: string,
  extras?: { liga?: string; position?: string; search?: string; season?: number }
): URLSearchParams {
  const filters = TEMA_FILTERS[temaSlug] ?? {};
  const params = new URLSearchParams();

  if (filters.foot) params.set("foot", filters.foot);
  if (filters.nationalities?.length) {
    params.set("nationalities", filters.nationalities.join(","));
  }
  if (extras?.liga && extras.liga !== "todas") params.set("liga", extras.liga);
  if (extras?.position)  params.set("position", extras.position);
  if (extras?.search)    params.set("search", extras.search);
  if (extras?.season)    params.set("season", String(extras.season));

  return params;
}

// Posición interna (PositionId) → categoría para la API
export function positionCategory(posId: string): "GK" | "DEF" | "MID" | "FWD" {
  if (posId === "POR")                              return "GK";
  if (["LI", "LD", "DFC_I", "DFC_D"].includes(posId)) return "DEF";
  if (["MC", "MC_I", "MC_D"].includes(posId))      return "MID";
  return "FWD"; // EI, ED, DC
}
