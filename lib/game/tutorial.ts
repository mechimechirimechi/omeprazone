import type { Dictionary } from "@/lib/i18n";

/**
 * Stage tutorial Kasir yang dimainkan langsung di dalam game.
 *
 * - Data langkah berbasis teks-kunci (`dict.tutorial.langkah[...]` di `lib/teks.ts`).
 * - Langkah selesai berdasarkan EVENT engine (bukan polling React).
 * - `TutorialDirector` hidup di dalam engine; React hanya menerima `TutorialHudView`
 *   lewat snapshot HUD yang sudah di-throttle.
 */

export type NamaEventTutorial =
  | "bergerak"
  | "interaksi"
  | "buka-resep"
  | "terima-resep"
  | "ambil-obat"
  | "ambil-obat-salah"
  | "serah-obat"
  | "jawab-pertanyaan"
  | "pilih-event"
  | "telepon:berdering"
  | "telepon:diangkat";

export type SyaratSelesai =
  | { jenis: "klik-lanjut" }
  | { jenis: "event"; nama: NamaEventTutorial; target?: string };

export type AksiMasukTutorial =
  | "pasang-penanda"
  | "datangkan-pasien"
  | "telepon-berdering";

export type KunciLangkahTutorial = keyof Dictionary["tutorial"]["langkah"];
export type KunciCatatanTutorial = keyof Dictionary["tutorial"]["catatan"];

/** Id sorotan khusus selain id stasiun. */
export const SOROT_PENANDA_LANTAI = "penanda";

export interface LangkahTutorial {
  /** Kunci teks judul & isi di `dict.tutorial.langkah`. */
  id: KunciLangkahTutorial;
  /** Nomor langkah besar yang ditampilkan ("Langkah N/total"). */
  bagian: number;
  selesaiKetika: SyaratSelesai;
  /**
   * Id entitas/panel yang disorot terang:
   * - id stasiun (`counter1`, `shelf`, `phone`, ...) → kedip terang sistem petunjuk (Fitur 2)
   * - `penanda` → penanda lantai berkedip
   * - `hud:<meter>` / `panel:<modal>` → cincin sorot di UI React
   */
  sorot?: readonly string[];
  /** `hanya-target`: hanya stasiun di `sorot` yang bereaksi terhadap interaksi. */
  batasiInput: "hanya-target" | "bebas";
  aksiMasuk?: AksiMasukTutorial;
  /** Catatan ramah yang muncul saat event tertentu terjadi di langkah ini (tanpa penalti). */
  umpanBalik?: Partial<Record<NamaEventTutorial, KunciCatatanTutorial>>;
  tombol?: "lanjut" | "mulai-main";
}

