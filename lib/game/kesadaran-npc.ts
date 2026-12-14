/**
 * "Kesadaran" NPC saat butuh sesuatu dari karakter pemain (event acak):
 * - staf yang bertugas di ruangan yang sama → berjalan mendatangi karakter, lalu cutscene;
 * - staf yang bertugas di ruangan/unit lain → menelepon karakter di telepon ruangan tupoksi karakter;
 * - event yang memang datang lewat telepon → telepon;
 * - selain itu (mis. pasien di loket, atau ruangan tanpa telepon) → cutscene langsung seperti sebelumnya.
 * Logika murni tanpa DOM agar bisa diuji unit; angka gerak ada di `NPC_SADAR_BALANCE`.
 */
import type { RoleId, StaffCharacterId, TokohStaf } from "./balance";
import type { RandomGameEvent } from "./events";
import { NPC_SADAR_BALANCE, STAFF_CHARACTER_IDS } from "./balance";
import { findPathAStar, type GridPoint } from "./pathfinding";
import type {
  AktivitasStaf,
  GerakPaket,
  RoleRoomLayout,
  StaffOrVehiclePlacement,
  TitikKerjaStaf,
  TumpukanPaket,
} from "./roles/types";

export type CaraMenghubungi = "datang" | "datang_jauh" | "telepon" | "langsung";

/** Unit tempat tiap staf bernama bertugas (sesuai penempatan di layout ruangan). */
export const UNIT_TUGAS_STAF: Readonly<Record<StaffCharacterId, RoleId>> = {
  towa: "kasir",
  don: "rawat_inap",
  ciel: "rawat_inap",
  sooda: "rawat_inap",
  ezra: "vas",
};

/**
 * Pasien hanya ada di ruang tunggu Kasir (D-41), jadi di ruangan lain keluhan pasien disampaikan
 * oleh staf: Gudang & Ruang Packing oleh staf unit tetangga yang berjalan masuk lewat pintu (D-39),
 * Rawat Inap & Unit VAS oleh staf ruangan itu sendiri yang berjalan mendatangi karakter (D-48).
 */
export const PERANTARA_KELUHAN_PASIEN: Readonly<Partial<Record<RoleId, StaffCharacterId>>> = {
  gudang: "towa",
  packing: "ezra",
  rawat_inap: "sooda",
  vas: "ezra",
};

/**
 * Staf yang menyampaikan keluhan pasien, atau null bila pasien boleh bicara langsung
 * (hanya saat karakter berada di ruang Kasir, tempat pasien menunggu).
 * Bila karakter Kasir sedang menjelajah ruangan lain, Doc Towa yang menyusul (D-48).
 */
export function perantaraKeluhanPasien(
  role: RoleId,
  pemainDiRuangTugas = true,
): StaffCharacterId | null {
  if (role === "kasir") return pemainDiRuangTugas ? null : "towa";
  return PERANTARA_KELUHAN_PASIEN[role] ?? null;
}

export interface KeadaanKesadaran {
  /** Pembicara event: staf bernama, atau "pasien". */
  pembicara: StaffCharacterId | "pasien";
  /** Staf itu berdiri di ruangan tempat pemain sekarang berada (ruangan tugas pemain). */
  stafDiRuangPemain: boolean;
  /** Pemain sedang berada di ruangan tugasnya sendiri (bukan menjelajah ruangan lain). */
  pemainDiRuangTugas: boolean;
  /** Ruangan tugas pemain punya telepon. */
  adaTelepon: boolean;
  /** Staf itu ada di salah satu ruangan tetangga peta gabungan. */
  stafDiRuangTetangga?: boolean;
}

export function caraNpcMenghubungi(ev: Pick<RandomGameEvent, "viaTelepon">, k: KeadaanKesadaran): CaraMenghubungi {
  if (ev.viaTelepon) {
    if (k.adaTelepon) return "telepon";
    if (k.pembicara !== "pasien" && !k.stafDiRuangPemain && k.stafDiRuangTetangga) {
      return "datang_jauh";
    }
    return "langsung";
  }
  if (k.pembicara === "pasien") return "langsung";
  if (k.stafDiRuangPemain && k.pemainDiRuangTugas) return "datang";
  if (k.adaTelepon) return "telepon";
  if (!k.stafDiRuangPemain && k.stafDiRuangTetangga) return "datang_jauh";
  return "langsung";
}

