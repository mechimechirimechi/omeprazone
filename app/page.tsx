import { connection } from "next/server";
import { GameClientApp } from "@/components/GameClientApp";

export default async function HomePage() {
  // Render dinamis agar Next.js bisa memasang nonce CSP per permintaan (lihat proxy.ts).
  await connection();
  return <GameClientApp />;
}
