import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { fromId } = await req.json();
  if (!fromId) return NextResponse.json({ error: "fromId requerido" }, { status: 400 });

  const friendship = await prisma.friendship.findFirst({
    where: { fromId, toId: session.user.id, status: "PENDING" },
  });

  if (!friendship) return NextResponse.json({ error: "Solicitud no encontrada" }, { status: 404 });

  const updated = await prisma.friendship.update({
    where: { id: friendship.id },
    data:  { status: "ACCEPTED" },
  });

  return NextResponse.json({ friendship: updated });
}