/** Unit asal penelepon (untuk teks "Telepon dari Don · Rawat Inap"); null untuk pasien. */
export function unitAsalPenelepon(pembicara: StaffCharacterId | "pasien"): RoleId | null {
  return pembicara === "pasien" ? null : UNIT_TUGAS_STAF[pembicara];
}

/** Sudah cukup dekat untuk mulai bicara (jarak dalam tile). */
export function sudahSampai(nx: number, ny: number, px: number, py: number, jarak: number): boolean {
  return Math.hypot(nx - px, ny - py) <= jarak;
}

/** Arah hadap (0 bawah, 1 kiri, 2 kanan, 3 atas) dari titik a menuju titik b. */
export function arahHadap(ax: number, ay: number, bx: number, by: number): 0 | 1 | 2 | 3 {
  const dx = bx - ax;
  const dy = by - ay;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 1 : 2;
  return dy < 0 ? 3 : 0;
}

// =============================================================================
// Staf yang bekerja di ruangannya (rutinitas tupoksi) dan menyampaikan kebutuhan
// =============================================================================



export type GelembungStaf = "pesan" | "bicara" | null;

type TugasStaf =
  | { jenis: "temui_rekan"; rekan: StafHidup; ev: RandomGameEvent; atasNama: StaffCharacterId }
  | { jenis: "ngobrol"; sisa: number; rekan: StafHidup; ev: RandomGameEvent; atasNama: StaffCharacterId; pembawaPesan: boolean }
  | { jenis: "tunggu_rekan"; rekan: StafHidup }
  | { jenis: "temui_pemain"; ev: RandomGameEvent; atasNama: StaffCharacterId; sisaBatas: number; jedaRencana: number; tujuan: GridPoint | null }
  | { jenis: "bicara_pemain" }
  | { jenis: "pulang" };

/** Tile permukaan tepat di depan titik kerja (ke arah hadap staf). */
export function permukaanDepan(t: Pick<TitikKerjaStaf, "col" | "row" | "hadap">): GridPoint {
  const dc = t.hadap === 1 ? -1 : t.hadap === 2 ? 1 : 0;
  const dr = t.hadap === 0 ? 1 : t.hadap === 3 ? -1 : 0;
  return { col: t.col + dc, row: t.row + dr };
}

/** Satu staf bernama yang hidup di ruangan aktif: posisi dan arah ada di `sv` (salinan yang boleh diubah). */
export class StafHidup {
  readonly sv: StaffOrVehiclePlacement;
  readonly tokoh: TokohStaf;
  readonly meja: TitikKerjaStaf;
  readonly titik: readonly TitikKerjaStaf[];
  bergerak = false;
  /** Aktivitas saat berdiam di titik kerja; null saat berjalan atau membawa pesan. */
  aktivitas: AktivitasStaf | null;
  sibuk: boolean;
  gelembung: GelembungStaf = null;
  /** Titik kerja yang sedang dituju/ditempati (untuk mencegah dua staf di satu titik). */
  titikKini: TitikKerjaStaf;
  jalur: GridPoint[] = [];
  sisaDiam: number;
  tugas: TugasStaf | null = null;
  /** Kurir sedang membawa paket di tangan. */
  bawaPaket = false;
  /** Animasi paket berpindah antara permukaan (`meja`) dan tangan; t 0→1. */
  paketGerak: GerakPaket | null = null;
  /** Sedang dipinjam berjalan lintas ruangan lewat pintu di peta gabungan (`datang_jauh`). */
  dipinjamLuar = false;

  constructor(sv: StaffOrVehiclePlacement, tokoh: TokohStaf, titik: readonly TitikKerjaStaf[], sisaDiamAwal: number) {
    this.sv = { ...sv };
    this.tokoh = tokoh;
    this.meja = {
      col: sv.col,
      row: sv.row,
      hadap: (sv.facingRow as 0 | 1 | 2 | 3) ?? 0,
      aktivitas: "catat",
      sibuk: false,
    };
    this.titik = titik;
    this.titikKini = this.meja;
    this.aktivitas = "catat";
    this.sibuk = false;
    this.sisaDiam = sisaDiamAwal;
  }

