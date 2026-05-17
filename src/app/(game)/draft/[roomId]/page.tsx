"use client";

import { useEffect, useState, use } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import RoomLobby from "@/components/draft/RoomLobby";
import FootballField from "@/components/draft/FootballField";
import VotingRound from "@/components/draft/VotingRound";
import ResultsScreen from "@/components/draft/ResultsScreen";
import SoloResultsScreen from "@/components/draft/SoloResultsScreen";
import { useDraftSocket } from "@/lib/socket/useDraftSocket";
import { useDraftStore } from "@/stores/draftStore";
import { getSocket } from "@/lib/socket/client";
import type { PositionId } from "@/types/draft";

interface PageProps {
  params: Promise<{ roomId: string }>;
}

export default function DraftRoomPage({ params }: PageProps) {
  const { roomId } = use(params);
  const { data: session, status } = useSession();
  const router = useRouter();

  // Store
  const room                = useDraftStore((s) => s.room);
  const currentVotingRound  = useDraftStore((s) => s.currentVotingRound);
  const lastPositionResult  = useDraftStore((s) => s.lastPositionResult);
  const hasVotedCurrentRound = useDraftStore((s) => s.hasVotedCurrentRound);
  const voteProgress        = useDraftStore((s) => s.voteProgress);
  const ranking             = useDraftStore((s) => s.ranking);
  const soloResult          = useDraftStore((s) => s.soloResult);
  const toasts              = useDraftStore((s) => s.toasts);
  const removeToast         = useDraftStore((s) => s.removeToast);

  // Formación local (solo hasta que se envía)
  const [formation, setFormation] = useState<Partial<Record<PositionId, string>>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  const userId = (session?.user as { id?: string })?.id ?? session?.user?.email ?? "";
  const username =
    (session?.user as { username?: string })?.username ??
    session?.user?.name ??
    session?.user?.email ??
    "Anónimo";

  const { startGame, submitFormation, castVote } = useDraftSocket(userId, username);

  // Unirse/reconectarse a la sala al montar
  useEffect(() => {
    if (!userId || !roomId) return;
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    function doJoin() {
      socket.emit("room:join", { roomId, userId, username }, () => {});
    }

    if (socket.connected) doJoin();
    else socket.once("connect", doJoin);

    return () => { socket.off("connect", doJoin); };
  }, [userId, roomId, username]);

  if (status === "loading" || !session?.user) {
    return <Spinner />;
  }

  // ── Handlers ────────────────────────────────────────────────────────────────

  function handleFormationChange(pos: PositionId, playerName: string) {
    setFormation((prev) => ({ ...prev, [pos]: playerName }));
  }

  function handleSubmit() {
    if (!room) return;
    submitFormation(room.id, formation);
    setSubmitted(true);
  }

  function handleStart() {
    if (!room) return;
    startGame(room.id);
  }

  function handleVote(playerName: string) {
    if (!room) return;
    castVote(room.id, playerName);
  }

  function handlePlayAgain() {
    // Volver al lobby de Draft para crear una nueva sala
    router.push("/draft");
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      <Header />

      {/* Toasts */}
      <div className="fixed bottom-4 left-0 right-0 z-50 flex flex-col gap-2 items-center pointer-events-none px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => removeToast(t.id)}
            className="pointer-events-auto bg-[#0f2d6b] text-white text-sm px-4 py-2.5 rounded-full shadow-lg max-w-sm text-center cursor-pointer animate-fade-in"
          >
            {t.message}
          </div>
        ))}
      </div>

      <main className="flex-1 pb-8">

        {/* Sin sala — conectando */}
        {!room && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
            <Spinner />
            <p className="text-sm text-gray-400">Conectando a la sala…</p>
          </div>
        )}

        {/* WAITING — sala de espera */}
        {room?.status === "WAITING" && (
          <RoomLobby
            room={room}
            currentUserId={userId}
            onStart={handleStart}
          />
        )}

        {/* FORMING — construir XI */}
        {room?.status === "FORMING" && (
          <div className="py-4">
            <FootballField
              formation={formation}
              onFormationChange={handleFormationChange}
              onSubmit={handleSubmit}
              submitted={submitted}
              temaSlug={room.tema}
              liga={room.liga}
            />

            {/* Progreso de envíos mientras se espera */}
            {submitted && (
              <div className="max-w-lg mx-auto px-4 mt-4">
                <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
                  <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                    Esperando formaciones
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    {room.participants.map((p) => (
                      <div
                        key={p.userId}
                        className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-full ${
                          p.submitted
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${p.submitted ? "bg-emerald-400" : "bg-gray-300"}`} />
                        {p.username}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VOTING — votación posición por posición */}
        {room?.status === "VOTING" && currentVotingRound && (
          // key en la posición para re-montar cada ronda y resetear estado local
          <VotingRound
            key={currentVotingRound.position}
            round={currentVotingRound}
            result={lastPositionResult}
            hasVoted={hasVotedCurrentRound}
            voteProgress={voteProgress}
            currentUserId={userId}
            userPick={formation[currentVotingRound.position]}
            onVote={handleVote}
          />
        )}

        {/* VOTING sin round todavía (transición) */}
        {room?.status === "VOTING" && !currentVotingRound && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
            <Spinner />
            <p className="text-sm text-gray-400">Preparando la votación…</p>
          </div>
        )}

        {/* FINISHED — resultados solitario */}
        {room?.status === "FINISHED" && room.solo && soloResult && (
          <SoloResultsScreen
            result={soloResult}
            tema={room.tema}
            liga={room.liga}
            onPlayAgain={handlePlayAgain}
          />
        )}

        {/* FINISHED — resultados multijugador */}
        {room?.status === "FINISHED" && !room.solo && (
          <ResultsScreen
            ranking={ranking.length > 0 ? ranking : room.participants
              .sort((a, b) => b.points - a.points)
              .map((p, i) => ({ userId: p.userId, username: p.username, points: p.points, rank: i + 1 }))}
            positionResults={room.positionResults}
            participants={room.participants}
            currentUserId={userId}
            onPlayAgain={handlePlayAgain}
          />
        )}
      </main>
    </>
  );
}

function Spinner() {
  return (
    <div className="w-6 h-6 border-2 border-[#1a56db] border-t-transparent rounded-full animate-spin" />
  );
}
