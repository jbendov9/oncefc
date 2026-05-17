import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db/prisma";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { username } = await req.json();
  if (!username) return NextResponse.json({ error: "Username requerido" }, { status: 400 });

  const target = await prisma.user.findUnique({ where: { username } });
  if (!target) return NextResponse.json({ error: "Usuario no encontrado" }, { status: 404 });
  if (target.id === session.user.id) return NextResponse.json({ error: "No puedes agregarte a ti mismo" }, { status: 400 });

  // Check if friendship already exists in either direction
  const existing = await prisma.friendship.findFirst({
    where: {
      OR: [
        { fromId: session.user.id, toId: target.id },
        { fromId: target.id, toId: session.user.id },
      ],
    },
  });

  if (existing) {
    const msg = existing.status === "ACCEPTED" ? "Ya sois amigos" : "Solicitud ya enviada";
    return NextResponse.json({ error: msg }, { status: 409 });
  }

  const friendship = await prisma.friendship.create({
    data: { fromId: session.user.id, toId: target.id },
  });

  return NextResponse.json({ friendship }, { status: 201 });
}