  /** Tile tempat staf berada sekarang (dibulatkan). */
  tile(): GridPoint {
    return { col: Math.round(this.sv.col), row: Math.round(this.sv.row) };
  }
}

/** Hasil saat staf (atau rekannya) sudah sampai di sebelah karakter pemain. */
export interface KedatanganStaf {
  ev: RandomGameEvent;
  /** Staf yang datang dan bicara di cutscene. */
  pembawa: StaffCharacterId;
  /** Staf yang membutuhkan karakter (sama dengan pembawa bila datang sendiri). */
  atasNama: StaffCharacterId;
  /** Aktivitas staf yang menitip pesan saat ia menitip (untuk keterangan "sedang ..."). */
  aktivitasAtasNama: AktivitasStaf | null;
  /** Staf datang mewakili keluhan pasien di ruangan tanpa loket pasien. */
  keluhanPasien?: boolean;
}

/** Maju sepanjang jalur dengan sisa langkah terbawa ke tile berikutnya (tanpa patah di batas tile). */
export function gerakkanStafSepanjangJalur(s: StafHidup, dt: number): void {
  let langkah = NPC_SADAR_BALANCE.kecepatanTilePerDetik * dt;
  let arahX = 0;
  let arahY = 0;
  while (langkah > 0 && s.jalur.length > 0) {
    const next = s.jalur[0]!;
    const dx = next.col - s.sv.col;
    const dy = next.row - s.sv.row;
    const jarak = Math.hypot(dx, dy);
    if (jarak <= langkah) {
      s.sv.col = next.col;
      s.sv.row = next.row;
      langkah -= jarak;
      s.jalur.shift();
    } else {
      s.sv.col += (dx / jarak) * langkah;
      s.sv.row += (dy / jarak) * langkah;
      langkah = 0;
    }
    if (jarak > 0) {
      arahX = dx;
      arahY = dy;
    }
  }
  s.bergerak = s.jalur.length > 0;
  if (arahX !== 0 || arahY !== 0) s.sv.facingRow = arahHadap(0, 0, arahX, arahY);
}

export const ID_ASET_KE_TOKOH: Readonly<Record<string, TokohStaf>> = {
  "npc-don": "don",
  "npc-towa": "towa",
  "npc-ciel": "ciel",
  "npc-sooda": "sooda",
  "npc-ezra": "ezra",
  // Rekan kerja (aktif bila sprite-nya ada di folder aset)
  "npc-kurir": "kurir",
};

/** Staf bernama yang bisa bicara di cutscene (rekan kerja tambahan belum punya potret/dialog). */
export function adalahStafBernama(t: TokohStaf): t is StaffCharacterId {
  return (STAFF_CHARACTER_IDS as readonly string[]).includes(t);
}

function acakDalam([min, maks]: readonly [number, number], acak: () => number): number {
  return min + (maks - min) * acak();
}

/**
 * Pengatur staf di ruangan aktif. Logika murni (tanpa DOM/kanvas): engine memanggil `update`
 * tiap frame lalu menggambar `semuaPenempatan()`; tidak ada setState React per frame.
 */
export class PengaturStaf {
  readonly staf: StafHidup[] = [];
  private readonly penempatan: StaffOrVehiclePlacement[] = [];
  private readonly peta = new Map<StaffOrVehiclePlacement, StafHidup>();
  private readonly walkable: boolean[][];
  private kedatanganTerakhir: StafHidup | null = null;
  private aktivitasTitipan: AktivitasStaf | null = null;
  /** Pesan yang sedang diantar adalah keluhan pasien (D-48). */
  private pesanKeluhanPasien = false;
  private readonly tahanan = new Map<StafHidup, TitikKerjaStaf>();
  /** Paket yang terlihat menumpuk di permukaan kerja, per "col,row". */
  readonly tumpukanPaket = new Map<string, TumpukanPaket>();

