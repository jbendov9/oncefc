import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const friendships = await prisma.friendship.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ fromId: session.user.id }, { toId: session.user.id }],
    },
    include: {
      from: { select: { id: true, username: true, avatarUrl: true } },
      to:   { select: { id: true, username: true, avatarUrl: true } },
    },
  });

  const friends = friendships.map((f) =>
    f.fromId === session.user!.id ? f.to : f.from
  );

  return NextResponse.json({ friends });
}
