import { z } from "zod";

/** Skema badan permintaan (strict: kunci asing ditolak). Panjang dibatasi longgar; aturan rinci di `aturan.ts`. */
export const skemaKredensial = z
  .object({
    username: z.string().min(1).max(40),
    password: z.string().min(1).max(200),
  })
  .strict();

export const skemaGantiPassword = z
  .object({
    passwordLama: z.string().min(1).max(200),
    passwordBaru: z.string().min(1).max(200),
  })
  .strict();

/** Hapus akun: password saat ini + kata konfirmasi persis "HAPUS". */
export const skemaHapusAkun = z
  .object({
    password: z.string().min(1).max(200),
    konfirmasi: z.literal("HAPUS"),
  })
  .strict();

export const skemaProgres = z
  .object({
    versi: z.literal(1),
    pencapaian: z.array(z.string().max(40)).max(32),
    jawabanBenarTotal: z.number().int().min(0).max(1_000_000),
    racikanTotal: z.number().int().min(0).max(1_000_000),
    tigaBintangTotal: z.number().int().min(0).max(1_000_000),
  })
  .strict();

/** Simpanan kampanye 7 hari (D-51). Isi dinormalisasi lagi di server (`normalisasiKampanye`). */
export const skemaKampanye = z
  .object({
    kampanye: z
      .object({
        versi: z.literal(1),
        tingkatDasar: z.enum(["mudah", "sedang", "sulit"]),
        riwayat: z
          .array(
            z
              .object({
                hari: z.number().int().min(1).max(7).optional(),
                role: z.string().max(20),
                skor: z.number().int().min(0).max(1_000_000),
                bintang: z.number().int().min(0).max(3),
              })
              .strict(),
          )
          .max(7),
      })
      .strict()
      .nullable(),
    autoSimpan: z.boolean(),
  })
  .strict();
