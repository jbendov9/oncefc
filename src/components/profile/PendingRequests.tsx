"use client";

import { useState } from "react";

interface FriendUser {
  id: string;
  username: string;
}

export default function PendingRequests({ requests }: { requests: FriendUser[] }) {
  const [pending, setPending] = useState(requests);
  const [loading, setLoading] = useState<string | null>(null);

  async function accept(fromId: string) {
    setLoading(fromId);
    try {
      const res = await fetch("/api/friends/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromId }),
      });
      if (res.ok) setPending((p) => p.filter((r) => r.id !== fromId));
    } finally {
      setLoading(null);
    }
  }

  if (pending.length === 0) return null;

  return (
    <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5">
      <h2 className="text-sm font-bold text-amber-800 uppercase tracking-wider mb-3">
        Solicitudes de amistad ({pending.length})
      </h2>
      <ul className="flex flex-col gap-2">
        {pending.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3">
            <a
              href={`/perfil/${r.username}`}
              className="flex items-center gap-2 text-sm font-medium text-gray-800 hover:text-[#0f2d6b] transition"
            >
              <span className="w-7 h-7 rounded-full bg-[#0f2d6b] text-[#c8f135] text-xs font-black flex items-center justify-center">
                {r.username[0].toUpperCase()}
              </span>
              {r.username}
            </a>
            <button
              onClick={() => accept(r.id)}
              disabled={loading === r.id}
              className="text-xs font-bold bg-[#c8f135] text-[#0f2d6b] px-3 py-1 rounded-full hover:brightness-105 transition disabled:opacity-50"
            >
              {loading === r.id ? "…" : "Aceptar"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