  constructor(
    layout: RoleRoomLayout,
    walkableDasar: readonly (readonly boolean[])[],
    private readonly acak: () => number = Math.random,
  ) {
    // Staf boleh melintasi meja asal staf lain (meja asal hanya diblokir untuk pemain)
    this.walkable = walkableDasar.map((r) => [...r]);
    for (const sv of layout.staffAndVehicles) {
      const tokoh = ID_ASET_KE_TOKOH[sv.assetId];
      if (!tokoh) {
        this.penempatan.push(sv);
        continue;
      }
      const row = this.walkable[Math.round(sv.row)];
      if (row) row[Math.round(sv.col)] = true;
      const titik = layout.rutinitasStaf?.[sv.id] ?? [];
      const s = new StafHidup(sv, tokoh, titik, acakDalam(NPC_SADAR_BALANCE.lamaAktivitasDetik.catat, acak));
      this.staf.push(s);
      this.penempatan.push(s.sv);
      this.peta.set(s.sv, s);
      for (const p of titik) {
        if (p.paket === "taruh" && p.simpanPaket) {
          const m = permukaanDepan(p);
          this.tumpukanPaket.set(`${m.col},${m.row}`, { col: m.col, row: m.row, jumlah: 1 });
        }
      }
    }
  }

  /** Semua penempatan untuk digambar (staf hidup + kendaraan statis). */
  semuaPenempatan(): readonly StaffOrVehiclePlacement[] {
    return this.penempatan;
  }

  /** Staf hidup di balik penempatan, atau null (kendaraan / penempatan lain). */
  stafDari(sv: StaffOrVehiclePlacement): StafHidup | null {
    return this.peta.get(sv) ?? null;
  }

  /** Staf `tokoh` ada di ruangan ini sekarang (bukan sedang berjalan ke ruangan lain). */
  punyaTokoh(tokoh: TokohStaf): boolean {
    return this.staf.some((s) => s.tokoh === tokoh && !s.dipinjamLuar);
  }

  /** Ada staf yang sedang membawa kebutuhan ke karakter (event berikutnya ditunda). */
  adaTugasPesan(): boolean {
    return this.staf.some(
      (s) => s.tugas !== null && s.tugas.jenis !== "pulang",
    );
  }

  /**
   * Staf `tokoh` butuh karakter pemain. Bila ia sedang sibuk melayani dan ada rekan seruangan
   * yang senggang, rekan itu didatangi dulu lalu berangkat menyampaikan pesannya.
   * Mengembalikan false bila staf itu tidak ada di ruangan ini.
   */
  mintaDatang(ev: RandomGameEvent, tokoh: StaffCharacterId, keluhanPasien = false): boolean {
    const peminta = this.staf.find((s) => s.tokoh === tokoh && s.tugas === null && !s.dipinjamLuar);
    if (!peminta) return false;
    this.pesanKeluhanPasien = keluhanPasien;
    this.aktivitasTitipan = peminta.sibuk ? peminta.aktivitas : null;
    const rekan = peminta.sibuk
      ? this.staf.find((s) => s !== peminta && s.tugas === null && !s.sibuk && !s.dipinjamLuar && adalahStafBernama(s.tokoh))
      : undefined;
    if (rekan) {
      // Rekan yang senggang berjalan ke peminta; peminta tetap melayani sambil memberi isyarat
      peminta.tugas = { jenis: "tunggu_rekan", rekan };
      peminta.gelembung = "pesan";
      this.berangkat(rekan, peminta.tile());
      rekan.tugas = { jenis: "temui_rekan", rekan: peminta, ev, atasNama: tokoh };
      return true;
    }
    this.mulaiTemuiPemain(peminta, ev, tokoh);
    return true;
  }

