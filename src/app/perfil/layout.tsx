import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Perfil",
  description: "Historial de partidas, estadísticas y amigos en OnceFC.",
};

export default function PerfilLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
