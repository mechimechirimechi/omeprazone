/**
 * Logika rute mode admin (khusus server). Berkas `app/api/admin/*` hanya meneruskan ke sini.
 *
 * Setiap permintaan admin melewati SEMUA pemeriksaan ini di server (UI admin hanya tampilan):
 * 1. asal permintaan sama (CSRF) — juga untuk GET;
 * 2. sesi login sah dari cookie HttpOnly (bukan data yang dikirim klien);
 * 3. peran admin dibaca dari tabel `admin_users` di database pada permintaan itu juga;
 * 4. cookie mode admin bertanda tangan HMAC (dari konfirmasi password ≤ 30 menit lalu) milik akun yang sama;
 * 5. batas laju per akun.
 * Bukan admin / belum masuk → 404 yang sama persis (tidak membocorkan keberadaan mode admin).
 */
import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { validasiPassword, validasiUsername } from "@/lib/auth/aturan";
import {
  asalSama,
  bacaJsonAman,
  galat,
  hashKunci,
  ipKlien,
  jawabJson,
} from "@/lib/auth/http";
import {
  BATAS_ADMIN,
  NAMA_COOKIE_ADMIN,
  UMUR_MODE_ADMIN_DETIK,
} from "@/lib/auth/konfigurasi";
import { ambilLayananAkun } from "@/lib/auth/layanan";
import type { LayananAkun } from "@/lib/auth/penyedia";
import { ambilSesi, pasangCookieSesi, type SesiAktif } from "@/lib/auth/sesi";
import { DIFFICULTY_IDS, ROLE_IDS, SHIFT_LENGTH_IDS } from "@/lib/game/balance";
import { ambilTeks, formatTeks } from "@/lib/teks";
import {
  periksaTokenAdmin,
  rahasiaModeAdmin,
  terbitkanTokenAdmin,
} from "./token-admin";
import { susunCsv } from "./csv";

const T = () => ambilTeks();
const tidakDitemukan = () => galat(T().admin.tidakDitemukan, 404);
const OPSI_COOKIE = {
  httpOnly: true,
  secure: true,
  sameSite: "strict" as const,
  path: "/",
};

function terlaluBanyak(detik: number) {
  return galat(
    formatTeks(T().akun.galat.terlaluBanyak, {
      menit: Math.max(1, Math.ceil(detik / 60)),
    }),
    429,
    {
      "Retry-After": String(Math.max(1, Math.ceil(detik))),
    },
  );
}

type Tangani = (req: NextRequest, l: LayananAkun) => Promise<Response>;

interface KonteksAdmin {
  sesi: SesiAktif;
  modeAktif: boolean;
}

/** Pemeriksaan 1–3. Mengembalikan Response bila ditolak. */
async function penjagaAdmin(
  req: NextRequest,
  l: LayananAkun,
): Promise<KonteksAdmin | Response> {
  if (!asalSama(req)) return tidakDitemukan();
  const sesi = await ambilSesi(req, l);
  if (!sesi) return tidakDitemukan();
  if (!(await l.admin.adalahAdmin(sesi.userId))) return tidakDitemukan();
  const rahasia = rahasiaModeAdmin();
  const modeAktif = Boolean(
    rahasia &&
    periksaTokenAdmin(
      req.cookies.get(NAMA_COOKIE_ADMIN)?.value,
      sesi.userId,
      rahasia,
    ),
  );
  return { sesi, modeAktif };
}

/** Pemeriksaan 1–5 untuk data & aksi admin. */
async function penjagaModeAdmin(
  req: NextRequest,
  l: LayananAkun,
): Promise<KonteksAdmin | Response> {
  const k = await penjagaAdmin(req, l);
  if (k instanceof Response) return k;
  if (!k.modeAktif)
    return jawab(
      k,
      { error: T().admin.galat.kedaluwarsa, perluPassword: true },
      401,
    );
  const tunggu = await l.batas.periksa(
    `admin:aksi:${hashKunci(k.sesi.userId)}`,
    BATAS_ADMIN.aksiPerAkun.jendelaDetik,
    BATAS_ADMIN.aksiPerAkun.maks,
    true,
  );
  if (tunggu > 0) return terlaluBanyak(tunggu);
  return k;
}

