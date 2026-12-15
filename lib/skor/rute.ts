/**
 * Logika rute papan peringkat (khusus server). `app/api/scores/route.ts` hanya meneruskan ke sini.
 * Skor global hanya untuk akun yang masuk: nama di papan = username akun (bukan input bebas),
 * kolom `user_id` diisi server, batas laju per akun disimpan di Supabase, token shift sekali pakai.
 */
import type { NextRequest } from "next/server";
import { z } from "zod";
import { bacaJsonAman, galat, hashKunci, jawabJson } from "@/lib/auth/http";
import { BATAS_AUTH } from "@/lib/auth/konfigurasi";
import { ambilLayananAkun, rahasiaTokenShift } from "@/lib/auth/layanan";
import type { LayananAkun } from "@/lib/auth/penyedia";
import { ambilSesi, pasangCookieSesi } from "@/lib/auth/sesi";
import {
  CHARACTER_IDS,
  computeMaxPlausibleMetrics,
  DIFFICULTY_IDS,
  ROLE_IDS,
  SCORING_BALANCE,
  SHIFT_LENGTH_IDS,
  VALIDASI_SKOR_BALANCE,
} from "@/lib/game/balance";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { headerTunggu, teksTunggu } from "@/lib/auth/tunggu";
import { periksaTokenShift, terbitkanTokenShift } from "./token-shift";
import { periksaRincianShift, skemaRincianShift } from "./validasi-shift";

const MAKS_KESALAHAN_WAJAR = 400;
const BATAS_GLOBAL = { jendelaDetik: 60, maks: 30 } as const;

const enumDari = <T extends string>(xs: readonly T[]) => z.enum(xs as unknown as [T, ...T[]]);
const intNonNeg = z.number().int().min(0).max(SCORING_BALANCE.maxPossibleScoreHardCap);

export const skemaKirimSkor = z
  .object({
    character_id: enumDari(CHARACTER_IDS),
    role: enumDari(ROLE_IDS),
    difficulty: enumDari(DIFFICULTY_IDS),
    shift_length: enumDari(SHIFT_LENGTH_IDS),
    score: intNonNeg,
    served: intNonNeg,
    mistakes: intNonNeg,
    shift_token: z.string().min(1).max(512),
    /** Komponen skor & log aksi shift untuk dihitung ulang di server (D-35). */
    rincian: skemaRincianShift,
  })
  .strict();

const skemaFilter = z.object({
  role: enumDari(ROLE_IDS),
  difficulty: enumDari(DIFFICULTY_IDS),
  length: enumDari(SHIFT_LENGTH_IDS),
});

const G = () => ambilTeks().akun.galat;

export async function tanganiAmbilSkor(req: NextRequest, layananUji?: LayananAkun | null): Promise<Response> {
  const sp = new URL(req.url).searchParams;
  const f = skemaFilter.safeParse({
    role: sp.get("role") ?? "kasir",
    difficulty: sp.get("difficulty") ?? "sedang",
    length: sp.get("length") ?? "pendek",
  });
  if (!f.success) return galat(G().permintaan, 400);
  const l = layananUji === undefined ? ambilLayananAkun() : layananUji;

  if (sp.get("session") === "1") {
    const rahasia = l ? rahasiaTokenShift() : null;
    if (!rahasia) return jawabJson({ configured: false, token: null });
    return jawabJson({ configured: true, token: terbitkanTokenShift(f.data.role, f.data.difficulty, f.data.length, rahasia) });
  }

  if (!l) return jawabJson({ configured: false, scores: [] });
  const scores = await l.skor.daftar(f.data.role, f.data.difficulty, f.data.length, 20).catch(() => null);
  if (!scores) return jawabJson({ configured: false, scores: [] });
  return jawabJson({ configured: true, scores });
}

