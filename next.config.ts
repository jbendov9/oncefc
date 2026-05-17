import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El servidor Socket.io (server.ts) corre en un proceso separado, no dentro de Next.js.
  // En producción debe desplegarse en Railway / Render / Fly.io y apuntarse via NEXT_PUBLIC_SOCKET_URL.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname:  "media.api-sports.io",
        pathname:  "/football/players/**",
      },
    ],
  },
};

export default nextConfig;
