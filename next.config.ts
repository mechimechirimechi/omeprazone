import type { NextConfig } from "next";
import { CSP_API, HEADER_KEAMANAN } from "./lib/keamanan/csp";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: [...HEADER_KEAMANAN] },
      {
        // Sprite & UI jarang berubah: simpan sehari di cache browser, lalu pakai versi lama
        // sambil memeriksa versi baru di latar (tanpa 130 permintaan validasi tiap kunjungan).
        source: "/assets/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP_API },
          { key: "Cache-Control", value: "no-store, max-age=0" },
        ],
      },
    ];
  },
};

export default nextConfig;
