import { create } from "zustand";
import type {
  RoomSnapshot,
  PositionResult,
  RankEntry,
  VotingStartPayload,
  SoloResult,
} from "@/types/draft";

interface Toast {
  id: string;
  message: string;
}

interface DraftState {
  // Sala
  room: RoomSnapshot | null;
  setRoom: (room: RoomSnapshot) => void;
  clearRoom: () => void;

  // Votación en curso
  currentVotingRound: VotingStartPayload | null;
  setVotingRound: (round: VotingStartPayload) => void;

  // Resultado de la ronda recién terminada (se borra al empezar la siguiente)
  lastPositionResult: PositionResult | null;
  setLastPositionResult: (r: PositionResult | null) => void;

  // Voto del usuario actual
  hasVotedCurrentRound: boolean;
  setHasVotedCurrentRound: (v: boolean) => void;

  // Progreso de votos de toda la sala
  voteProgress: { voted: number; total: number };
  setVoteProgress: (voted: number, total: number) => void;

  // Resultado final (multijugador)
  ranking: RankEntry[];
  setRanking: (ranking: RankEntry[]) => void;

  // Resultado solo
  soloResult: SoloResult | null;
  setSoloResult: (r: SoloResult) => void;

  // Toasts de notificación
  toasts: Toast[];
  addToast: (message: string) => void;
  removeToast: (id: string) => void;
}

export const useDraftStore = create<DraftState>((set, get) => ({
  room: null,
  setRoom: (room) => set({ room }),
  clearRoom: () =>
    set({
      room: null,
      currentVotingRound: null,
      lastPositionResult: null,
      hasVotedCurrentRound: false,
      voteProgress: { voted: 0, total: 0 },
      ranking: [],
      soloResult: null,
    }),

  currentVotingRound: null,
  setVotingRound: (round) =>
    set({ currentVotingRound: round, hasVotedCurrentRound: false, lastPositionResult: null }),

  lastPositionResult: null,
  setLastPositionResult: (r) => set({ lastPositionResult: r }),

  hasVotedCurrentRound: false,
  setHasVotedCurrentRound: (v) => set({ hasVotedCurrentRound: v }),

  voteProgress: { voted: 0, total: 0 },
  setVoteProgress: (voted, total) => set({ voteProgress: { voted, total } }),

  ranking: [],
  setRanking: (ranking) => set({ ranking }),

  soloResult: null,
  setSoloResult: (r) => set({ soloResult: r }),

  toasts: [],
  addToast: (message) => {
    const id = Math.random().toString(36).slice(2);
    set((state) => ({ toasts: [...state.toasts, { id, message }] }));
    setTimeout(() => get().removeToast(id), 4000);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