  /**
   * Tahan staf `tokoh` di satu titik kerja (mis. Doc Towa membuka loket 2 saat antrean ramai, D-41).
   * Staf berjalan ke titik itu begitu tidak punya tugas pesan, lalu berdiam di sana sampai dilepas
   * (`titik` null) dan kembali ke rutinitasnya.
   */
  tahanDi(tokoh: StaffCharacterId, titik: TitikKerjaStaf | null): void {
    const s = this.staf.find((x) => x.tokoh === tokoh);
    if (!s) return;
    if (titik) {
      this.tahanan.set(s, titik);
    } else if (this.tahanan.delete(s) && s.tugas === null && s.titikKini !== s.meja) {
      s.sisaDiam = 0;
    }
  }

  /** Staf `tokoh` sudah berdiri di titik tahannya dan tidak sedang membawa pesan. */
  diTitikTahan(tokoh: StaffCharacterId): boolean {
    const s = this.staf.find((x) => x.tokoh === tokoh);
    if (!s) return false;
    const t = this.tahanan.get(s);
    return (
      t !== undefined &&
      s.tugas === null &&
      s.titikKini === t &&
      !s.bergerak &&
      s.jalur.length === 0
    );
  }

  /** Cutscene ditutup: staf yang bicara kembali ke rutinitasnya. */
  selesaiBicara(): void {
    for (const s of this.staf) {
      if (s.tugas?.jenis === "bicara_pemain") {
        s.gelembung = null;
        this.pulang(s);
      }
    }
  }

  sedangMenungguBicara(): boolean {
    return this.staf.some((s) => s.tugas?.jenis === "bicara_pemain");
  }

  /** Hentikan semua tugas pesan (akhir shift). */
  batalkanSemua(): void {
    for (const s of this.staf) {
      s.tugas = null;
      s.gelembung = null;
      s.jalur = [];
      s.bergerak = false;
    }
  }

  /**
   * @param bolehBicara false saat karakter sedang membuka layar lain (resep, telepon, pantri):
   *   staf yang sudah sampai menunggu di sebelahnya sampai layar itu ditutup.
   */
  update(
    dt: number,
    pemain: { x: number; y: number },
    pemainDiRuang: boolean,
    bolehBicara = true,
  ): KedatanganStaf | null {
    let hasil: KedatanganStaf | null = null;
    for (const s of this.staf) {
      if (s.dipinjamLuar) continue;
      const r = this.updateSatu(s, dt, pemain, pemainDiRuang, bolehBicara && !hasil);
      if (r && !hasil) hasil = r;
    }
    return hasil;
  }

  // ---------------------------------------------------------------------------

