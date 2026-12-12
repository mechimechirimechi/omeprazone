import type { NextConfig } from "next";
import { CSP_API, HEADER_KEAMANAN } from "./lib/keamanan/csp";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: [...HEADER_KEAMANAN] },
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
