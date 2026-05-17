"use client";

import { useState } from "react";

type Status = "none" | "pending_sent" | "pending_received" | "friends";

interface Props {
  targetUsername: string;
  targetId: string;
  initialStatus: Status;
}

export default function FriendActions({ targetUsername, targetId, initialStatus }: Props) {
  const [status, setStatus] = useState<Status>(initialStatus);
  const [loading, setLoading] = useState(false);

  async function sendRequest() {
    setLoading(true);
    try {
      const res = await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: targetUsername }),
      });
      if (res.ok) setStatus("pending_sent");
    } finally {
      setLoading(false);
    }
  }

  async function acceptRequest() {
    setLoading(true);
    try {
      const res = await fetch("/api/friends/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromId: targetId }),
      });
      if (res.ok) setStatus("friends");
    } finally {
      setLoading(false);
    }
  }

  if (status === "friends") {
    return (
      <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-3 py-1.5 rounded-full">
        ✓ Amigos
      </span>
    );
  }

  if (status === "pending_sent") {
    return (
      <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1.5 rounded-full">
        Solicitud enviada
      </span>
    );
  }

  if (status === "pending_received") {
    return (
      <button
        onClick={acceptRequest}
        disabled={loading}
        className="text-sm font-bold bg-[#c8f135] text-[#0f2d6b] px-4 py-1.5 rounded-full hover:brightness-105 transition-all disabled:opacity-50"
      >
        Aceptar solicitud
      </button>
    );
  }

  return (
    <button
      onClick={sendRequest}
      disabled={loading}
      className="text-sm font-bold bg-[#0f2d6b] text-white px-4 py-1.5 rounded-full hover:bg-[#1a3d8f] transition-all disabled:opacity-50"
    >
      {loading ? "Enviando…" : "Agregar amigo"}
    </button>
  );
}
