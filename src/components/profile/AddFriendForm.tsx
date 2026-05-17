"use client";

import { useState } from "react";

export default function AddFriendForm() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!search.trim()) return;
    setStatus("loading");
    setMsg("");

    try {
      const res = await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: search.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus("ok");
        setMsg("Solicitud enviada correctamente.");
        setSearch("");
      } else {
        setStatus("error");
        setMsg(data.error ?? "Error al enviar solicitud.");
      }
    } catch {
      setStatus("error");
      setMsg("Error de red.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 pt-4 border-t border-gray-100 flex gap-2">
      <input
        type="text"
        placeholder="Buscar por username…"
        value={search}
        onChange={(e) => { setSearch(e.target.value); setStatus("idle"); setMsg(""); }}
        className="flex-1 text-sm px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#4f86f7]"
      />
      <button
        type="submit"
        disabled={status === "loading" || !search.trim()}
        className="text-sm font-bold bg-[#0f2d6b] text-white px-4 py-2 rounded-lg hover:bg-[#1a3d8f] transition disabled:opacity-50"
      >
        {status === "loading" ? "…" : "Agregar"}
      </button>
      {msg && (
        <p className={`text-xs mt-1 absolute ${status === "ok" ? "text-emerald-600" : "text-red-500"}`}>
          {msg}
        </p>
      )}
    </form>
  );
}
