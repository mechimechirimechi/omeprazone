import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminPanel } from "@/components/AdminPanel";
import { TEKS } from "@/lib/teks";

export const metadata: Metadata = {
  title: `${TEKS.admin.judul} · OmepraZone`,
  robots: { index: false, follow: false },
};

/**
 * Halaman mode admin. Halaman ini sengaja publik dan kosong: isinya dimuat dari `/api/admin/*`,
 * yang memeriksa sesi, peran admin di database, dan konfirmasi password di server pada setiap permintaan.
 */
export default async function AdminPage() {
  await connection();
  return <AdminPanel />;
}
