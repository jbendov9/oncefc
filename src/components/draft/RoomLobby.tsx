"use client";

import type { RoomSnapshot } from "@/types/draft";

interface Props {
  room: RoomSnapshot;
  currentUserId: string;
  onStart: () => void;
}

export default function RoomLobby({ room, currentUserId, onStart }: Props) {
  const isCreator = room.participants[0]?.userId === currentUserId;
  const isSolo = room.participants.length === 1;
  const canStart = isCreator && room.participants.length >= 1;

  return (
    <div className="flex flex-col gap-4 px-4 py-6 max-w-lg mx-auto w-full">
      {/* Tarjeta de temática */}
      <div className="bg-[#0f2d6b] rounded-2xl p-5 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-white/50 uppercase tracking-wider mb-1">Temática</p>
            <h2 className="text-xl font-black leading-tight">{room.temaDesc}</h2>
            <p className="text-sm text-white/60 mt-1">
              Liga: {room.liga === "todas" ? "Todas las ligas" : room.liga}
            </p>
          </div>
          <div className="bg-[#c8f135] text-[#0f2d6b] font-black text-xs px-2 py-1 rounded-lg whitespace-nowrap shrink-0">
            {room.status === "WAITING" ? "Esperando" : room.status}
          </div>
        </div>
      </div>

      {/* Código de sala */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
          Código de sala — compártelo con amigos
        </p>
        <div className="flex items-center gap-3">
          <span className="text-4xl font-black tracking-widest text-[#0f2d6b] font-mono">
            {room.code}
          </span>
          <button
            onClick={() => navigator.clipboard.writeText(room.code)}
            className="text-xs text-[#1a56db] border border-[#1a56db]/30 px-3 py-1.5 rounded-lg hover:bg-[#1a56db]/5 transition"
          >
            Copiar
          </button>
        </div>
      </div>

      {/* Lista de jugadores */}
      <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
        <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">
          Jugadores ({room.participants.length})
        </p>
        <ul className="flex flex-col gap-2">
          {room.participants.map((p, i) => (
            <li key={p.userId} className="flex items-center gap-3">
              {/* Punto verde conectado */}
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              {/* Avatar letra */}
              <div className="w-8 h-8 rounded-full bg-[#0f2d6b] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {p.username[0]?.toUpperCase()}
              </div>
              <span className="text-sm font-medium text-gray-800 flex-1">
                {p.username}
                {p.userId === currentUserId && (
                  <span className="ml-1.5 text-xs text-gray-400">(tú)</span>
                )}
              </span>
              {i === 0 && (
                <span className="text-xs text-[#1a56db] font-medium">Creador</span>
              )}
            </li>
          ))}
        </ul>

        {isSolo && (
          <p className="text-xs text-gray-400 mt-4 text-center">
            Juega solo o comparte el código para que se unan amigos.
          </p>
        )}
      </div>

      {/* Botón empezar */}
      {isCreator && (
        <button
          onClick={onStart}
          disabled={!canStart}
          className={`
            w-full py-3.5 rounded-xl font-black text-base transition-all
            ${canStart
              ? "bg-[#c8f135] text-[#0f2d6b] hover:brightness-105 active:scale-95"
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }
          `}
        >
          {isSolo ? "Jugar en solitario" : `Empezar con ${room.participants.length} jugadores`}
        </button>
      )}

      {!isCreator && (
        <div className="text-center text-sm text-gray-400 py-2">
          Esperando a que el creador inicie la partida…
        </div>
      )}
    </div>
  );
}