function jawab(k: KonteksAdmin, body: unknown, status = 200): Response {
  const res = jawabJson(body, status, { "X-Robots-Tag": "noindex" });
  if (k.sesi.sesiBaru) pasangCookieSesi(res, k.sesi.sesiBaru);
  return res;
}

/** Bungkus: layanan tersedia? galat tak terduga → 503 tanpa detail. */
export function denganLayananAdmin(fn: Tangani, layanan?: LayananAkun | null) {
  return async (req: NextRequest): Promise<Response> => {
    const l = layanan === undefined ? ambilLayananAkun() : layanan;
    if (!l) return tidakDitemukan();
    try {
      return await fn(req, l);
    } catch {
      return galat(T().akun.galat.layananSibuk, 503);
    }
  };
}

// ---------- Status & konfirmasi password ----------

export const tanganiStatusAdmin: Tangani = async (req, l) => {
  const k = await penjagaAdmin(req, l);
  if (k instanceof Response) return k;
  const username = await l.auth.usernameDari(k.sesi.userId);
  return jawab(k, { admin: true, username, modeAktif: k.modeAktif });
};

const skemaPassword = z
  .object({ password: z.string().min(1).max(200) })
  .strict();

export const tanganiMasukAdmin: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const k = await penjagaAdmin(req, l);
  if (k instanceof Response) return k;
  const p = skemaPassword.safeParse(badan.data);
  if (!p.success) return galat(T().akun.galat.permintaan, 400);

  const kunciIp = `admin:ip:${hashKunci(ipKlien(req))}`;
  const kunciAkun = `admin:gagal:${hashKunci(k.sesi.userId)}`;
  const tIp = await l.batas.periksa(
    kunciIp,
    BATAS_ADMIN.percobaanPerIp.jendelaDetik,
    BATAS_ADMIN.percobaanPerIp.maks,
    true,
  );
  if (tIp > 0) return terlaluBanyak(tIp);
  const tAkun = await l.batas.periksa(
    kunciAkun,
    BATAS_ADMIN.gagalPerAkun.jendelaDetik,
    BATAS_ADMIN.gagalPerAkun.maks,
    false,
  );
  if (tAkun > 0) return terlaluBanyak(tAkun);

  const username = await l.auth.usernameDari(k.sesi.userId);
  const cek = username ? await l.auth.masuk(username, p.data.password) : null;
  if (!cek) {
    await l.batas.periksa(
      kunciAkun,
      BATAS_ADMIN.gagalPerAkun.jendelaDetik,
      BATAS_ADMIN.gagalPerAkun.maks,
      true,
    );
    return jawab(k, { error: T().admin.galat.password }, 401);
  }
  await l.auth.keluar(cek.akses, "lokal").catch(() => {});
  await l.batas.reset(kunciAkun);

  const rahasia = rahasiaModeAdmin();
  if (!rahasia) return galat(T().akun.galat.layananSibuk, 503);
  await l.admin.catatAudit(k.sesi.userId, "masuk_admin", null);
  const res = jawab(k, {
    admin: true,
    username,
    modeAktif: true,
  }) as ReturnType<typeof jawabJson>;
  res.cookies.set(
    NAMA_COOKIE_ADMIN,
    terbitkanTokenAdmin(k.sesi.userId, rahasia),
    { ...OPSI_COOKIE, maxAge: UMUR_MODE_ADMIN_DETIK },
  );
  return res;
};

/** Kunci mode admin (hapus cookie mode admin). Tidak perlu peran admin: hanya menghapus cookie milik peminta. */
export const tanganiKeluarAdmin: Tangani = async (req) => {
  if (!asalSama(req)) return tidakDitemukan();
  const res = jawabJson({ ok: true });
  res.cookies.set(NAMA_COOKIE_ADMIN, "", { ...OPSI_COOKIE, maxAge: 0 });
  return res;
};

// ---------- Data ----------

export const tanganiRingkasanAdmin: Tangani = async (req, l) => {
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  return jawab(k, await l.admin.ringkasan());
};

const BATAS_HALAMAN = 20;
const skemaHalaman = z.coerce.number().int().min(0).max(5000).catch(0);

