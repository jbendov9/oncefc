"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { useEffect, useState } from "react";

function usePendingFriends() {
  const { data: session } = useSession();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!session?.user) return;
    let cancelled = false;

    async function fetchPending() {
      try {
        const res = await fetch("/api/friends/pending");
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setCount(data.count ?? 0);
      } catch {}
    }

    fetchPending();
    const id = setInterval(fetchPending, 30_000);
    return () => { cancelled = true; clearInterval(id); };
  }, [session?.user]);

  return count;
}

export default function Header() {
  const { data: session } = useSession();
  const pendingCount = usePendingFriends();

  const username =
    (session?.user as { username?: string })?.username ??
    session?.user?.name ??
    session?.user?.email ??
    "";

  const initial = username?.[0]?.toUpperCase() ?? "?";

  return (
    <header className="bg-[#0f2d6b] text-white shadow-lg">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="text-[#c8f135] font-black text-xl tracking-tight">
            ONCE<span className="text-white">FC</span>
          </span>
        </Link>

        {/* Nav central */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link href="/" className="hover:text-[#c8f135] transition-colors">
            Juegos
          </Link>
        </nav>

        {/* Derecha */}
        <div className="flex items-center gap-3">
          {session ? (
            <>
              {/* Avatar + username + badge */}
              <Link
                href={`/perfil/${username}`}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              >
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-[#c8f135] text-[#0f2d6b] font-black text-sm flex items-center justify-center">
                    {initial}
                  </div>
                  {pendingCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {pendingCount > 9 ? "9+" : pendingCount}
                    </span>
                  )}
                </div>
                <span className="text-sm font-medium hidden sm:block">{username}</span>
              </Link>

              {/* Salir */}
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="text-sm bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-colors"
              >
                Salir
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-sm hover:text-[#c8f135] transition-colors">
                Entrar
              </Link>
              <Link
                href="/register"
                className="text-sm bg-[#c8f135] text-[#0f2d6b] font-bold px-3 py-1.5 rounded-lg hover:brightness-105 transition-all"
              >
                Registrarse
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