  private updateSatu(
    s: StafHidup,
    dt: number,
    pemain: { x: number; y: number },
    pemainDiRuang: boolean,
    bolehBicara: boolean,
  ): KedatanganStaf | null {
    this.majukanPaket(s, dt);
    const t = s.tugas;
    if (t?.jenis === "temui_pemain") {
      t.sisaBatas -= dt;
      t.jedaRencana -= dt;
      const pTile = { col: Math.round(pemain.x), row: Math.round(pemain.y) };
      if (
        pemainDiRuang &&
        t.jedaRencana <= 0 &&
        (!t.tujuan || t.tujuan.col !== pTile.col || t.tujuan.row !== pTile.row)
      ) {
        t.jedaRencana = NPC_SADAR_BALANCE.selangRencanaUlangDetik;
        t.tujuan = pTile;
        s.jalur = findPathAStar(this.walkable, s.tile(), pTile);
      }
      this.jalan(s, dt);
      const sampai =
        pemainDiRuang &&
        sudahSampai(s.sv.col, s.sv.row, pemain.x, pemain.y, NPC_SADAR_BALANCE.jarakSampaiTile);
      if (sampai && !bolehBicara) {
        // Karakter sedang sibuk di layar lain: tunggu di sebelahnya
        s.jalur = [];
        s.bergerak = false;
        s.sv.facingRow = arahHadap(s.sv.col, s.sv.row, pemain.x, pemain.y);
        return null;
      }
      if (
        bolehBicara &&
        (sampai || t.sisaBatas <= 0 || (s.jalur.length === 0 && !s.bergerak && t.tujuan))
      ) {
        s.jalur = [];
        s.bergerak = false;
        s.sv.facingRow = arahHadap(s.sv.col, s.sv.row, pemain.x, pemain.y);
        s.gelembung = "bicara";
        s.tugas = { jenis: "bicara_pemain" };
        const aktivitasAtasNama = t.atasNama === s.tokoh ? null : this.aktivitasTitipan;
        const keluhanPasien = this.pesanKeluhanPasien;
        this.pesanKeluhanPasien = false;
        // Rekan kerja tambahan tidak menyampaikan pesan; yang bicara tetap staf bernama
        const pembawa = adalahStafBernama(s.tokoh) ? s.tokoh : t.atasNama;
        return { ev: t.ev, pembawa, atasNama: t.atasNama, aktivitasAtasNama, keluhanPasien };
      }
      return null;
    }
    if (t?.jenis === "temui_rekan") {
      this.jalan(s, dt);
      const r = t.rekan;
      if (
        sudahSampai(s.sv.col, s.sv.row, r.sv.col, r.sv.row, NPC_SADAR_BALANCE.jarakSampaiTile) ||
        (s.jalur.length === 0 && !s.bergerak)
      ) {
        s.jalur = [];
        s.bergerak = false;
        s.sv.facingRow = arahHadap(s.sv.col, s.sv.row, r.sv.col, r.sv.row);
        r.sv.facingRow = arahHadap(r.sv.col, r.sv.row, s.sv.col, s.sv.row);
        s.gelembung = "bicara";
        r.gelembung = "bicara";
        s.tugas = {
          jenis: "ngobrol",
          sisa: NPC_SADAR_BALANCE.lamaObrolanRekanDetik,
          rekan: r,
          ev: t.ev,
          atasNama: t.atasNama,
          pembawaPesan: true,
        };
      }
      return null;
    }
    if (t?.jenis === "ngobrol") {
      t.sisa -= dt;
      if (t.sisa <= 0) {
        // Peminta kembali melayani; rekan berangkat menemui karakter pemain
        const r = t.rekan;
        r.tugas = null;
        r.gelembung = null;
        r.sv.facingRow = r.titikKini.hadap;
        this.mulaiTemuiPemain(s, t.ev, t.atasNama);
      }
      return null;
    }
    if (t?.jenis === "tunggu_rekan" || t?.jenis === "bicara_pemain") return null;
    if (t?.jenis === "pulang") {
      this.jalan(s, dt);
      if (s.jalur.length === 0 && !s.bergerak) {
        s.tugas = null;
        this.tiba(s);
      }
      return null;
    }

    // Ditahan di satu titik (loket bantuan): menuju ke sana dulu
    const tahan = this.tahanan.get(s);
    if (tahan && s.titikKini !== tahan) {
      s.titikKini = tahan;
      this.berangkat(s, tahan);
      if (s.jalur.length === 0) this.tiba(s);
      return null;
    }

    // Rutinitas biasa: berjalan ke titik kerja, berdiam sesuai aktivitas, lalu pindah
    if (s.jalur.length > 0 || s.bergerak) {
      this.jalan(s, dt);
      if (s.jalur.length === 0 && !s.bergerak) this.tiba(s);
      return null;
    }
    s.sisaDiam -= dt;
    if (s.sisaDiam <= 0) {
      if (tahan) s.sisaDiam = 1;
      else this.pilihTitikBerikut(s);
    }
    return null;
  }

  private mulaiTemuiPemain(s: StafHidup, ev: RandomGameEvent, atasNama: StaffCharacterId): void {
    s.aktivitas = null;
    s.sibuk = false;
    s.gelembung = "pesan";
    s.jalur = [];
    s.tugas = {
      jenis: "temui_pemain",
      ev,
      atasNama,
      sisaBatas: NPC_SADAR_BALANCE.batasWaktuDatangDetik,
      jedaRencana: 0,
      tujuan: null,
    };
  }

  private pulang(s: StafHidup): void {
    s.tugas = { jenis: "pulang" };
    this.berangkat(s, s.titikKini);
  }

  private berangkat(s: StafHidup, tujuan: GridPoint): void {
    s.aktivitas = null;
    s.sibuk = false;
    s.jalur = findPathAStar(this.walkable, s.tile(), { col: tujuan.col, row: tujuan.row });
  }