export const tanganiDaftarAkunAdmin: Tangani = async (req, l) => {
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  const sp = new URL(req.url).searchParams;
  const cari = (sp.get("cari") ?? "").toLowerCase();
  if (!/^[a-z0-9_]{0,20}$/.test(cari))
    return galat(T().akun.galat.permintaan, 400);
  const halaman = skemaHalaman.parse(sp.get("halaman") ?? 0);
  const hasil = await l.admin.daftarAkun(cari, halaman, BATAS_HALAMAN);
  return jawab(k, { ...hasil, halaman, batas: BATAS_HALAMAN });
};

const skemaBlokir = z
  .object({ userId: z.uuid(), blokir: z.boolean() })
  .strict();

export const tanganiBlokirAkunAdmin: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  const p = skemaBlokir.safeParse(badan.data);
  if (!p.success) return galat(T().akun.galat.permintaan, 400);
  if (p.data.userId === k.sesi.userId)
    return jawab(k, { error: T().admin.galat.diriSendiri }, 422);
  const ok = await l.admin.aturBlokir(p.data.userId, p.data.blokir);
  if (!ok) return jawab(k, { error: T().admin.galat.gagal }, 409);
  await l.admin.catatAudit(
    k.sesi.userId,
    p.data.blokir ? "blokir_akun" : "buka_blokir_akun",
    p.data.userId,
  );
  return jawab(k, { ok: true });
};

const enumDari = <T extends string>(xs: readonly T[]) =>
  z.enum(xs as unknown as [T, ...T[]]);
const skemaFilterSkor = z
  .object({
    role: enumDari(ROLE_IDS).optional(),
    difficulty: enumDari(DIFFICULTY_IDS).optional(),
    length: enumDari(SHIFT_LENGTH_IDS).optional(),
    urut: z.enum(["terbaru", "tertinggi"]).default("terbaru"),
    halaman: z.coerce.number().int().min(0).max(5000).default(0),
  })
  .strict();

export const tanganiDaftarSkorAdmin: Tangani = async (req, l) => {
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  const mentah = Object.fromEntries(
    [...new URL(req.url).searchParams].filter(([, v]) => v !== ""),
  );
  const f = skemaFilterSkor.safeParse(mentah);
  if (!f.success) return galat(T().akun.galat.permintaan, 400);
  const hasil = await l.admin.daftarSkor({
    role: f.data.role,
    difficulty: f.data.difficulty,
    shiftLength: f.data.length,
    urut: f.data.urut,
    halaman: f.data.halaman,
    batas: BATAS_HALAMAN,
  });
  return jawab(k, { ...hasil, halaman: f.data.halaman, batas: BATAS_HALAMAN });
};

const skemaHapusSkor = z.object({ id: z.uuid() }).strict();

export const tanganiHapusSkorAdmin: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  const p = skemaHapusSkor.safeParse(badan.data);
  if (!p.success) return galat(T().akun.galat.permintaan, 400);
  if (!(await l.admin.hapusSkor(p.data.id)))
    return jawab(k, { error: T().admin.galat.gagal }, 404);
  await l.admin.catatAudit(k.sesi.userId, "hapus_skor", p.data.id);
  return jawab(k, { ok: true });
};

export const tanganiAuditAdmin: Tangani = async (req, l) => {
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  return jawab(k, { baris: await l.admin.daftarAudit(50) });
};

// ---------- Ubah akun pemain & ekspor ----------

async function batasUbahAkun(k: KonteksAdmin, l: LayananAkun): Promise<Response | null> {
  const tunggu = await l.batas.periksa(
    `admin:ubah:${hashKunci(k.sesi.userId)}`,
    BATAS_ADMIN.ubahAkunPerAkun.jendelaDetik,
    BATAS_ADMIN.ubahAkunPerAkun.maks,
    true,
  );
  return tunggu > 0 ? terlaluBanyak(tunggu) : null;
}

