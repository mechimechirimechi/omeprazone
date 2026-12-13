/**
 * Validasi skor di server dari rincian & log aksi shift (D-35). Klien mengirim komponen skor
 * (jawaban konseling, stat akhir, alasan akhir dini) dan waktu tiap layanan/kesalahan dalam detik
 * bermain. Server menghitung ulang skor dengan rumus yang sama dan menolak bila tidak cocok, bila
 * log tidak konsisten, atau bila laju layanan mustahil dibanding umur token shift (jam server).
 * Ini tidak membuat kecurangan mustahil (klien tetap bisa memalsukan log yang konsisten), tetapi
 * mengikat skor ke waktu bermain nyata dan menutup pengiriman angka bebas.
 */
import { z } from "zod";
import {
  type DifficultyId,
  SCORING_BALANCE,
  type ShiftLengthId,
  VALIDASI_SKOR_BALANCE as V,
} from "@/lib/game/balance";
import { calculateShiftScoreBreakdown } from "@/lib/game/scoring";

const meter = z.number().int().min(0).max(100);
const waktu = z.number().min(0).max(24 * 60 * 60);

export const skemaRincianShift = z
  .object({
    benar: z.number().int().min(0).max(100_000),
    pertanyaan: z.number().int().min(0).max(100_000),
    stat: z
      .object({
        tenaga: meter,
        stamina: meter,
        moral: meter,
        kacau: meter,
        uang: z.number().int().min(0).max(SCORING_BALANCE.maxPossibleScoreHardCap),
      })
      .strict(),
    akhir_dini: z.enum(["tenaga_habis", "moral_habis", "kacau_penuh"]).nullable(),
    detik_main: waktu,
    waktu_layani: z.array(waktu).max(V.logMaks),
    waktu_salah: z.array(waktu).max(V.logMaks),
  })
  .strict();

export type RincianShift = z.infer<typeof skemaRincianShift>;

export type AlasanTolakRincian = "log" | "waktu" | "laju" | "stat" | "skor";

function naik(xs: readonly number[], maks: number): boolean {
  let prev = 0;
  for (const x of xs) {
    if (x < prev || x > maks) return false;
    prev = x;
  }
  return true;
}

export function periksaRincianShift(
  kiriman: {
    score: number;
    served: number;
    mistakes: number;
    difficulty: DifficultyId;
    shift_length: ShiftLengthId;
  },
  r: RincianShift,
  umurTokenDetik: number,
): { ok: true } | { ok: false; alasan: AlasanTolakRincian } {
  // 1. Log harus cocok dengan jumlah yang dikirim dan berurutan di dalam waktu bermain
  if (r.waktu_layani.length !== kiriman.served || r.waktu_salah.length !== kiriman.mistakes) {
    return { ok: false, alasan: "log" };
  }
  if (!naik(r.waktu_layani, r.detik_main) || !naik(r.waktu_salah, r.detik_main)) {
    return { ok: false, alasan: "log" };
  }
  // 2. Waktu bermain tidak boleh lebih lama dari umur token (jam server)
  if (r.detik_main > umurTokenDetik + V.kelonggaranJamDetik) return { ok: false, alasan: "waktu" };
  // 3. Laju layanan masuk akal untuk waktu bermain itu
  const maksLayanan =
    Math.ceil((r.detik_main / 60) * SCORING_BALANCE.minTasksPerRealMinuteBound) + V.kelonggaranLayanan;
  if (kiriman.served > maksLayanan) return { ok: false, alasan: "laju" };
  // 4. Stat & jawaban dalam batas yang bisa dicapai
  if (r.benar > r.pertanyaan) return { ok: false, alasan: "stat" };
  if (r.pertanyaan > V.pertanyaanPerAksi * (kiriman.served + kiriman.mistakes) + V.pertanyaanDasar) {
    return { ok: false, alasan: "stat" };
  }
  const maksUang =
    V.uangMaksPerLayanan * kiriman.served +
    V.uangMaksPerPertanyaan * r.pertanyaan +
    V.uangMaksPerMenit * Math.ceil(r.detik_main / 60) +
    V.uangDasar;
  if (r.stat.uang > maksUang) return { ok: false, alasan: "stat" };
  const s = r.stat;
  if (
    (r.akhir_dini === "tenaga_habis" && s.tenaga !== 0) ||
    (r.akhir_dini === "moral_habis" && s.moral !== 0) ||
    (r.akhir_dini === "kacau_penuh" && s.kacau !== 100)
  ) {
    return { ok: false, alasan: "stat" };
  }
  // 5. Skor dihitung ulang dengan rumus yang sama persis
  const hitung = calculateShiftScoreBreakdown({
    served: kiriman.served,
    correctAnswers: r.benar,
    totalQuestions: r.pertanyaan,
    mistakes: kiriman.mistakes,
    finalStats: s,
    difficulty: kiriman.difficulty,
    shiftLength: kiriman.shift_length,
    earlyGameOverReason: r.akhir_dini,
  });
  if (hitung.finalScore !== kiriman.score) return { ok: false, alasan: "skor" };
  return { ok: true };
}