export const LANGKAH_TUTORIAL: readonly LangkahTutorial[] = [
  {
    id: "sambutan",
    bagian: 1,
    selesaiKetika: { jenis: "klik-lanjut" },
    batasiInput: "hanya-target",
  },
  {
    id: "gerak",
    bagian: 2,
    selesaiKetika: {
      jenis: "event",
      nama: "bergerak",
      target: SOROT_PENANDA_LANTAI,
    },
    sorot: [SOROT_PENANDA_LANTAI],
    batasiInput: "hanya-target",
    aksiMasuk: "pasang-penanda",
  },
  {
    id: "hudTenaga",
    bagian: 3,
    selesaiKetika: { jenis: "klik-lanjut" },
    sorot: ["hud:tenaga"],
    batasiInput: "hanya-target",
  },
  {
    id: "hudStamina",
    bagian: 3,
    selesaiKetika: { jenis: "klik-lanjut" },
    sorot: ["hud:stamina"],
    batasiInput: "hanya-target",
  },
  {
    id: "hudMoral",
    bagian: 3,
    selesaiKetika: { jenis: "klik-lanjut" },
    sorot: ["hud:moral"],
    batasiInput: "hanya-target",
  },
  {
    id: "hudUang",
    bagian: 3,
    selesaiKetika: { jenis: "klik-lanjut" },
    sorot: ["hud:uang"],
    batasiInput: "hanya-target",
  },
  {
    id: "hudKacau",
    bagian: 3,
    selesaiKetika: { jenis: "klik-lanjut" },
    sorot: ["hud:kacau"],
    batasiInput: "hanya-target",
  },
  {
    id: "hudSelesaiDini",
    bagian: 3,
    selesaiKetika: { jenis: "klik-lanjut" },
    sorot: ["hud:tenaga", "hud:moral", "hud:kacau"],
    batasiInput: "hanya-target",
  },
  {
    id: "pasienDatang",
    bagian: 4,
    selesaiKetika: { jenis: "event", nama: "buka-resep" },
    sorot: ["counter1"],
    batasiInput: "hanya-target",
    aksiMasuk: "datangkan-pasien",
  },
  {
    id: "bacaResep",
    bagian: 5,
    selesaiKetika: { jenis: "event", nama: "terima-resep" },
    sorot: ["panel:resep", "counter1"],
    batasiInput: "hanya-target",
  },
  {
    id: "ambilObat",
    bagian: 6,
    selesaiKetika: { jenis: "event", nama: "ambil-obat" },
    sorot: ["shelf", "panel:obat-benar"],
    batasiInput: "hanya-target",
    umpanBalik: { "ambil-obat-salah": "obatSalah" },
  },
  {
    id: "serahObat",
    bagian: 7,
    selesaiKetika: { jenis: "event", nama: "serah-obat", target: "counter1" },
    sorot: ["counter1"],
    batasiInput: "hanya-target",
  },
  {
    id: "jawabPertanyaan",
    bagian: 8,
    selesaiKetika: { jenis: "event", nama: "jawab-pertanyaan" },
    sorot: ["panel:konseling"],
    batasiInput: "hanya-target",
  },
  {
    id: "teleponBerdering",
    bagian: 9,
    selesaiKetika: { jenis: "event", nama: "telepon:diangkat" },
    sorot: ["phone"],
    batasiInput: "hanya-target",
    aksiMasuk: "telepon-berdering",
  },
  {
    id: "pilihEvent",
    bagian: 9,
    selesaiKetika: { jenis: "event", nama: "pilih-event" },
    sorot: ["panel:event", "hud:tenaga", "hud:stamina", "hud:moral", "hud:uang", "hud:kacau"],
    batasiInput: "hanya-target",
  },
  {
    id: "penutup",
    bagian: 10,
    selesaiKetika: { jenis: "klik-lanjut" },
    batasiInput: "hanya-target",
    tombol: "mulai-main",
  },
];

export const TOTAL_BAGIAN_TUTORIAL = LANGKAH_TUTORIAL.reduce(
  (maks, l) => Math.max(maks, l.bagian),
  0,
);

/** Data yang dikirim ke React lewat snapshot HUD (bukan per frame). */
export interface TutorialHudView {
  langkahId: KunciLangkahTutorial;
  bagian: number;
  totalBagian: number;
  judul: string;
  isi: string;
  /** Tujuan ringkas langkah aksi (pita kecil setelah dialog ditutup); kosong untuk langkah klik-lanjut. */
  tujuan: string;
  catatan: string | null;
  butuhKlikLanjut: boolean;
  labelTombol: string;
  sorot: readonly string[];
  /** Bertambah setiap "Ulangi petunjuk" ditekan agar panel tampil kembali. */
  versiPetunjuk: number;
}

export interface TutorialDirectorHooks {
  onMasukLangkah: (langkah: LangkahTutorial) => void;
  onSelesai: () => void;
}

const SOROT_KOSONG: readonly string[] = [];

export class TutorialDirector {
  private indeks = 0;
  private catatan: KunciCatatanTutorial | null = null;
  private versiPetunjuk = 0;
  private tamat = false;
  private readonly sorotStasiunPerLangkah: readonly (readonly string[])[];
  private readonly hooks: TutorialDirectorHooks;

