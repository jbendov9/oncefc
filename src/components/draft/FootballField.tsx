"use client";

import { useState } from "react";
import { POSITIONS_433, type PositionId } from "@/types/draft";
import PlayerPicker from "./PlayerPicker";

interface Props {
  formation: Partial<Record<PositionId, string>>;
  onFormationChange: (pos: PositionId, playerName: string) => void;
  onSubmit: () => void;
  submitted: boolean;
  temaSlug?: string;
  liga?: string;
}

export default function FootballField({
  formation,
  onFormationChange,
  onSubmit,
  submitted,
  temaSlug,
  liga,
}: Props) {
  const [activeSlot, setActiveSlot] = useState<PositionId | null>(null);

  const filledCount = Object.values(formation).filter(Boolean).length;
  const allFilled = filledCount === 11;
  const pickedNames = Object.values(formation).filter(Boolean) as string[];

  function handleSlotClick(posId: PositionId) {
    if (submitted) return;
    setActiveSlot((prev) => (prev === posId ? null : posId));
  }

  function handleSelect(playerName: string) {
    if (!activeSlot) return;
    onFormationChange(activeSlot, playerName);
    setActiveSlot(null);
  }

  return (
    <div className="flex flex-col gap-3 w-full max-w-lg mx-auto px-4">
      {/* Counter */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-black text-[#0f2d6b]">
          Construye tu XI
        </h2>
        <span
          className={`text-sm font-bold px-3 py-1 rounded-full ${
            allFilled
              ? "bg-[#c8f135] text-[#0f2d6b]"
              : "bg-gray-100 text-gray-500"
          }`}
        >
          {filledCount}/11
        </span>
      </div>

      {/* Field */}
      <div
        className="relative w-full rounded-2xl overflow-hidden select-none"
        style={{ backgroundColor: "#1b4332", aspectRatio: "3/4.2" }}
      >
        {/* ── Field markings ─────────────────────────────────────── */}
        {/* Outer border */}
        <div className="absolute inset-[5%] border border-white/20 rounded-sm" />
        {/* Center line */}
        <div className="absolute left-[5%] right-[5%] top-1/2 border-t border-white/20" />
        {/* Center circle */}
        <div
          className="absolute border border-white/20 rounded-full"
          style={{
            width: "22%",
            aspectRatio: "1",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
          }}
        />
        {/* Penalty box top (opponent) */}
        <div
          className="absolute border border-white/20"
          style={{
            left: "25%", right: "25%",
            top: "5%", height: "14%",
            borderTop: "none",
          }}
        />
        {/* Penalty box bottom (our GK) */}
        <div
          className="absolute border border-white/20"
          style={{
            left: "25%", right: "25%",
            bottom: "5%", height: "14%",
            borderBottom: "none",
          }}
        />

        {/* ── Position slots ─────────────────────────────────────── */}
        {POSITIONS_433.map((pos) => {
          const player = formation[pos.id];
          const isActive = activeSlot === pos.id;

          return (
            <button
              key={pos.id}
              onClick={() => handleSlotClick(pos.id)}
              disabled={submitted}
              className="absolute flex flex-col items-center gap-0.5 -translate-x-1/2 -translate-y-1/2 group"
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            >
              {/* Circle */}
              <div
                className={`
                  w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold transition-all
                  ${player
                    ? "bg-[#0f2d6b] border-2 border-[#c8f135] text-[#c8f135] shadow-lg"
                    : isActive
                      ? "bg-white text-[#0f2d6b] border-2 border-white shadow-lg scale-110"
                      : "bg-white/10 border-2 border-dashed border-white/40 text-white/60 group-hover:border-white/70 group-hover:bg-white/20"
                  }
                  ${submitted ? "cursor-default" : "cursor-pointer"}
                `}
              >
                {player
                  ? initials(player)
                  : isActive
                    ? "·"
                    : "+"}
              </div>

              {/* Label */}
              <span
                className={`
                  text-[9px] font-semibold leading-none px-1.5 py-0.5 rounded
                  ${player
                    ? "bg-[#c8f135] text-[#0f2d6b]"
                    : "bg-black/40 text-white/80"
                  }
                `}
              >
                {player ? truncate(player, 7) : pos.id.replace("_", " ")}
              </span>
            </button>
          );
        })}
      </div>

      {/* PlayerPicker panel — inline, below field */}
      {activeSlot && !submitted && (
        <PlayerPicker
          positionId={activeSlot}
          alreadyPicked={pickedNames.filter((n) => n !== formation[activeSlot])}
          temaSlug={temaSlug}
          liga={liga}
          onSelect={handleSelect}
          onClose={() => setActiveSlot(null)}
        />
      )}

      {/* Submit */}
      <button
        onClick={onSubmit}
        disabled={!allFilled || submitted}
        className={`
          w-full py-3.5 rounded-xl font-black text-base transition-all
          ${submitted
            ? "bg-emerald-500 text-white cursor-default"
            : allFilled
              ? "bg-[#c8f135] text-[#0f2d6b] hover:brightness-105 active:scale-95"
              : "bg-gray-100 text-gray-400 cursor-not-allowed"
          }
        `}
      >
        {submitted
          ? "✓ Formación enviada — esperando a los demás"
          : allFilled
            ? "Enviar formación"
            : `Faltan ${11 - filledCount} jugadores`}
      </button>
    </div>
  );
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function truncate(str: string, max: number): string {
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}
