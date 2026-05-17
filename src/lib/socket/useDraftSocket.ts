"use client";

import { useEffect, useRef } from "react";
import { getSocket } from "./client";
import { useDraftStore } from "@/stores/draftStore";
import type { PositionId } from "@/types/draft";

export function useDraftSocket(userId: string, username: string) {
  const store = useDraftStore();
  const registeredRef = useRef(false);

  useEffect(() => {
    const socket = getSocket();

    if (!socket.connected) socket.connect();

    if (!registeredRef.current) {
      registeredRef.current = true;

      socket.on("room:state", (snapshot) => {
        store.setRoom(snapshot);
      });

      socket.on("player:joined", ({ username: name }) => {
        store.addToast(`${name} se unió a la sala`);
      });

      socket.on("player:left", ({ username: name }) => {
        store.addToast(`${name} abandonó la sala`);
      });

      socket.on("all:submitted", () => {
        store.addToast("¡Todos han enviado su XI! Empieza la votación");
      });

      socket.on("voting:start", (data) => {
        store.setVotingRound(data); // también borra lastPositionResult y hasVoted
      });

      socket.on("vote:update", ({ votedCount, total }) => {
        store.setVoteProgress(votedCount, total);
      });

      socket.on("round:result", (result) => {
        store.setLastPositionResult(result);
        // También actualizar los positionResults del room snapshot
        const room = useDraftStore.getState().room;
        if (room) {
          useDraftStore.getState().setRoom({
            ...room,
            positionResults: [...room.positionResults, result],
          });
        }
      });

      socket.on("game:finished", ({ ranking }) => {
        store.setRanking(ranking);
      });

      socket.on("solo:result", (result) => {
        store.setSoloResult(result);
      });

      socket.on("error", ({ message }) => {
        store.addToast(`Error: ${message}`);
      });
    }

    return () => {
      // No desconectar aquí — el socket es singleton. Se desconecta al salir de la sala.
    };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  // ── Acciones ────────────────────────────────────────────────────────────────

  function createRoom(tema: string, temaDesc: string, liga: string) {
    return new Promise<{ roomId: string; code: string }>((resolve, reject) => {
      getSocket().emit("room:create", { userId, username, tema, temaDesc, liga }, (res) => {
        if ("error" in res) reject(new Error(res.error));
        else resolve(res);
      });
    });
  }

  function joinRoom(code: string) {
    return new Promise<{ roomId: string; code: string }>((resolve, reject) => {
      getSocket().emit("room:join", { code, userId, username }, (res) => {
        if ("error" in res) reject(new Error(res.error));
        else resolve(res);
      });
    });
  }

  function startGame(roomId: string) {
    getSocket().emit("room:start", { roomId, userId });
  }

  function submitFormation(roomId: string, formation: Partial<Record<PositionId, string>>) {
    getSocket().emit("formation:submit", { roomId, userId, formation });
  }

  function castVote(roomId: string, playerName: string) {
    if (store.hasVotedCurrentRound) return;
    store.setHasVotedCurrentRound(true);
    getSocket().emit("vote:cast", { roomId, userId, playerName });
  }

  return { createRoom, joinRoom, startGame, submitFormation, castVote };
}