  constructor(stationIds: ReadonlySet<string>, hooks: TutorialDirectorHooks) {
    this.hooks = hooks;
    // Cache daftar stasiun sorotan per langkah agar `targetSaatIni()` tidak mengalokasi tiap frame
    this.sorotStasiunPerLangkah = LANGKAH_TUTORIAL.map((l) =>
      (l.sorot ?? SOROT_KOSONG).filter((id) => stationIds.has(id)),
    );
  }

  public mulai(): void {
    this.indeks = 0;
    this.catatan = null;
    this.tamat = false;
    this.hooks.onMasukLangkah(this.langkahAktif());
  }

  public langkahAktif(): LangkahTutorial {
    return LANGKAH_TUTORIAL[this.indeks] ?? LANGKAH_TUTORIAL[0]!;
  }

  public sudahTamat(): boolean {
    return this.tamat;
  }

  public butuhKlikLanjut(): boolean {
    return !this.tamat && this.langkahAktif().selesaiKetika.jenis === "klik-lanjut";
  }

  public menungguEvent(nama: NamaEventTutorial): boolean {
    const syarat = this.langkahAktif().selesaiKetika;
    return !this.tamat && syarat.jenis === "event" && syarat.nama === nama;
  }

  /** Id stasiun yang harus disorot terang pada langkah aktif (array ter-cache). */
  public sorotStasiun(): readonly string[] {
    if (this.tamat) return SOROT_KOSONG;
    return this.sorotStasiunPerLangkah[this.indeks] ?? SOROT_KOSONG;
  }

  public izinkanInteraksi(stationId: string): boolean {
    if (this.tamat) return false;
    const langkah = this.langkahAktif();
    if (langkah.batasiInput === "bebas") return true;
    return (langkah.sorot ?? SOROT_KOSONG).includes(stationId);
  }

  /** Mengembalikan `true` bila tampilan tutorial berubah (perlu sinkron HUD). */
  public terimaEvent(nama: NamaEventTutorial, target?: string): boolean {
    if (this.tamat) return false;
    const langkah = this.langkahAktif();

    const umpan = langkah.umpanBalik?.[nama];
    if (umpan) {
      this.catatan = umpan;
      return true;
    }

    const syarat = langkah.selesaiKetika;
    if (syarat.jenis !== "event" || syarat.nama !== nama) return false;
    if (syarat.target !== undefined && syarat.target !== target) return false;
    this.maju();
    return true;
  }

  public lanjutKlik(): boolean {
    if (!this.butuhKlikLanjut()) return false;
    this.maju();
    return true;
  }

  public ulangiPetunjuk(): void {
    this.versiPetunjuk += 1;
  }

  public buatTampilan(dict: Dictionary): TutorialHudView {
    const langkah = this.langkahAktif();
    const teks = dict.tutorial.langkah[langkah.id];
    return {
      langkahId: langkah.id,
      bagian: langkah.bagian,
      totalBagian: TOTAL_BAGIAN_TUTORIAL,
      judul: teks.judul,
      isi: teks.isi,
      tujuan: teks.tujuan,
      catatan: this.catatan ? dict.tutorial.catatan[this.catatan] : null,
      butuhKlikLanjut: this.butuhKlikLanjut(),
      labelTombol:
        langkah.tombol === "mulai-main"
          ? dict.tutorial.tombolMulaiMain
          : dict.tutorial.tombolLanjut,
      sorot: langkah.sorot ?? SOROT_KOSONG,
      versiPetunjuk: this.versiPetunjuk,
    };
  }

  private maju(): void {
    this.catatan = null;
    if (this.indeks >= LANGKAH_TUTORIAL.length - 1) {
      this.tamat = true;
      this.hooks.onSelesai();
      return;
    }
    this.indeks += 1;
    this.hooks.onMasukLangkah(this.langkahAktif());
  }
}
