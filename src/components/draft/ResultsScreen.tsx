"use client";

import Link from "next/link";
import type { RankEntry, PositionResult, ParticipantSnapshot } from "@/types/draft";

interface Props {
  ranking: RankEntry[];
  positionResults: PositionResult[];
  participants: ParticipantSnapshot[];
  currentUserId: string;
  onPlayAgain: () => void;
}

// Estadísticas por usuario calculadas de los resultados de posición
function buildStats(userId: string, positionResults: PositionResult[]) {
  let positionsWon = 0;
  let uniqueBonuses = 0;
  let penalties = 0;

  for (const r of positionResults) {
    if (r.winnerUserIds.includes(userId)) positionsWon++;
    if (r.uniqueBonus.includes(userId))  uniqueBonuses++;
    if (r.duplicates.includes(userId))   penalties++;
  }

  return { positionsWon, uniqueBonuses, penalties };
}

// MVP: usuario que ganó más posiciones con picks únicos (el más original)
function findMVP(
  positionResults: PositionResult[],
  participants: ParticipantSnapshot[]
): { username: string; player: string; position: string } | null {
  // Para cada resultado, buscar picks únicos que ganaron
  const scores: Record<string, number> = {};
  const bestPlay: Record<string, { player: string; position: string }> = {};

  for (const r of positionResults) {
    for (const userId of r.winnerUserIds) {
      if (r.uniqueBonus.includes(userId)) {
        scores[userId] = (scores[userId] ?? 0) + 1;
        if (!bestPlay[userId]) {
          bestPlay[userId] = { player: r.winner ?? "", position: r.position };
        }
      }
    }
  }

  const topUserId = Object.entries(scores).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!topUserId || !bestPlay[topUserId]) return null;

  const participant = participants.find((p) => p.userId === topUserId);
  if (!participant) return null;

  return {
    username: participant.username,
    player: bestPlay[topUserId].player,
    position: bestPlay[topUserId].position,
  };
}

const PODIUM_ORDER = [1, 0, 2]; // índices: 2º, 1º, 3º para el efecto visual
const PODIUM_HEIGHT = ["h-20", "h-28", "h-16"];
const PODIUM_LABEL = ["🥈", "🥇", "🥉"];

export default function ResultsScreen({
  ranking,
  positionResults,
  participants,
  currentUserId,
  onPlayAgain,
}: Props) {
  const top3 = ranking.slice(0, 3);
  const mvp = findMVP(positionResults, participants);

  return (
    <div className="flex flex-col gap-6 px-4 py-6 max-w-lg mx-auto w-full">

      {/* Título */}
      <div className="text-center">
        <p className="text-4xl mb-1">🏆</p>
        <h1 className="text-2xl font-black text-[#0f2d6b]">Resultado final</h1>
        <p className="text-sm text-gray-400 mt-1">
          {positionResults.length} posiciones votadas
        </p>
      </div>

      {/* Podio top 3 */}
      {top3.length >= 2 && (
        <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
          <div className="flex items-end justify-center gap-3">
            {PODIUM_ORDER.map((rankIdx, colIdx) => {
              const entry = top3[rankIdx];
              if (!entry) return <div key={colIdx} className="flex-1" />;
              const isMe = entry.userId === currentUserId;

              return (
                <div key={entry.userId} className="flex flex-col items-center gap-2 flex-1">
                  {/* Avatar */}
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg ${
                    rankIdx === 0
                      ? "bg-[#c8f135] text-[#0f2d6b] ring-4 ring-[#c8f135]/30"
                      : "bg-[#0f2d6b] text-white"
                  }`}>
                    {entry.username[0]?.toUpperCase()}
                  </div>

                  <div className="text-center">
                    <p className={`text-xs font-bold truncate max-w-[80px] ${isMe ? "text-[#1a56db]" : "text-gray-700"}`}>
                      {isMe ? "Tú" : entry.username}
                    </p>
                    <p className="text-sm font-black text-[#0f2d6b]">{entry.points} pts</p>
                  </div>

                  {/* Pedestal */}
                  <div className={`w-full rounded-t-lg ${PODIUM_HEIGHT[colIdx]} ${
                    rankIdx === 0 ? "bg-[#c8f135]" : rankIdx === 1 ? "bg-[#1a56db]" : "bg-[#4f86f7]"
                  } flex items-start justify-center pt-1`}>
                    <span className="text-lg">{PODIUM_LABEL[colIdx]}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MVP */}
      {mvp && (
        <div className="bg-[#0f2d6b] rounded-2xl p-4 text-white">
          <div className="flex items-center gap-3">
            <span className="text-3xl">⭐</span>
            <div>
              <p className="text-xs text-white/50 uppercase tracking-wider">MVP de la partida</p>
              <p className="font-black text-base leading-tight">
                {mvp.username}
                <span className="font-normal text-white/60 text-sm ml-2">
                  eligió {mvp.player} cuando nadie más lo hizo
                </span>
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tabla completa */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
        <p className="text-xs text-gray-400 uppercase tracking-wider px-4 pt-4 pb-2">
          Clasificación completa
        </p>
        <ul className="divide-y divide-gray-50">
          {ranking.map((entry) => {
            const stats = buildStats(entry.userId, positionResults);
            const isMe = entry.userId === currentUserId;

            return (
              <li
                key={entry.userId}
                className={`px-4 py-3 flex items-center gap-3 ${isMe ? "bg-[#f5f7fa]" : ""}`}
              >
                {/* Posición */}
                <span className={`text-sm font-black w-6 shrink-0 ${
                  entry.rank === 1 ? "text-yellow-500"
                  : entry.rank === 2 ? "text-gray-400"
                  : entry.rank === 3 ? "text-amber-600"
                  : "text-gray-300"
                }`}>
                  #{entry.rank}
                </span>

                {/* Avatar */}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  isMe ? "bg-[#1a56db] text-white" : "bg-gray-100 text-gray-600"
                }`}>
                  {entry.username[0]?.toUpperCase()}
                </div>

                {/* Nombre */}
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold truncate ${isMe ? "text-[#1a56db]" : "text-gray-800"}`}>
                    {isMe ? `${entry.username} (tú)` : entry.username}
                  </p>

                  {/* Pills de desglose */}
                  <div className="flex flex-wrap gap-1 mt-1">
                    {stats.positionsWon > 0 && (
                      <Pill color="lime">{stats.positionsWon} pos. ganadas</Pill>
                    )}
                    {stats.uniqueBonuses > 0 && (
                      <Pill color="blue">{stats.uniqueBonuses} únicos</Pill>
                    )}
                    {stats.penalties > 0 && (
                      <Pill color="red">{stats.penalties} penalización{stats.penalties > 1 ? "es" : ""}</Pill>
                    )}
                  </div>
                </div>

                {/* Puntos */}
                <span className="text-base font-black text-[#0f2d6b] shrink-0">
                  {entry.points} pts
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Botones */}
      <div className="flex flex-col gap-3">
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

function Pill({
  children,
  color,
}: {
  children: React.ReactNode;
  color: "lime" | "blue" | "red";
}) {
  const cls = {
    lime: "bg-[#c8f135]/20 text-[#5a7a00]",
    blue: "bg-blue-50 text-blue-600",
    red:  "bg-red-50 text-red-600",
  }[color];

  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${cls}`}>
      {children}
    </span>
  );
}
