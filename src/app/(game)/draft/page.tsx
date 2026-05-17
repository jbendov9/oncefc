"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Header from "@/components/layout/Header";
import { getSocket } from "@/lib/socket/client";

const LIGAS = [
  { value: "todas",      label: "Todas las ligas" },
  { value: "laliga",     label: "LaLiga" },
  { value: "premier",    label: "Premier League" },
  { value: "bundesliga", label: "Bundesliga" },
  { value: "seriea",     label: "Serie A" },
  { value: "ligue1",     label: "Ligue 1" },
];

const TEMAS = [
  { slug: "zurdos",       title: "🦶 Zurdos",         desc: "Solo jugadores con pie izquierdo dominante" },
  { slug: "sudamericanos", title: "🌎 Sudamericanos",  desc: "Solo jugadores de Sudamérica" },
  { slug: "sub23",        title: "🌱 Sub-23",          desc: "Solo jugadores menores de 23 años" },
  { slug: "espanoles",    title: "🇪🇸 Españoles",      desc: "Solo jugadores de la selección española" },
  { slug: "africanos",    title: "🌍 Africanos",       desc: "Solo jugadores de selecciones africanas" },
  { slug: "veteranos",    title: "🧓 Veteranos",       desc: "Solo jugadores mayores de 32 años" },
];

type Tab = "crear" | "unirse";

export default function DraftPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [tab, setTab] = useState<Tab>("crear");
  const [selectedTema, setSelectedTema] = useState(TEMAS[0]);
  const [liga, setLiga] = useState("todas");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
  }, [status, router]);

  useEffect(() => {
    // Pre-conectar socket
    const socket = getSocket();
    if (!socket.connected) socket.connect();
  }, []);

  if (status === "loading" || !session?.user) return null;

  const userId = (session.user as { id?: string }).id ?? session.user.email ?? "";
  const username =
    (session.user as { username?: string }).username ??
    session.user.name ??
    session.user.email ??
    "Anónimo";

  async function emitCreate(solo: boolean) {
    setError("");
    setLoading(true);
    try {
      const socket = getSocket();
      await new Promise<void>((resolve) => {
        if (socket.connected) return resolve();
        socket.once("connect", resolve);
      });

      const result = await new Promise<{ roomId: string; code: string }>(
        (resolve, reject) => {
          socket.emit(
            "room:create",
            {
              userId,
              username,
              tema: selectedTema.slug,
              temaDesc: selectedTema.desc,
              liga,
              solo,
            },
            (res: { roomId: string; code: string } | { error: string }) => {
              if ("error" in res) reject(new Error(res.error));
              else resolve(res);
            }
          );
        }
      );

      router.push(`/draft/${result.roomId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al crear la sala.");
      setLoading(false);
    }
  }

  function handleCreate() { return emitCreate(false); }
  function handleSolo()   { return emitCreate(true); }

  async function handleJoin() {
    if (code.trim().length !== 4) {
      setError("El código debe tener 4 dígitos.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const socket = getSocket();
      await new Promise<void>((resolve) => {
        if (socket.connected) return resolve();
        socket.once("connect", resolve);
      });

      const result = await new Promise<{ roomId: string; code: string }>(
        (resolve, reject) => {
          socket.emit(
            "room:join",
            { code: code.trim(), userId, username },
            (res: { roomId: string; code: string } | { error: string }) => {
              if ("error" in res) reject(new Error(res.error));
              else resolve(res);
            }
          );
        }
      );

      router.push(`/draft/${result.roomId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sala no encontrada.");
      setLoading(false);
    }
  }

  return (
    <>
      <Header />
      <main className="max-w-lg mx-auto px-4 py-6 w-full">
        <h1 className="text-2xl font-black text-[#0f2d6b] mb-1">Draft</h1>
        <p className="text-sm text-gray-400 mb-6">
          Construye tu XI bajo una temática y compite en tiempo real.
        </p>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6">
          {(["crear", "unirse"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(""); }}
              className={`
                flex-1 py-2 rounded-lg text-sm font-semibold transition-all capitalize
                ${tab === t
                  ? "bg-white text-[#0f2d6b] shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
                }
              `}
            >
              {t === "crear" ? "Crear sala" : "Unirse con código"}
            </button>
          ))}
        </div>

        {tab === "crear" && (
          <div className="flex flex-col gap-4">
            {/* Tema selector */}
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                Elige una temática
              </p>
              <div className="grid grid-cols-1 gap-2">
                {TEMAS.map((tema) => (
                  <button
                    key={tema.slug}
                    onClick={() => setSelectedTema(tema)}
                    className={`
                      flex items-start gap-3 p-4 rounded-xl border-2 text-left transition-all
                      ${selectedTema.slug === tema.slug
                        ? "border-[#0f2d6b] bg-[#0f2d6b] text-white"
                        : "border-gray-100 bg-white text-gray-700 hover:border-[#4f86f7]"
                      }
                    `}
                  >
                    <span className="text-xl leading-none">{tema.title.split(" ")[0]}</span>
                    <div>
                      <p className="font-bold text-sm leading-tight">
                        {tema.title.slice(tema.title.indexOf(" ") + 1)}
                      </p>
                      <p className={`text-xs mt-0.5 ${selectedTema.slug === tema.slug ? "text-white/60" : "text-gray-400"}`}>
                        {tema.desc}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Liga selector */}
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                Liga
              </p>
              <div className="flex flex-wrap gap-2">
                {LIGAS.map((l) => (
                  <button
                    key={l.value}
                    onClick={() => setLiga(l.value)}
                    className={`
                      px-3 py-1.5 rounded-lg text-sm font-medium transition-all border
                      ${liga === l.value
                        ? "bg-[#1a56db] text-white border-[#1a56db]"
                        : "bg-white text-gray-600 border-gray-200 hover:border-[#1a56db]"
                      }
                    `}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}

            <div className="flex flex-col gap-2">
              <button
                onClick={handleSolo}
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-[#c8f135] text-[#0f2d6b] font-black text-base hover:brightness-105 active:scale-95 transition disabled:opacity-50"
              >
                {loading ? "Creando…" : "⚡ Jugar en solitario"}
              </button>
              <button
                onClick={handleCreate}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-white border-2 border-[#0f2d6b] text-[#0f2d6b] font-bold text-sm hover:bg-[#f5f7fa] active:scale-95 transition disabled:opacity-50"
              >
                {loading ? "Creando…" : "Crear sala multijugador"}
              </button>
            </div>
          </div>
        )}

        {tab === "unirse" && (
          <div className="flex flex-col gap-4">
            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
              <p className="text-xs text-gray-400 uppercase tracking-wider mb-3">
                Código de sala (4 dígitos)
              </p>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                placeholder="1234"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="w-full text-4xl font-black text-center tracking-widest text-[#0f2d6b] font-mono border-b-2 border-gray-200 focus:border-[#1a56db] outline-none pb-2 bg-transparent"
              />
            </div>

            {error && (
              <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}

            <button
              onClick={handleJoin}
              disabled={loading || code.length !== 4}
              className="w-full py-3.5 rounded-xl bg-[#c8f135] text-[#0f2d6b] font-black text-base hover:brightness-105 active:scale-95 transition disabled:opacity-50"
            >
              {loading ? "Uniéndose…" : "Unirse a la sala"}
            </button>
          </div>
        )}
      </main>
    </>
  );
}