export async function tanganiKirimSkor(req: NextRequest, layananUji?: LayananAkun | null): Promise<Response> {
  const l = layananUji === undefined ? ambilLayananAkun() : layananUji;
  const badan = await bacaJsonAman(req, VALIDASI_SKOR_BALANCE.badanMaksByte);
  if (!badan.ok) return badan.respons;
  // Tanpa backend: skor hanya disimpan lokal oleh klien.
  if (!l) return jawabJson({ configured: false, savedToSupabase: false }, 200);
  try {
    const sesi = await ambilSesi(req, l);
    if (!sesi) return galat(ambilTeks().akun.skorPerluMasuk, 401);
    const username = await l.auth.usernameDari(sesi.userId);
    if (!username) return galat(G().perluMasuk, 401);

    const p = skemaKirimSkor.safeParse(badan.data);
    if (!p.success) return galat(G().permintaan, 400);
    const d = p.data;

    const batas = computeMaxPlausibleMetrics(d.role, d.difficulty, d.shift_length);
    if (d.score > batas.maxScore || d.served > batas.maxServed || d.mistakes > MAKS_KESALAHAN_WAJAR) {
      return galat("Skor atau metrik melebihi batas kewajaran shift.", 422);
    }

    const rahasia = rahasiaTokenShift();
    if (!rahasia) return galat(G().belumTersedia, 503);
    const token = periksaTokenShift(d.shift_token, d.role, d.difficulty, d.shift_length, rahasia);
    if (!token.ok) {
      const pesan = {
        format: "Token sesi shift tidak valid.",
        tanda: "Token sesi shift tidak valid.",
        cocok: "Konfigurasi sesi tidak cocok.",
        singkat: "Durasi shift terlalu singkat untuk dikirim ke papan peringkat.",
        kedaluwarsa: "Sesi shift sudah kedaluwarsa.",
      }[token.alasan];
      return galat(pesan, 403);
    }
    const rincian = periksaRincianShift(d, d.rincian, Math.max(0, (Date.now() - token.iat) / 1000));
    if (!rincian.ok) {
      const pesan = {
        log: "Log aksi shift tidak cocok dengan skor yang dikirim.",
        waktu: "Waktu bermain melebihi durasi sesi shift.",
        laju: "Jumlah pasien dilayani mustahil untuk waktu bermain itu.",
        stat: "Rincian stat akhir shift tidak wajar.",
        skor: "Skor tidak cocok dengan hitungan ulang server.",
      }[rincian.alasan];
      return galat(pesan, 422);
    }

    const tunggu = await l.batas.periksa(
      `skor:user:${hashKunci(sesi.userId)}`,
      BATAS_AUTH.skorPerAkun.jendelaDetik,
      BATAS_AUTH.skorPerAkun.maks,
      true,
    );
    if (tunggu > 0) {
      return galat(formatTeks(G().terlaluBanyak, { waktu: teksTunggu(tunggu) }), 429, headerTunggu(tunggu));
    }
    const tungguGlobal = await l.batas.periksa("skor:global", BATAS_GLOBAL.jendelaDetik, BATAS_GLOBAL.maks, true);
    if (tungguGlobal > 0) return galat(G().layananSibuk, 429, { "Retry-After": String(tungguGlobal) });

    const hasil = await l.skor.simpan({
      userId: sesi.userId,
      username,
      characterId: d.character_id,
      role: d.role,
      difficulty: d.difficulty,
      shiftLength: d.shift_length,
      score: d.score,
      served: d.served,
      mistakes: d.mistakes,
      shiftNonce: token.nonce,
    });
    if (!hasil.ok) {
      return hasil.alasan === "duplikat" ? galat("Skor untuk shift ini sudah tercatat.", 409) : galat(G().layananSibuk, 503);
    }
    const res = jawabJson({ configured: true, savedToSupabase: true, entry: hasil.entry }, 201);
    if (sesi.sesiBaru) pasangCookieSesi(res, sesi.sesiBaru);
    return res;
  } catch {
    return galat(G().layananSibuk, 503);
  }
}
