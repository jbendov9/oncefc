import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Draft",
  description:
    "Construye tu XI bajo una temática y compite en tiempo real con amigos, o escala el ranking diario en modo solitario.",
  openGraph: {
    title:       "Draft · OnceFC",
    description: "XI ideal · multijugador y solitario · datos reales",
  },
};

export default function DraftLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
