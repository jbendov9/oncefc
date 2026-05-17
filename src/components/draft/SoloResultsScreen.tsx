"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { SoloResult } from "@/types/draft";

interface RankingEntry {
  rank:     number;
  username: string;
  points:   number;
}

interface Props {
  result:      SoloResult;
  tema:        string;
  liga:        string;
  onPlayAgain: () => void;
}

export default function SoloResultsScreen({ result, tema, liga, onPlayAgain }: Props) {
  const [ranking, setRanking] = useState<RankingEntry[]>([]);

  useEffect(() => {
    fetch(`/api/draft/ranking?tema=${tema}&liga=${liga}`)
      .then((r) => r.json())
      .then((d) => setRanking(d.entries ?? []))
      .catch(() => {});
  }, [tema, liga]);

  const ratingSum = result.entries.reduce((s, e) => s + e.rating, 0);
  const bonusCount = result.entries.filter((e) => e.temaBonus).length;

  return (
    <div className="flex flex-col gap-5 px-4 py-6 max-w-lg mx-auto w-full">

      {/* Header */}
      <div className="text-center">
        <p className="text-5xl mb-2">⚡</p>
        <h1 className="text-2xl font-black text-[#0f2d6b]">Resultado solitario</h1>
        <p className="text-4xl font-black text-[#c8f135] mt-1 drop-shadow-sm" style={{ WebkitTextStroke: "1.5px #0f2d6b" }}>
          {result.total.toFixed(1)} pts
        </p>
      </div>

      {/* Score breakdown */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">Desglose</p>
        <div className="flex justify-between text-sm mb-1">
          <span className="text-gray-600">Suma de ratings ({result.entries.length} jugadores)</span>
          <span className="font-bold text-[#0f2d6b]">{ratingSum.toFixed(1)}</span>
        </div>
        <div className="flex justify-between text-sm mb-3">
          <span className="text-gray-600">Bonus temático ({bonusCount} × 5)</span>
          <span className={`font-bold ${result.temaScore > 0 ? "text-emerald-600" : "text-gray-400"}`}>
            +{result.temaScore}
          </span>
        </div>
        <div className="border-t border-gray-100 pt-2 flex justify-between text-base font-black">
          <span className="text-gray-800">Total</span>
          <span className="text-[#0f2d6b]">{result.total.toFixed(1)}</span>
        </div>
      </div>

      {/* Per-player ratings */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <p className="text-xs text-gray-400 uppercase tracking-wider px-4 pt-4 pb-2">
          Jugadores seleccionados
        </p>
        <ul className="divide-y divide-gray-50">
          {result.entries
            .slice()
            .sort((a, b) => b.rating - a.rating)
            .map((e, i) => (
              <li key={i} className="flex items-center justify-between px-4 py-2.5 gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-xs text-gray-300 w-4 shrink-0">{i + 1}</span>
                  <p className="text-sm font-medium text-gray-800 truncate">{e.playerName}</p>
                  {e.temaBonus && (
                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full shrink-0">
                      +5 tema
                    </span>
                  )}
                </div>
                <RatingBadge rating={e.rating} />
              </li>
            ))}
        </ul>
      </div>

      {/* Daily ranking */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <p className="text-xs text-gray-400 uppercase tracking-wider px-4 pt-4 pb-2">
          Ranking del día — {tema}
        </p>
        {ranking.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4 px-4">
            Sé el primero en el ranking hoy.
          </p>
        ) : (
          <ul className="divide-y divide-gray-50">
            {ranking.map((e) => (
              <li key={e.rank} className="flex items-center gap-3 px-4 py-2.5">
                <span className={`text-sm font-black w-6 shrink-0 ${
                  e.rank === 1 ? "text-yellow-500"
                  : e.rank === 2 ? "text-gray-400"
                  : e.rank === 3 ? "text-amber-600"
                  : "text-gray-300"
                }`}>#{e.rank}</span>
                <span className="flex-1 text-sm font-medium text-gray-800 truncate">
                  {e.username}
                </span>
                <span className="text-sm font-black text-[#0f2d6b] shrink-0">
                  {e.points.toFixed(1)} pts
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2">
        <button
          onClick={onPlayAgain}
          className="w-full py-3.5 rounded-xl bg-[#c8f135] text-[#0f2d6b] font-black text-base hover:brightness-105 active:scale-95 transition"
        >
          Jugar otra
        </button>
        <Link
          href="/"
          className="w-full py-3.5 rounded-xl bg-white border border-gray-200 text-gray-600 font-semibold text-base text-center hover:bg-gray-50 transition"
        >
          Salir
        </Link>
      </div>
    </div>
  );
}

function RatingBadge({ rating }: { rating: number }) {
  const color =
    rating >= 8.5 ? "bg-emerald-500" :
    rating >= 7.5 ? "bg-blue-500" :
    rating >= 7.0 ? "bg-sky-400" :
    "bg-gray-300";

  return (
    <span className={`text-xs font-black text-white px-2 py-0.5 rounded-full shrink-0 ${color}`}>
      {rating.toFixed(1)}
    </span>
  );
}
