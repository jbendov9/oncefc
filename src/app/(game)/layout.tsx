import Header from "@/components/layout/Header";

export default function GameLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <footer className="bg-[#0f2d6b] text-white/40 text-xs text-center py-4 mt-auto">
        © 2025 OnceFC · Datos de fútbol vía API-Football
      </footer>
    </>
  );
}