function jawabUbah(k: KonteksAdmin, h: "ok" | "dipakai" | "ditolak" | "gagal", ok: unknown): Response {
  if (h === "ok") return jawab(k, ok);
  if (h === "dipakai") return jawab(k, { error: T().akun.galat.usernameDipakai }, 409);
  if (h === "ditolak") return jawab(k, { error: T().admin.galat.gagalUbah }, 409);
  return galat(T().akun.galat.layananSibuk, 503);
}

const skemaGantiUsername = z
  .object({ userId: z.uuid(), username: z.string().min(1).max(40) })
  .strict();

/** Ganti username tidak pantas. Admin & diri sendiri ditolak; skor lama ikut memakai nama baru. */
export const tanganiGantiUsernameAdmin: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  const p = skemaGantiUsername.safeParse(badan.data);
  if (!p.success) return galat(T().akun.galat.permintaan, 400);
  if (p.data.userId === k.sesi.userId) return jawab(k, { error: T().admin.galat.diriSendiriUbah }, 422);
  const u = validasiUsername(p.data.username);
  if (!u.ok) return jawab(k, { error: T().admin.galat.usernameTidakSah }, 422);
  const batas = await batasUbahAkun(k, l);
  if (batas) return batas;
  const h = await l.admin.gantiUsername(p.data.userId, u.username);
  if (h === "ok") await l.admin.catatAudit(k.sesi.userId, "ganti_username", p.data.userId);
  return jawabUbah(k, h, { ok: true, username: u.username });
};

const skemaTargetAkun = z.object({ userId: z.uuid() }).strict();

/** Password sementara acak dari server (≥ 128 bit), ditampilkan sekali ke admin, tidak pernah dicatat. */
export function buatPasswordSementara(username = ""): string {
  for (;;) {
    const pw = `${randomBytes(9).toString("base64url")}-${randomBytes(9).toString("base64url")}`;
    if (validasiPassword(pw, username).ok) return pw;
  }
}

export const tanganiResetPasswordAdmin: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  const p = skemaTargetAkun.safeParse(badan.data);
  if (!p.success) return galat(T().akun.galat.permintaan, 400);
  if (p.data.userId === k.sesi.userId) return jawab(k, { error: T().admin.galat.diriSendiriUbah }, 422);
  const batas = await batasUbahAkun(k, l);
  if (batas) return batas;
  const username = (await l.auth.usernameDari(p.data.userId)) ?? "";
  const passwordSementara = buatPasswordSementara(username);
  const h = await l.admin.resetPassword(p.data.userId, passwordSementara);
  if (h === "ok") await l.admin.catatAudit(k.sesi.userId, "reset_password", p.data.userId);
  return jawabUbah(k, h, { ok: true, passwordSementara });
};

const MAKS_BARIS_EKSPOR = 5000;

/** Ekspor semua skor (maks 5000 terbaru) sebagai CSV yang aman dari CSV injection. */
export const tanganiEksporSkorAdmin: Tangani = async (req, l) => {
  const k = await penjagaModeAdmin(req, l);
  if (k instanceof Response) return k;
  const tunggu = await l.batas.periksa(
    `admin:ekspor:${hashKunci(k.sesi.userId)}`,
    BATAS_ADMIN.eksporPerAkun.jendelaDetik,
    BATAS_ADMIN.eksporPerAkun.maks,
    true,
  );
  if (tunggu > 0) return terlaluBanyak(tunggu);

  const baris: unknown[][] = [];
  const perHalaman = 1000;
  for (let h = 0; h * perHalaman < MAKS_BARIS_EKSPOR; h += 1) {
    const hasil = await l.admin.daftarSkor({ urut: "terbaru", halaman: h, batas: perHalaman });
    for (const b of hasil.baris) {
      baris.push([b.created_at, b.player_name, b.pemilik ?? "", b.role, b.difficulty, b.shift_length, b.score, b.served, b.mistakes]);
    }
    if (hasil.baris.length < perHalaman) break;
  }
  await l.admin.catatAudit(k.sesi.userId, "ekspor_csv", null, { baris: baris.length });
  const K = T().admin.csv;
  const isi = susunCsv([K.waktu, K.pemain, K.akun, K.peran, K.kesulitan, K.durasi, K.skor, K.dilayani, K.kesalahan], baris);
  const res = new Response(isi, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="skor-omeprazone.csv"',
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
  return res;
};
