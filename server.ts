// Load .env.local before anything else
import { readFileSync } from "fs";
try {
  const raw = readFileSync(".env.local", "utf-8");
  for (const line of raw.split("\n")) {
    const m = line.match(/^([^#=\s][^=]*)=(.*)$/);
    if (m && !process.env[m[1].trim()]) {
      process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  }
} catch { /* .env.local may not exist in production */ }

import { createServer } from "http";
import { Server } from "socket.io";
import { randomInt } from "crypto";
import { PrismaClient } from "@prisma/client";
import {
  calcPositionResult,
  applyPositionResult,
  buildRanking,
} from "./src/lib/game-logic/draft";
import {
  POSITIONS_433,
  VOTING_ORDER,
  type Room,
  type Participant,
  type ClientEvents,
  type ServerEvents,
  type RoomSnapshot,
  type PositionId,
  type SoloResultEntry,
} from "./src/types/draft";

const prisma = new PrismaClient();

// ── Estado en memoria ─────────────────────────────────────────────────────────

const rooms = new Map<string, Room>();
const codeToRoomId = new Map<string, string>();
// socketId → { roomId, userId }
const socketMeta = new Map<string, { roomId: string; userId: string }>();

// ── Helpers ───────────────────────────────────────────────────────────────────

function generateCode(): string {
  let code: string;
  do {
    code = String(randomInt(1000, 9999));
  } while (codeToRoomId.has(code));
  return code;
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function toSnapshot(room: Room): RoomSnapshot {
  return {
    id: room.id,
    code: room.code,
    status: room.status,
    tema: room.tema,
    temaDesc: room.temaDesc,
    liga: room.liga,
    solo: room.solo,
    participants: room.participants.map((p) => ({
      userId: p.userId,
      username: p.username,
      submitted: p.submitted,
      points: p.points,
    })),
    currentPositionIndex: room.currentPositionIndex,
    positionResults: room.positionResults,
  };
}

function broadcastRoomState(io: Server, room: Room) {
  io.to(room.id).emit("room:state", toSnapshot(room));
}

function scheduleRoomCleanup(room: Room) {
  setTimeout(() => {
    codeToRoomId.delete(room.code);
    rooms.delete(room.id);
  }, 30 * 60 * 1000);
}

// ── DB persistence helpers ────────────────────────────────────────────────────

async function persistRoomCreate(room: Room): Promise<void> {
  try {
    await prisma.draftRoom.create({
      data: {
        id:       room.id,
        code:     room.code,
        status:   room.status as "WAITING" | "FORMING" | "VOTING" | "FINISHED",
        tema:     room.tema,
        temaDesc: room.temaDesc,
        liga:     room.liga,
        solo:     room.solo,
      },
    });
  } catch (e) {
    console.error("[db] persistRoomCreate failed:", e);
  }
}

async function persistParticipantJoin(roomId: string, userId: string): Promise<void> {
  try {
    await prisma.draftParticipant.upsert({
      where:  { roomId_userId: { roomId, userId } },
      update: {},
      create: { roomId, userId, formation: {}, points: 0, submitted: false },
    });
  } catch (e) {
    console.error("[db] persistParticipantJoin failed:", e);
  }
}

async function persistGameFinished(room: Room): Promise<void> {
  try {
    await prisma.draftRoom.update({
      where: { id: room.id },
      data:  { status: "FINISHED" },
    });

    for (const p of room.participants) {
      await prisma.draftParticipant.upsert({
        where:  { roomId_userId: { roomId: room.id, userId: p.userId } },
        update: { formation: p.formation, points: p.points, submitted: true },
        create: { roomId: room.id, userId: p.userId, formation: p.formation, points: p.points, submitted: true },
      });

      // Update UserStats
      const isWinner = room.participants[0]?.userId === p.userId
        ? room.participants.every((other) => other.points <= p.points)
        : false;
      const actualWinner = room.participants.reduce(
        (best, cur) => cur.points > best.points ? cur : best,
        room.participants[0]
      );

      await prisma.userStats.upsert({
        where:  { userId: p.userId },
        update: {
          draftPlayed: { increment: 1 },
          totalPoints: { increment: p.points },
          ...(actualWinner.userId === p.userId ? { draftWins: { increment: 1 } } : {}),
        },
        create: {
          userId:      p.userId,
          draftPlayed: 1,
          totalPoints: p.points,
          draftWins:   actualWinner.userId === p.userId ? 1 : 0,
        },
      });
    }
  } catch (e) {
    console.error("[db] persistGameFinished failed:", e);
  }
}

// ── Solo scoring ──────────────────────────────────────────────────────────────

const DEFAULT_RATING = 6.5;

async function scoreSoloFormation(
  formation: Partial<Record<PositionId, string>>,
  tema: string,
  liga: string
): Promise<SoloResultEntry[]> {
  const playerNames = Object.values(formation).filter(Boolean) as string[];
  if (!playerNames.length) return [];

  // Fetch ratings from DB
  const dbPlayers = await prisma.player.findMany({
    where: { name: { in: playerNames } },
    select: { name: true, rating: true, nationality: true, foot: true },
  });

  const ratingMap = new Map(dbPlayers.map((p) => [p.name, p]));

  // Tema bonus rules (mirror of tema-filters.ts but simplified)
  const temaBonus = buildTemaBonusFn(tema);

  return playerNames.map((name) => {
    const dbPlayer = ratingMap.get(name);
    const rating = dbPlayer?.rating ?? DEFAULT_RATING;
    const bonus = dbPlayer ? temaBonus(dbPlayer) : false;
    return { playerName: name, rating: Math.round(rating * 10) / 10, temaBonus: bonus };
  });
}

function buildTemaBonusFn(tema: string): (p: { nationality: string; foot: string }) => boolean {
  switch (tema) {
    case "zurdos":
      return (p) => p.foot === "left";
    case "sudamericanos":
      return (p) => SUDAMERICAN_NATIONALITIES.includes(p.nationality);
    case "espanoles":
      return (p) => p.nationality === "Spain";
    case "africanos":
      return (p) => AFRICAN_NATIONALITIES.includes(p.nationality);
    default:
      return () => false;
  }
}

const SUDAMERICAN_NATIONALITIES = [
  "Argentina", "Brazil", "Colombia", "Uruguay", "Chile", "Peru", "Ecuador",
  "Paraguay", "Bolivia", "Venezuela",
];
const AFRICAN_NATIONALITIES = [
  "Senegal", "Nigeria", "Morocco", "Egypt", "Ghana", "Ivory Coast", "Algeria",
  "Cameroon", "Tunisia", "Mali", "Guinea", "South Africa",
];

// ── Máquina de votación ───────────────────────────────────────────────────────

function startVotingRound(io: Server, room: Room) {
  room.votes = {};
  room.votedUsers = new Set();

  const positionId = VOTING_ORDER[room.currentPositionIndex];
  const positionDef = POSITIONS_433.find((p) => p.id === positionId);

  const pickCounts: Record<string, number> = {};
  for (const p of room.participants) {
    const pick = p.formation[positionId];
    if (pick) pickCounts[pick] = (pickCounts[pick] ?? 0) + 1;
  }
  const players = Object.keys(pickCounts);
  const duplicateCounts: Record<string, number> = Object.fromEntries(
    Object.entries(pickCounts).filter(([, c]) => c >= 2)
  );

  io.to(room.id).emit("voting:start", {
    position: positionId,
    label: positionDef?.label ?? positionId,
    roundIndex: room.currentPositionIndex,
    total: VOTING_ORDER.length,
    players,
    duplicateCounts,
  });
}

async function resolveCurrentRound(
  io: Server<ClientEvents, ServerEvents>,
  room: Room
) {
  const positionId = VOTING_ORDER[room.currentPositionIndex];

  const result = calcPositionResult(
    positionId,
    room.participants,
    room.votes as Record<string, string>
  );
  applyPositionResult(room.participants, result);
  room.positionResults.push(result);

  io.to(room.id).emit("round:result", result);

  room.currentPositionIndex++;

  if (room.currentPositionIndex < VOTING_ORDER.length) {
    setTimeout(() => startVotingRound(io, room), 3000);
  } else {
    room.status = "FINISHED";
    const ranking = buildRanking(room.participants);
    io.to(room.id).emit("game:finished", { ranking });
    broadcastRoomState(io, room);
    scheduleRoomCleanup(room);
    // Fire-and-forget DB persistence
    persistGameFinished(room);
  }
}

// ── HTTP + Socket.io ──────────────────────────────────────────────────────────

const httpServer = createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200);
    res.end("ok");
    return;
  }
  res.writeHead(404);
  res.end();
});

const io = new Server<ClientEvents, ServerEvents>(httpServer, {
  cors: {
    origin: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// ── Socket handlers ───────────────────────────────────────────────────────────

io.on("connection", (socket) => {
  console.log(`[socket] connected: ${socket.id}`);

  // ── Crear sala ───────────────────────────────────────────────────────────
  socket.on("room:create", (data, callback) => {
    const id = generateId();
    const code = generateCode();
    const isSolo = data.solo === true;

    const room: Room = {
      id,
      code,
      status: isSolo ? "FORMING" : "WAITING",
      tema: data.tema,
      temaDesc: data.temaDesc,
      liga: data.liga,
      solo: isSolo,
      createdAt: Date.now(),
      participants: [],
      currentPositionIndex: 0,
      votes: {},
      votedUsers: new Set(),
      positionResults: [],
    };

    rooms.set(id, room);
    codeToRoomId.set(code, id);

    const participant: Participant = {
      userId: data.userId,
      username: data.username,
      socketId: socket.id,
      formation: {},
      points: 0,
      submitted: false,
    };
    room.participants.push(participant);
    socketMeta.set(socket.id, { roomId: id, userId: data.userId });
    socket.join(id);

    console.log(`[room] created ${code} by ${data.username} (solo=${isSolo})`);
    callback({ roomId: id, code });
    broadcastRoomState(io, room);

    // Persist to DB asynchronously
    persistRoomCreate(room).then(() =>
      persistParticipantJoin(id, data.userId)
    );
  });

  // ── Unirse a sala ────────────────────────────────────────────────────────
  socket.on("room:join", (data, callback) => {
    let room: Room | undefined;

    if (data.code) {
      const roomId = codeToRoomId.get(data.code.toUpperCase()) ?? codeToRoomId.get(data.code);
      room = roomId ? rooms.get(roomId) : undefined;
    } else if (data.roomId) {
      room = rooms.get(data.roomId);
    }

    if (!room) {
      callback?.({ error: "Sala no encontrada." });
      socket.emit("error", { message: "Sala no encontrada." });
      return;
    }

    if (room.status !== "WAITING") {
      // Allow rejoining own solo room or reconnecting to in-progress room
      const existing = room.participants.find((p) => p.userId === data.userId);
      if (!existing) {
        callback?.({ error: "La partida ya ha comenzado." });
        socket.emit("error", { message: "La partida ya ha comenzado." });
        return;
      }
      existing.socketId = socket.id;
      socketMeta.set(socket.id, { roomId: room.id, userId: data.userId });
      socket.join(room.id);
      callback?.({ roomId: room.id, code: room.code });
      socket.emit("room:state", toSnapshot(room));
      return;
    }

    const existing = room.participants.find((p) => p.userId === data.userId);
    if (existing) {
      existing.socketId = socket.id;
      socketMeta.set(socket.id, { roomId: room.id, userId: data.userId });
      socket.join(room.id);
      callback?.({ roomId: room.id, code: room.code });
      socket.emit("room:state", toSnapshot(room));
      return;
    }

    const participant: Participant = {
      userId: data.userId,
      username: data.username,
      socketId: socket.id,
      formation: {},
      points: 0,
      submitted: false,
    };
    room.participants.push(participant);
    socketMeta.set(socket.id, { roomId: room.id, userId: data.userId });
    socket.join(room.id);

    console.log(`[room] ${data.username} joined ${room.code}`);
    callback?.({ roomId: room.id, code: room.code });
    socket.to(room.id).emit("player:joined", { username: data.username });
    broadcastRoomState(io, room);
    persistParticipantJoin(room.id, data.userId);
  });

  // ── Iniciar partida (solo el creador, solo modo multijugador) ────────────
  socket.on("room:start", (data) => {
    const room = rooms.get(data.roomId);
    if (!room || room.status !== "WAITING" || room.solo) return;

    const creator = room.participants[0];
    if (creator.userId !== data.userId) return;
    room.status = "FORMING";
    console.log(`[room] ${room.code} started`);
    broadcastRoomState(io, room);
  });

  // ── Enviar formación ─────────────────────────────────────────────────────
  socket.on("formation:submit", async (data) => {
    const room = rooms.get(data.roomId);
    if (!room || room.status !== "FORMING") return;

    const participant = room.participants.find((p) => p.userId === data.userId);
    if (!participant || participant.submitted) return;

    participant.formation = data.formation;
    participant.submitted = true;

    console.log(`[room] ${participant.username} submitted formation in ${room.code}`);

    if (room.solo) {
      // ── Solo mode scoring ──────────────────────────────────────────────
      const entries = await scoreSoloFormation(data.formation, room.tema, room.liga);
      const ratingSum = entries.reduce((s, e) => s + e.rating, 0);
      const bonusCount = entries.filter((e) => e.temaBonus).length;
      const temaScore = bonusCount * 5;
      const total = Math.round((ratingSum + temaScore) * 10) / 10;

      participant.points = Math.round(total);
      room.status = "FINISHED";

      const result = { entries, total, temaScore };
      socket.emit("solo:result", result);
      broadcastRoomState(io, room);

      // Persist
      try {
        await prisma.draftRoom.update({
          where: { id: room.id },
          data:  { status: "FINISHED" },
        });
        await prisma.draftParticipant.update({
          where: { roomId_userId: { roomId: room.id, userId: data.userId } },
          data:  { formation: data.formation, points: participant.points, submitted: true },
        });
        await prisma.userStats.upsert({
          where:  { userId: data.userId },
          update: { draftPlayed: { increment: 1 }, totalPoints: { increment: participant.points }, draftWins: { increment: 1 } },
          create: { userId: data.userId, draftPlayed: 1, totalPoints: participant.points, draftWins: 1 },
        });
      } catch (e) {
        console.error("[db] solo persist failed:", e);
      }

      scheduleRoomCleanup(room);
      return;
    }

    // ── Multiplayer mode ───────────────────────────────────────────────────
    broadcastRoomState(io, room);

    const allSubmitted = room.participants.every((p) => p.submitted);
    if (allSubmitted) {
      room.status = "VOTING";
      io.to(room.id).emit("all:submitted");
      console.log(`[room] all submitted in ${room.code}, voting starts`);
      setTimeout(() => startVotingRound(io, room), 1500);
    }
  });

  // ── Votar ────────────────────────────────────────────────────────────────
  socket.on("vote:cast", (data) => {
    const room = rooms.get(data.roomId);
    if (!room || room.status !== "VOTING") return;
    if (room.votedUsers.has(data.userId)) return;

    room.votes[data.userId] = data.playerName;
    room.votedUsers.add(data.userId);

    const votedCount = room.votedUsers.size;
    const total = room.participants.length;

    io.to(room.id).emit("vote:update", { votedCount, total });

    if (votedCount >= total) {
      resolveCurrentRound(io as unknown as Server<ClientEvents, ServerEvents>, room);
    }
  });

  // ── Desconexión ──────────────────────────────────────────────────────────
  socket.on("disconnect", () => {
    const meta = socketMeta.get(socket.id);
    if (!meta) return;
    socketMeta.delete(socket.id);

    const room = rooms.get(meta.roomId);
    if (!room) return;

    const participant = room.participants.find((p) => p.userId === meta.userId);
    if (!participant) return;

    if (room.status === "WAITING") {
      room.participants = room.participants.filter((p) => p.userId !== meta.userId);
      socket.to(room.id).emit("player:left", { username: participant.username });

      if (room.participants.length === 0) {
        codeToRoomId.delete(room.code);
        rooms.delete(room.id);
        return;
      }
    }
    broadcastRoomState(io, room);
    console.log(`[socket] disconnected: ${participant.username} from ${room.code}`);
  });
});

// ── Arranque ──────────────────────────────────────────────────────────────────

const PORT = Number(process.env.SOCKET_PORT ?? 3001);
httpServer.listen(PORT, () => {
  console.log(`[socket.io] server running on port ${PORT}`);
});
