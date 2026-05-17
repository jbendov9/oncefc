import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Header from "@/components/layout/Header";
import FriendActions from "@/components/profile/FriendActions";
import PendingRequests from "@/components/profile/PendingRequests";
import AddFriendForm from "@/components/profile/AddFriendForm";

interface Props {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { username } = await params;
  return {
    title:       username,
    description: `Perfil de ${username} en OnceFC — historial de partidas y estadísticas.`,
    openGraph:   { title: `${username} · OnceFC` },
  };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const session = await auth();
  const myId = session?.user?.id;

  const user = await prisma.user.findUnique({
    where: { username },
    include: {
      stats: true,
      draftSessions: {
        include: { room: true },
        orderBy: { room: { createdAt: "desc" } },
        take: 5,
      },
    },
  });

  if (!user) notFound();

  const isOwn = myId === user.id;

  // Estado de amistad con el usuario logueado
  let friendStatus: "none" | "pending_sent" | "pending_received" | "friends" = "none";
  if (myId && !isOwn) {
    const friendship = await prisma.friendship.findFirst({
      where: {
        OR: [
          { fromId: myId, toId: user.id },
          { fromId: user.id, toId: myId },
        ],
      },
    });
    if (friendship) {
      if (friendship.status === "ACCEPTED") friendStatus = "friends";
      else if (friendship.fromId === myId) friendStatus = "pending_sent";
      else friendStatus = "pending_received";
    }
  }

  // Amigos del usuario
  const friendships = await prisma.friendship.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ fromId: user.id }, { toId: user.id }],
    },
    include: {
      from: { select: { id: true, username: true } },
      to:   { select: { id: true, username: true } },
    },
    take: 10,
  });
  const friends = friendships.map((f) =>
    f.fromId === user.id ? f.to : f.from
  );

  // Solicitudes recibidas pendientes (solo perfil propio)
  const pendingReceived = isOwn
    ? await prisma.friendship.findMany({
        where: { toId: user.id, status: "PENDING" },
        include: { from: { select: { id: true, username: true } } },
      })
    : [];

  const initial = user.username[0].toUpperCase();
  const stats = user.stats;

  return (
    <>
      <Header />
      <main className="max-w-2xl mx-auto px-4 py-8 w-full flex flex-col gap-4">

        {/* ── Avatar + nombre ── */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#0f2d6b] flex items-center justify-center text-[#c8f135] text-2xl font-black shrink-0">
              {initial}
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl font-black text-gray-900">{user.username}</h1>
              {isOwn && <p className="text-sm text-gray-400">{user.email}</p>}
            </div>
            {!isOwn && myId && (
              <FriendActions
                targetUsername={user.username}
                targetId={user.id}
                initialStatus={friendStatus}
              />
            )}
          </div>
        </div>

        {/* ── Stats ── */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard label="Partidas" value={stats?.draftPlayed ?? 0} />
          <StatCard label="Victorias" value={stats?.draftWins ?? 0} />
          <StatCard label="Puntos" value={stats?.totalPoints ?? 0} />
        </div>

        {/* ── Historial ── */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3">
            Últimas partidas
          </h2>
          {user.draftSessions.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">
              Todavía no hay partidas registradas.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-gray-50">
              {user.draftSessions.map((s) => {
                const pos = s.room.status === "FINISHED" ? "Finalizada" : s.room.status;
                return (
                  <li key={s.id} className="flex items-center justify-between py-2.5 gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">
                        {s.room.temaDesc}
                      </p>
                      <p className="text-xs text-gray-400">{pos} · {s.room.liga}</p>
                    </div>
                    <span className="text-sm font-black text-[#0f2d6b] shrink-0">
                      {s.points} pts
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* ── Solicitudes pendientes (solo perfil propio) ── */}
        {isOwn && pendingReceived.length > 0 && (
          <PendingRequests requests={pendingReceived.map((r) => r.from)} />
        )}

        {/* ── Amigos ── */}
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h2 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3">
            Amigos ({friends.length})
          </h2>
          {friends.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-3">Sin amigos aún.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {friends.map((f) => (
                <li key={f.id}>
                  <a
                    href={`/perfil/${f.username}`}
                    className="flex items-center gap-2 bg-[#f5f7fa] hover:bg-gray-100 transition px-3 py-1.5 rounded-full text-sm font-medium text-[#0f2d6b]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#0f2d6b] text-[#c8f135] text-[10px] font-black flex items-center justify-center">
                      {f.username[0].toUpperCase()}
                    </span>
                    {f.username}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {isOwn && <AddFriendForm />}
        </div>

      </main>
    </>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl p-4 text-center shadow-sm">
      <p className="text-2xl font-black text-[#0f2d6b]">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
