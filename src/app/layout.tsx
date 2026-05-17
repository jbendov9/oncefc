import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import SessionProvider from "@/components/layout/SessionProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default:  "OnceFC — Juegos de fútbol",
    template: "%s · OnceFC",
  },
  description:
    "Construye tu XI ideal, compite con amigos y escala el ranking diario. Draft multijugador y solitario con datos reales de LaLiga, Premier League, Bundesliga, Serie A y Ligue 1.",
  metadataBase: new URL("https://oncefc.vercel.app"),
  openGraph: {
    siteName:    "OnceFC",
    title:       "OnceFC — Juegos de fútbol",
    description: "Draft multijugador y solitario con datos reales de las 5 grandes ligas.",
    locale:      "es_ES",
    type:        "website",
  },
  twitter: {
    card:        "summary_large_image",
    title:       "OnceFC — Juegos de fútbol",
    description: "Construye tu XI ideal y compite en tiempo real.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es" className={`${geistSans.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