  private tiba(s: StafHidup): void {
    const titik = s.titikKini;
    s.sv.col = titik.col;
    s.sv.row = titik.row;
    s.sv.facingRow = titik.hadap;
    s.aktivitas = titik.aktivitas;
    s.sibuk = titik.sibuk;
    s.sisaDiam = acakDalam(NPC_SADAR_BALANCE.lamaAktivitasDetik[titik.aktivitas], this.acak);
    if (titik.paket === "ambil" && !s.bawaPaket) {
      const depan = permukaanDepan(titik);
      // Ambil dari tumpukan di depan staf, atau di sebelahnya pada meja panjang yang sama
      const tumpuk = [0, -1, 1]
        .map((d) => this.tumpukanPaket.get(`${depan.col + d},${depan.row}`))
        .find((x): x is TumpukanPaket => !!x && x.jumlah > 0);
      const meja = tumpuk ? { col: tumpuk.col, row: tumpuk.row } : depan;
      if (tumpuk) {
        tumpuk.jumlah -= 1;
        if (tumpuk.jumlah <= 0) this.tumpukanPaket.delete(`${tumpuk.col},${tumpuk.row}`);
      }
      s.bawaPaket = true;
      s.paketGerak = { t: 0, ambil: true, meja, simpan: false };
    } else if (titik.paket === "taruh" && s.bawaPaket) {
      s.bawaPaket = false;
      s.paketGerak = { t: 0, ambil: false, meja: permukaanDepan(titik), simpan: titik.simpanPaket === true };
    }
  }

  private majukanPaket(s: StafHidup, dt: number): void {
    const g = s.paketGerak;
    if (!g) return;
    g.t += dt / NPC_SADAR_BALANCE.lamaGerakPaketDetik;
    if (g.t < 1) return;
    s.paketGerak = null;
    if (!g.ambil && g.simpan) {
      const kunci = `${g.meja.col},${g.meja.row}`;
      const tumpuk = this.tumpukanPaket.get(kunci);
      if (tumpuk) tumpuk.jumlah = Math.min(NPC_SADAR_BALANCE.paketMaksPerMeja, tumpuk.jumlah + 1);
      else this.tumpukanPaket.set(kunci, { col: g.meja.col, row: g.meja.row, jumlah: 1 });
    }
  }

  /** Titik yang cocok dengan isi tangan: membawa paket → hanya titik `taruh`, kosong → bukan titik `taruh`. */
  private cocokTangan(s: StafHidup, p: TitikKerjaStaf): boolean {
    return s.bawaPaket ? p.paket === "taruh" : p.paket !== "taruh";
  }

  private pilihTitikBerikut(s: StafHidup): void {
    if (s.titik.length === 0) {
      s.sisaDiam = acakDalam(NPC_SADAR_BALANCE.lamaAktivitasDetik.catat, this.acak);
      return;
    }
    const diMeja = s.titikKini === s.meja;
    let tujuan: TitikKerjaStaf;
    if (!diMeja && !s.bawaPaket && this.acak() < NPC_SADAR_BALANCE.peluangKembaliKeMeja) {
      tujuan = s.meja;
    } else {
      const bebas = s.titik.filter(
        (p) =>
          p !== s.titikKini &&
          this.cocokTangan(s, p) &&
          !this.staf.some((o) => o !== s && !o.dipinjamLuar && o.titikKini.col === p.col && o.titikKini.row === p.row),
      );
      if (bebas.length === 0) {
        s.sisaDiam = acakDalam(NPC_SADAR_BALANCE.lamaAktivitasDetik.catat, this.acak);
        return;
      }
      tujuan = bebas[Math.floor(this.acak() * bebas.length)] ?? bebas[0]!;
    }
    s.titikKini = tujuan;
    this.berangkat(s, tujuan);
    if (s.jalur.length === 0) this.tiba(s);
  }

  /** Maju sepanjang jalur dengan sisa langkah terbawa ke tile berikutnya (tanpa patah di batas tile). */
  private jalan(s: StafHidup, dt: number): void {
    gerakkanStafSepanjangJalur(s, dt);
  }
}
