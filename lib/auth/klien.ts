/**
 * Klien akun (browser). Semua panggilan ke rute server yang sama-origin; token sesi ada di cookie HttpOnly
 * yang tidak bisa dibaca skrip halaman. Password hanya dikirim di badan POST (HTTPS), tidak pernah disimpan.
 */
import type { SimpananKampanye } from "@/lib/game/kampanye";
import type { ProgresResep } from "@/lib/game/resep-progress";
import { fetchBatas } from "@/lib/jaringan/fetch-batas";

export type HasilAkun =
  | { ok: true; username: string | null }
  | { ok: false; status: number; pesan: string | null };

async function panggil(url: string, init?: RequestInit): Promise<{ status: number; json: Record<string, unknown> }> {
  const res = await fetchBatas(url, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, json };
}

function keHasil(r: { status: number; json: Record<string, unknown> }): HasilAkun {
  if (r.status >= 200 && r.status < 300) {
    return { ok: true, username: typeof r.json.username === "string" ? r.json.username : null };
  }
  return { ok: false, status: r.status, pesan: typeof r.json.error === "string" ? r.json.error : null };
}

async function aman(fn: () => Promise<HasilAkun>): Promise<HasilAkun> {
  try {
    return await fn();
  } catch {
    return { ok: false, status: 0, pesan: null };
  }
}

export const ambilAkun = () => aman(async () => keHasil(await panggil("/api/auth/me")));

export const masukAkun = (username: string, password: string) =>
  aman(async () => keHasil(await panggil("/api/auth/login", { method: "POST", body: JSON.stringify({ username, password }) })));

export const daftarAkun = (username: string, password: string) =>
  aman(async () => keHasil(await panggil("/api/auth/register", { method: "POST", body: JSON.stringify({ username, password }) })));

export const keluarAkun = () => aman(async () => keHasil(await panggil("/api/auth/logout", { method: "POST", body: "{}" })));

export const gantiPasswordAkun = (passwordLama: string, passwordBaru: string) =>
  aman(async () =>
    keHasil(await panggil("/api/auth/password", { method: "POST", body: JSON.stringify({ passwordLama, passwordBaru }) })),
  );

export const hapusAkunSendiri = (password: string, konfirmasi: string) =>
  aman(async () =>
    keHasil(await panggil("/api/auth/hapus", { method: "POST", body: JSON.stringify({ password, konfirmasi }) })),
  );

export async function muatProgresAkun(): Promise<unknown | null> {
  try {
    const r = await panggil("/api/progress");
    return r.status === 200 ? r.json.progres ?? null : null;
  } catch {
    return null;
  }
}

export async function simpanProgresAkun(progres: ProgresResep): Promise<unknown | null> {
  try {
    const r = await panggil("/api/progress", { method: "PUT", body: JSON.stringify(progres) });
    return r.status === 200 ? r.json.progres ?? null : null;
  } catch {
    return null;
  }
}

/** Simpanan kampanye di server (mentah: dinormalisasi lagi oleh pemanggil). */
export interface DataKampanyeAkun {
  kampanye: unknown;
  autoSimpan: boolean;
  diperbarui: string | null;
  idPemain: string | null;
}

function keDataKampanye(j: Record<string, unknown>): DataKampanyeAkun {
  return {
    kampanye: j.kampanye ?? null,
    autoSimpan: j.autoSimpan === true,
    diperbarui: typeof j.diperbarui === "string" ? j.diperbarui : null,
    idPemain: typeof j.idPemain === "string" ? j.idPemain : null,
  };
}

export async function muatKampanyeAkun(): Promise<DataKampanyeAkun | null> {
  try {
    const r = await panggil("/api/kampanye");
    return r.status === 200 ? keDataKampanye(r.json) : null;
  } catch {
    return null;
  }
}

export async function simpanKampanyeAkun(kampanye: SimpananKampanye | null, autoSimpan: boolean): Promise<DataKampanyeAkun | null> {
  try {
    const r = await panggil("/api/kampanye", { method: "PUT", body: JSON.stringify({ kampanye, autoSimpan }) });
    return r.status === 200 ? keDataKampanye(r.json) : null;
  } catch {
    return null;
  }
}
