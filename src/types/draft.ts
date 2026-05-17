// ── Posiciones 4-3-3 ──────────────────────────────────────────────────────────

export const POSITIONS_433 = [
  { id: "POR",   label: "Portero",       x: 50, y: 88 },
  { id: "LD",    label: "Lat. Der.",      x: 82, y: 68 },
  { id: "DFC_D", label: "Central",        x: 62, y: 68 },
  { id: "DFC_I", label: "Central",        x: 38, y: 68 },
  { id: "LI",    label: "Lat. Izq.",      x: 18, y: 68 },
  { id: "MC_D",  label: "Centrocam.",     x: 68, y: 46 },
  { id: "MC",    label: "Centrocam.",     x: 50, y: 46 },
  { id: "MC_I",  label: "Centrocam.",     x: 32, y: 46 },
  { id: "ED",    label: "Extremo Der.",   x: 78, y: 24 },
  { id: "DC",    label: "Delantero",      x: 50, y: 20 },
  { id: "EI",    label: "Extremo Izq.",   x: 22, y: 24 },
] as const;

export type PositionId = (typeof POSITIONS_433)[number]["id"];

export const VOTING_ORDER: PositionId[] = [
  "POR", "LI", "DFC_I", "DFC_D", "LD",
  "MC_I", "MC", "MC_D",
  "EI", "DC", "ED",
];

// ── Room state ────────────────────────────────────────────────────────────────

export type RoomStatus = "WAITING" | "FORMING" | "VOTING" | "FINISHED";

export interface Participant {
  userId: string;
  username: string;
  socketId: string;
  formation: Partial<Record<PositionId, string>>;
  points: number;
  submitted: boolean;
}

export interface PositionResult {
  position: PositionId;
  winner: string | null;
  winnerUserIds: string[];
  duplicates: string[];
  uniqueBonus: string[];
  votes: Record<string, number>;        // playerName → nº votos
  pointsAwarded: Record<string, number>; // userId → delta de puntos esta ronda
}

export interface Room {
  id: string;
  code: string;
  status: RoomStatus;
  tema: string;
  temaDesc: string;
  liga: string;
  solo: boolean;
  createdAt: number;
  participants: Participant[];
  currentPositionIndex: number;
  votes: Partial<Record<string, string>>;
  votedUsers: Set<string>;
  positionResults: PositionResult[];
}

// ── Socket events ─────────────────────────────────────────────────────────────

export type AckOk  = { roomId: string; code: string };
export type AckErr = { error: string };
export type RoomAck = AckOk | AckErr;

// ── Solo mode ─────────────────────────────────────────────────────────────────

export interface SoloResultEntry {
  playerName: string;
  rating: number;
  temaBonus: boolean;
}

export interface SoloResult {
  entries: SoloResultEntry[];
  total: number;
  temaScore: number;
}

// Cliente → Servidor
export interface ClientEvents {
  "room:create":      (data: { userId: string; username: string; tema: string; temaDesc: string; liga: string; solo?: boolean }, cb: (res: RoomAck) => void) => void;
  "room:join":        (data: { code?: string; roomId?: string; userId: string; username: string }, cb: (res: RoomAck) => void) => void;
  "room:start":       (data: { roomId: string; userId: string }) => void;
  "room:leave":       (data: { roomId: string; userId: string }) => void;
  "formation:submit": (data: { roomId: string; userId: string; formation: Partial<Record<PositionId, string>> }) => void;
  "vote:cast":        (data: { roomId: string; userId: string; playerName: string }) => void;
}

// payload del evento voting:start
export interface VotingStartPayload {
  position: PositionId;
  label: string;
  roundIndex: number;
  total: number;
  players: string[];                     // jugadores propuestos (sin revelar quién)
  duplicateCounts: Record<string, number>; // playerName → nº personas que lo eligieron (si ≥2)
}

// Servidor → Cliente
export interface ServerEvents {
  "room:state":    (room: RoomSnapshot) => void;
  "player:joined": (data: { username: string }) => void;
  "player:left":   (data: { username: string }) => void;
  "all:submitted": () => void;
  "voting:start":  (data: VotingStartPayload) => void;
  "vote:update":   (data: { votedCount: number; total: number }) => void;
  "round:result":  (result: PositionResult) => void;
  "game:finished": (data: { ranking: RankEntry[] }) => void;
  "solo:result":   (data: SoloResult) => void;
  "error":         (data: { message: string }) => void;
}

// ── Snapshots ─────────────────────────────────────────────────────────────────

export interface ParticipantSnapshot {
  userId: string;
  username: string;
  submitted: boolean;
  points: number;
}

export interface RoomSnapshot {
  id: string;
  code: string;
  status: RoomStatus;
  tema: string;
  temaDesc: string;
  liga: string;
  solo: boolean;
  participants: ParticipantSnapshot[];
  currentPositionIndex: number;
  positionResults: PositionResult[];
}

export interface RankEntry {
  userId: string;
  username: string;
  points: number;
  rank: number;
}
