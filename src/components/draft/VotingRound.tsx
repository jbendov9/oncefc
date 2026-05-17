"use client";

import type { VotingStartPayload, PositionResult, PositionId } from "@/types/draft";

interface Props {
  round: VotingStartPayload;
  result: PositionResult | null;
  hasVoted: boolean;
  voteProgress: { voted: number; total: number };
  currentUserId: string;
  userPick: string | undefined;          // lo que el usuario eligió para esta posición
  onVote: (playerName: string) => void;
}

export default function VotingRound({
  round,
  result,
  hasVoted,
  voteProgress,
  currentUserId,
  userPick,
  onVote,
}: Props) {
  const progressPct = Math.round(((round.roundIndex + (result ? 1 : 0)) / round.total) * 100);
  const totalVotes = result ? Object.values(result.votes).reduce((a, b) => a + b, 0) : 0;

  const myPointsDelta = result?.pointsAwarded[currentUserId] ?? 0;
  const iWon = (result?.winnerUserIds ?? []).includes(currentUserId);
  const iPenalized = (result?.duplicates ?? []).includes(currentUserId);
  const iBonus = (result?.uniqueBonus ?? []).includes(currentUserId);

  return (
    <div className="flex flex-col gap-4 px-4 py-6 max-w-lg mx-auto w-full">

      {/* Header: posición + progreso */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wider">Votando</p>
            <h2 className="text-xl font-black text-[#0f2d6b]">{round.label}</h2>
          </div>
          <span className="text-sm font-bold text-gray-500">
            {round.roundIndex + 1} / {round.total}
          </span>
        </div>

        {/* Barra de progreso del juego */}
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#c8f135] rounded-full transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Tu pick */}
      {userPick && (
        <div className="bg-[#0f2d6b]/5 border border-[#0f2d6b]/10 rounded-xl px-4 py-2.5 flex items-center gap-2">
          <span className="text-xs text-gray-500">Tu pick:</span>
          <span className="text-sm font-bold text-[#0f2d6b]">{userPick}</span>
        </div>
      )}

      {/* Instrucción */}
      {!hasVoted && !result && (
        <p className="text-sm text-gray-500 text-center">
          ¿Cuál es el mejor {round.label.toLowerCase()} de la sala?
        </p>
      )}

      {/* Opciones */}
      <div className="flex flex-col gap-2">
        {round.players.map((playerName) => {
          const dupeCount = round.duplicateCounts[playerName] ?? 0;
          const isDuplicate = dupeCount >= 2;
          const voteCount = result?.votes[playerName] ?? 0;
          const votePct = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
          const isWinner = result?.winner === playerName;

          // Borde según estado
          let borderClass = "border-gray-100";
          if (result) {
            if (isWinner)  borderClass = "border-[#c8f135]";
            else if (isDuplicate && (result.duplicates.some(() => true))) borderClass = "border-yellow-300";
          } else if (isDuplicate) {
            borderClass = "border-yellow-300";
          }

          return (
            <button
              key={playerName}
              onClick={() => !hasVoted && !result && onVote(playerName)}
              disabled={hasVoted || !!result}
              className={`
                w-full border-2 rounded-xl overflow-hidden text-left transition-all
                ${borderClass}
                ${!hasVoted && !result ? "hover:border-[#4f86f7] hover:shadow-sm active:scale-[0.99] cursor-pointer" : "cursor-default"}
                ${hasVoted && !result ? "opacity-80" : ""}
              `}
            >
              <div className="px-4 py-3 flex items-center gap-3">
                {/* Avatar */}
                <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                  isWinner ? "bg-[#c8f135] text-[#0f2d6b]" : "bg-[#0f2d6b] text-white"
                }`}>
                  {playerName.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-bold text-gray-900 text-sm">{playerName}</p>

                  {/* Badges pre-voto */}
                  {!result && isDuplicate && (
                    <p className="text-xs text-yellow-600 mt-0.5">
                      ⚠ {dupeCount} jugadores lo eligieron — penalización activa
                    </p>
                  )}

                  {/* Barra de votos post-resultado */}
                  {result && (
                    <div className="flex items-center gap-2 mt-1.5">
                      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${isWinner ? "bg-[#c8f135]" : "bg-[#4f86f7]"}`}
                          style={{ width: `${votePct}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500 shrink-0 tabular-nums">
                        {votePct}% · {voteCount}v
                      </span>
                    </div>
                  )}
                </div>

                {/* Badges resultado */}
                {result && (
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {isWinner && (
                      <span className="text-xs font-bold bg-[#c8f135] text-[#0f2d6b] px-2 py-0.5 rounded-full">
                        🏆 Ganador
                      </span>
                    )}
                    {isDuplicate && (
                      <span className="text-xs font-bold bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">
                        ⚠ Duplicado
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Barra de progreso superpuesta si aún no hay resultado */}
              {!result && hasVoted && (
                <div className="h-0.5 bg-gray-50" />
              )}
            </button>
          );
        })}
      </div>

      {/* Estado: esperando votos */}
      {hasVoted && !result && (
        <div className="bg-[#f5f7fa] rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-sm text-gray-500">Esperando votos…</span>
          <span className="text-sm font-bold text-[#0f2d6b]">
            {voteProgress.voted} / {voteProgress.total}
          </span>
        </div>
      )}

      {/* Resultado personal */}
      {result && (
        <div className={`rounded-xl px-4 py-3 flex items-center gap-3 ${
          iWon && !iPenalized ? "bg-[#c8f135]/20 border border-[#c8f135]"
          : iPenalized       ? "bg-red-50 border border-red-200"
          : iBonus           ? "bg-blue-50 border border-blue-200"
          :                    "bg-gray-50 border border-gray-100"
        }`}>
          <span className="text-2xl">
            {iWon && !iPenalized ? "🏆" : iPenalized ? "💸" : iBonus ? "⭐" : "⚡"}
          </span>
          <div>
            <p className={`text-sm font-bold ${
              iWon && !iPenalized ? "text-[#5a7a00]"
              : iPenalized       ? "text-red-700"
              : iBonus           ? "text-blue-700"
              :                    "text-gray-600"
            }`}>
              {iWon && !iPenalized
                ? `+${myPointsDelta} puntos — posición ganada`
                : iPenalized && iWon
                  ? `${myPointsDelta > 0 ? "+" : ""}${myPointsDelta} puntos — ganaste pero con duplicado`
                : iPenalized
                  ? `${myPointsDelta} puntos — penalización por duplicado`
                : iBonus
                  ? `+${myPointsDelta} puntos — pick único`
                : "0 puntos"}
            </p>
            {result.winner && (
              <p className="text-xs text-gray-500 mt-0.5">
                Ganó: <strong>{result.winner}</strong>
              </p>
            )}
          </div>
        </div>
      )}

      {/* Avance automático */}
      {result && round.roundIndex + 1 < round.total && (
        <p className="text-xs text-gray-400 text-center">
          Siguiente posición en 3 segundos…
        </p>
      )}
      {result && round.roundIndex + 1 >= round.total && (
        <p className="text-sm text-gray-500 text-center font-medium">
          ¡Última posición votada! Calculando resultados…
        </p>
      )}
    </div>
  );
}
