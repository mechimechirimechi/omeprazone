/**
 * Kerja berpasangan (murni, tanpa DOM): staf bernama punya rekan kerja yang membagi tugas
 * di dua ruangan. Contoh: Ezra tetap di Unit VAS, rekan kurirnya mengantar kiriman ke Gudang.
 * Selama sprite rekan belum ada di folder aset, Ezra sendiri yang mengantar.
 */
import type { RekanKerjaId, RoleId, StaffCharacterId, TokohStaf } from "./balance";
import type { StaffOrVehiclePlacement, TitikKerjaStaf } from "./roles/types";

export interface PasanganKerja {
  utama: StaffCharacterId;
  rekan: RekanKerjaId;
  /** Ruangan asal keduanya. */
  unit: RoleId;
  /** Tempat rekan berdiri saat mulai shift (koordinat lokal ruangan `unit`). */
  mejaRekan: Pick<StaffOrVehiclePlacement, "col" | "row" | "facingRow">;
}

export const PASANGAN_KERJA: readonly PasanganKerja[] = [
  { utama: "ezra", rekan: "kurir", unit: "vas", mejaRekan: { col: 8, row: 8, facingRow: 0 } },
];

/** Id aset sprite rekan (pola sama dengan staf bernama: `npc-<kode>-idle/down/up/left/right`). */
export function idAsetRekan(rekan: RekanKerjaId): `npc-${RekanKerjaId}` {
  return `npc-${rekan}`;
}

const ARAH_SPRITE = ["idle", "down", "up", "left", "right"] as const;

export function idSpriteRekan(rekan: RekanKerjaId): string[] {
  return ARAH_SPRITE.map((a) => `${idAsetRekan(rekan)}-${a}`);
}

/** Nama file sprite yang dicari di `public/assets/characters/` (sama seperti sprite Ezra). */
export function berkasSpriteRekan(rekan: RekanKerjaId): Array<{ id: string; src: string }> {
  const berkas: Record<(typeof ARAH_SPRITE)[number], string> = {
    idle: "idle",
    down: "walk-down",
    up: "walk-up",
    left: "walk-left",
    right: "walk-right",
  };
  return ARAH_SPRITE.map((a) => ({
    id: `${idAsetRekan(rekan)}-${a}`,
    src: `/assets/characters/${rekan}-${berkas[a]}.webp`,
  }));
}

/** Rekan aktif hanya bila semua sprite-nya sudah termuat. */
export function rekanSiap(rekan: RekanKerjaId, asetTermuat: (id: string) => boolean): boolean {
  return idSpriteRekan(rekan).every(asetTermuat);
}

export function pasanganDiUnit(unit: RoleId): PasanganKerja | null {
  return PASANGAN_KERJA.find((p) => p.unit === unit) ?? null;
}

/** Yang mengantar barang lintas ruangan: rekan bila sudah ada, selain itu staf utamanya sendiri. */
export function pilihPengantar(p: PasanganKerja, rekanAda: boolean): TokohStaf {
  return rekanAda ? p.rekan : p.utama;
}

/**
 * Tambahkan rekan ke denah ruangan asalnya (salinan baru). Rekan memakai rutinitas yang sama
 * dengan staf utamanya, jadi keduanya terlihat bekerja bersama di ruangan itu.
 */
export function denahDenganRekan<
  L extends {
    staffAndVehicles: readonly StaffOrVehiclePlacement[];
    rutinitasStaf?: Readonly<Record<string, readonly TitikKerjaStaf[]>>;
  },
>(layout: L, unit: RoleId, rekanAktif: readonly RekanKerjaId[]): L {
  const p = pasanganDiUnit(unit);
  if (!p || !rekanAktif.includes(p.rekan)) return layout;
  if (layout.staffAndVehicles.some((sv) => sv.id === p.rekan)) return layout;
  const rutinUtama = layout.rutinitasStaf?.[p.utama] ?? [];
  return {
    ...layout,
    staffAndVehicles: [
      ...layout.staffAndVehicles,
      { id: p.rekan, assetId: idAsetRekan(p.rekan), ...p.mejaRekan },
    ],
    rutinitasStaf: { ...(layout.rutinitasStaf ?? {}), [p.rekan]: rutinUtama },
  };
}

/** Titik ambil kiriman di ruangan asal pengantar (rak obat siap kirim di Unit VAS). */
export const TITIK_AMBIL_KIRIMAN: Readonly<Partial<Record<RoleId, TitikKerjaStaf>>> = {
  vas: { col: 8, row: 3, hadap: 3, aktivitas: "stok", sibuk: false, paket: "ambil" },
};
