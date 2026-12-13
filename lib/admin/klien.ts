/**
 * Klien mode admin (browser). Hanya pembungkus fetch ke `/api/admin/*`.
 * Tidak ada keputusan izin di sini: server memeriksa sesi, peran admin di database,
 * dan cookie konfirmasi password pada setiap permintaan. Mengubah kode ini di DevTools tidak membuka apa pun.
 */
import type {
  BarisAkunAdmin,
  BarisAudit,
  BarisSkorAdmin,
  RingkasanAdmin,
} from "@/lib/auth/penyedia";

export type HasilAdmin<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; pesan: string | null; perluPassword: boolean };

async function panggil<T>(url: string, body?: unknown): Promise<HasilAdmin<T>> {
  try {
    const res = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers:
        body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    if (res.ok) return { ok: true, data: json as T };
    return {
      ok: false,
      status: res.status,
      pesan: typeof json.error === "string" ? json.error : null,
      perluPassword: json.perluPassword === true,
    };
  } catch {
    return { ok: false, status: 0, pesan: null, perluPassword: false };
  }
}

export interface StatusAdmin {
  admin: true;
  username: string | null;
  modeAktif: boolean;
}

export interface Halaman<T> {
  baris: T[];
  total: number;
  halaman: number;
  batas: number;
}

export interface FilterSkorKlien {
  role: string;
  difficulty: string;
  length: string;
  urut: "terbaru" | "tertinggi";
  halaman: number;
}

export const statusAdmin = () => panggil<StatusAdmin>("/api/admin/status");
export const bukaModeAdmin = (password: string) =>
  panggil<StatusAdmin>("/api/admin/masuk", { password });
export const kunciModeAdmin = () =>
  panggil<{ ok: true }>("/api/admin/keluar", {});
export const ringkasanAdmin = () =>
  panggil<RingkasanAdmin>("/api/admin/ringkasan");
export const daftarAkunAdmin = (cari: string, halaman: number) =>
  panggil<Halaman<BarisAkunAdmin>>(
    `/api/admin/akun?${new URLSearchParams({ cari, halaman: String(halaman) })}`,
  );
export const blokirAkunAdmin = (userId: string, blokir: boolean) =>
  panggil<{ ok: true }>("/api/admin/akun", { userId, blokir });
export const daftarSkorAdmin = (f: FilterSkorKlien) =>
  panggil<Halaman<BarisSkorAdmin>>(
    `/api/admin/skor?${new URLSearchParams({ role: f.role, difficulty: f.difficulty, length: f.length, urut: f.urut, halaman: String(f.halaman) })}`,
  );
export const hapusSkorAdmin = (id: string) =>
  panggil<{ ok: true }>("/api/admin/skor", { id });
export const gantiUsernameAdmin = (userId: string, username: string) =>
  panggil<{ ok: true; username: string }>("/api/admin/akun/username", { userId, username });
export const resetPasswordAdmin = (userId: string) =>
  panggil<{ ok: true; passwordSementara: string }>("/api/admin/akun/reset", { userId });

/** Unduh CSV skor: fetch (asal sama + cookie), lalu simpan lewat tautan blob sementara. */
export async function unduhCsvSkorAdmin(): Promise<HasilAdmin<{ ok: true }>> {
  try {
    const res = await fetch("/api/admin/ekspor", { credentials: "same-origin", cache: "no-store" });
    if (!res.ok) {
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      return {
        ok: false,
        status: res.status,
        pesan: typeof json.error === "string" ? json.error : null,
        perluPassword: json.perluPassword === true,
      };
    }
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = "skor-omeprazone.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, data: { ok: true } };
  } catch {
    return { ok: false, status: 0, pesan: null, perluPassword: false };
  }
}
export const auditAdmin = () =>
  panggil<{ baris: BarisAudit[] }>("/api/admin/audit");
