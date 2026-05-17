"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { positionCategory, temaToQueryParams } from "@/lib/football-api/tema-filters";
import { getCategoryLabel } from "@/lib/mock-players";
import type { PositionId } from "@/types/draft";

interface ApiPlayer {
  id: number;
  name: string;
  club: string;
  liga: string;
  nationality: string;
  position: string;
  foot: string;
  imageUrl: string | null;
}

interface Props {
  positionId: PositionId;
  alreadyPicked: string[];
  temaSlug?: string;
  liga?: string;
  onSelect: (playerName: string) => void;
  onClose: () => void;
}

export default function PlayerPicker({
  positionId,
  alreadyPicked,
  temaSlug,
  liga,
  onSelect,
  onClose,
}: Props) {
  const [search, setSearch]   = useState("");
  const [players, setPlayers] = useState<ApiPlayer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const category     = positionCategory(positionId);
  const categoryLabel = getCategoryLabel(positionId);

  // Fetch jugadores al abrir o al cambiar la búsqueda (debounced)
  useEffect(() => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");

      try {
        const params = temaToQueryParams(temaSlug ?? "", {
          liga:     liga === "todas" ? undefined : liga,
          position: category,
          search:   search.trim() || undefined,
          season:   2025,
        });

        const res = await fetch(`/api/players?${params.toString()}`, {
          signal: ctrl.signal,
        });

        if (!res.ok) throw new Error(`Error ${res.status}`);
        const data = await res.json();
        setPlayers(data.players ?? []);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setError("No se pudieron cargar los jugadores.");
      } finally {
        setLoading(false);
      }
    }, search ? 350 : 0); // debounce solo en búsqueda

    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [positionId, temaSlug, liga, category, search]);

  return (
    <div className="mt-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-[#f5f7fa]">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider">Elegir jugador</p>
          <p className="text-sm font-bold text-[#0f2d6b]">{categoryLabel}</p>
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-gray-200 text-gray-500 transition"
          aria-label="Cerrar"
        >
          ✕
        </button>
      </div>

      {/* Search */}
      <div className="px-4 py-2 border-b border-gray-50">
        <input
          autoFocus
          type="text"
          placeholder="Buscar jugador o club…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#4f86f7] focus:border-transparent"
        />
      </div>

      {/* Content */}
      <ul className="divide-y divide-gray-50 max-h-64 overflow-y-auto">

        {/* Skeleton */}
        {loading && Array.from({ length: 3 }).map((_, i) => (
          <li key={i} className="px-4 py-3 flex items-center gap-3 animate-pulse">
            <div className="w-9 h-9 rounded-full bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 bg-gray-200 rounded w-2/3" />
              <div className="h-2.5 bg-gray-100 rounded w-1/2" />
            </div>
            <div className="w-10 h-2.5 bg-gray-100 rounded shrink-0" />
          </li>
        ))}

        {/* Error */}
        {!loading && error && (
          <li className="px-4 py-6 text-center text-sm text-red-500">{error}</li>
        )}

        {/* Sin resultados */}
        {!loading && !error && players.length === 0 && (
          <li className="px-4 py-6 text-center text-sm text-gray-400">
            {search ? "No se encontraron jugadores con esa búsqueda." : "No hay jugadores disponibles para esta combinación de filtros."}
          </li>
        )}

        {/* Lista */}
        {!loading && !error && players.map((player) => {
          const isPicked = alreadyPicked.includes(player.name);
          return (
            <PlayerRow
              key={player.id}
              player={player}
              isPicked={isPicked}
              onSelect={() => { if (!isPicked) onSelect(player.name); }}
            />
          );
        })}
      </ul>

      {/* Footer: aviso sin API key */}
      {!loading && !error && players.length === 0 && !search && (
        <div className="px-4 py-2 bg-yellow-50 border-t border-yellow-100">
          <p className="text-xs text-yellow-600 text-center">
            Configura FOOTBALL_API_KEY en .env.local para datos reales.
          </p>
        </div>
      )}
    </div>
  );
}

// ── Row component ─────────────────────────────────────────────────────────────

function PlayerRow({
  player,
  isPicked,
  onSelect,
}: {
  player: ApiPlayer;
  isPicked: boolean;
  onSelect: () => void;
}) {
  const footLabel = { left: "🦶 Zurdo", right: "Diestro", both: "Ambidiestro" }[player.foot] ?? "";

  return (
    <li>
      <button
        onClick={onSelect}
        disabled={isPicked}
        className={`
          w-full flex items-center gap-3 px-4 py-3 text-left transition
          ${isPicked
            ? "opacity-40 cursor-not-allowed"
            : "hover:bg-[#f5f7fa] active:bg-[#eef1f8]"
          }
        `}
      >
        {/* Foto o avatar de letras */}
        <div className="w-9 h-9 rounded-full shrink-0 overflow-hidden bg-[#0f2d6b] flex items-center justify-center">
          {player.imageUrl ? (
            <Image
              src={player.imageUrl}
              alt={player.name}
              width={36}
              height={36}
              className="object-cover w-full h-full"
              onError={(e) => {
                // Si la imagen falla, ocultar y mostrar iniciales vía CSS
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : (
            <span className="text-[#c8f135] text-xs font-black">
              {player.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
            </span>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">{player.name}</p>
          <p className="text-xs text-gray-400 truncate">
            {player.club} · {player.nationality}
          </p>
        </div>

        {/* Pie */}
        <span className="text-xs text-gray-400 shrink-0">{footLabel}</span>

        {isPicked && <span className="text-xs text-emerald-500 font-medium shrink-0">✓</span>}
      </button>
    </li>
  );
}
