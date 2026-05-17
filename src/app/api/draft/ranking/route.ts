import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const tema = searchParams.get("tema") ?? "";
  const liga = searchParams.get("liga") ?? "todas";

  // Today's UTC date range
  const now = new Date();
  const startOfDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const endOfDay   = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  const rooms = await prisma.draftRoom.findMany({
    where: {
      solo:      true,
      status:    "FINISHED",
      tema:      tema || undefined,
      liga:      liga === "todas" ? undefined : liga,
      createdAt: { gte: startOfDay, lt: endOfDay },
    },
    include: {
      participants: {
        include: { user: { select: { username: true } } },
        orderBy: { points: "desc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "asc" },
  });

  // Flatten to one entry per room (best participant = solo player)
  const entries = rooms
    .flatMap((r) =>
      r.participants.map((p) => ({
        username: p.user.username,
        points:   p.points,
        tema:     r.tema,
        liga:     r.liga,
      }))
    )
    .sort((a, b) => b.points - a.points)
    .slice(0, 10)
    .map((e, i) => ({ ...e, rank: i + 1 }));

  return NextResponse.json({ entries });
}
