/**
 * Potret bicara di luar 13 karakter bernama, plus potret ekspresi (wajah kesal/lelah) milik pemilik.
 * Edmin (rekan kerja Ezra) muncul di dialog lewat potretnya saja; sprite jalannya diatur di
 * kerja berpasangan, jadi Edmin tidak ditempatkan di ruangan dari sini (tidak ada karakter kembar).
 */
export type PotretTamuId = "edmin";

export const NAMA_POTRET_TAMU: Readonly<Record<PotretTamuId, string>> = { edmin: "Edmin" };

export type EkspresiPotret = "biasa" | "kesal";

/** Potret yang punya varian `<id>-talk-emotion.webp` (8 frame @ 176×176). */
export const POTRET_BEREKSPRESI: ReadonlySet<string> = new Set(["edmin", "vas-susi"]);

/** Event yang suaranya dibawakan potret tamu (logika NPC tetap memakai pembicara di PEMBICARA_EVENT). */
export const POTRET_EVENT: Readonly<Record<string, { id: PotretTamuId; ekspresi: EkspresiPotret }>> = {
  kurir_kiriman_menumpuk: { id: "edmin", ekspresi: "kesal" },
};

/** Berkas potret bicara; Kahoca tidak pernah memakai ekspresi kesal. */
export function srcPotret(id: string, ekspresi: EkspresiPotret = "biasa"): string {
  const pakaiEkspresi = ekspresi === "kesal" && id !== "kahoca" && POTRET_BEREKSPRESI.has(id);
  return `/assets/portraits/${id}-talk${pakaiEkspresi ? "-emotion" : ""}.webp`;
}
