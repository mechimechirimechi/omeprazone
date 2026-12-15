import { fontKanvas } from "./font-kanvas";
import { berkasSpriteRekan, PASANGAN_KERJA } from "./pasangan-kerja";
import {
  SPRITE_PEMAIN_IDS,
  type SpritePemainId,
  type ChibiCharacterId,
  STAFF_CHARACTER_IDS,
  type StaffCharacterId,
} from "./balance";

export function isStaffCharacter(id: string): id is StaffCharacterId {
  return (STAFF_CHARACTER_IDS as readonly string[]).includes(id);
}

export type AssetCategory =
  | "characters"
  | "npc"
  | "tiles"
  | "items"
  | "ui";

export interface AssetDefinition {
  id: string;
  src: string;
  category: AssetCategory;
  width: number;
  height: number;
  frameWidth: number;
  frameHeight: number;
  columns: number;
  rows: number;
  generated: boolean;
}

const NEW_CHIBI_PATIENTS = [
  "kaf",
  "koko",
  "sekai",
  "haru",
  "miko",
  "riel",
  "rein",
] as const;
const CHIBI_SHEET_KINDS = [
  ["idle", "idle"],
  ["down", "walk-down"],
  ["up", "walk-up"],
  ["left", "walk-left"],
  ["right", "walk-right"],
] as const;

/** Strip 8 frame 176×176 (disalin dari sheet 704px pemilik, diperkecil ×4 nearest-neighbor). */
function chibiStrip(
  id: string,
  src: string,
  category: AssetCategory,
): AssetDefinition {
  return {
    id,
    src,
    category,
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  };
}

export const ASSET_MANIFEST: readonly AssetDefinition[] = [
  // 1. Pemain: Susi (P) & Sensei (L), masing-masing seragam doc (jas putih) & VAS (8 frame @ 176x176)
  ...SPRITE_PEMAIN_IDS.flatMap((id) =>
    (
      [
        ["idle", "idle"],
        ["down", "walk-down"],
        ["up", "walk-up"],
        ["left", "walk-left"],
        ["right", "walk-right"],
      ] as const
    ).map(
      ([key, file]): AssetDefinition => ({
        id: `char-${id}-${key}`,
        src: `/assets/characters/${id}-${file}.webp`,
        category: "characters",
        width: 1408,
        height: 176,
        frameWidth: 176,
        frameHeight: 176,
        columns: 8,
        rows: 1,
        generated: false,
      }),
    ),
  ),

  // 2. Owner Chibi Patients: Kahoca & Rime (semua animasi idle + 4 arah jalan, 8 frame @ 176x176)
  {
    id: "patient-kahoca-idle",
    src: "/assets/characters/kahoca-idle.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-kahoca-down",
    src: "/assets/characters/kahoca-walk-down.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-kahoca-up",
    src: "/assets/characters/kahoca-walk-up.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-kahoca-left",
    src: "/assets/characters/kahoca-walk-left.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-kahoca-right",
    src: "/assets/characters/kahoca-walk-right.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-rime-idle",
    src: "/assets/characters/rime-idle.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-rime-down",
    src: "/assets/characters/rime-walk-down.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-rime-up",
    src: "/assets/characters/rime-walk-up.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-rime-left",
    src: "/assets/characters/rime-walk-left.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-rime-right",
    src: "/assets/characters/rime-walk-right.webp",
    category: "npc",
    width: 1408,
    height: 176,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "patient-kahoca-sit",
    src: "/assets/characters/kahoca-sit.webp",
    category: "npc",
    width: 1584,
    height: 704,
    frameWidth: 176,
    frameHeight: 176,
    columns: 9,
    rows: 4,
    generated: true,
  },
  {
    id: "patient-rime-sit",
    src: "/assets/characters/rime-sit.webp",
    category: "npc",
    width: 1584,
    height: 704,
    frameWidth: 176,
    frameHeight: 176,
    columns: 9,
    rows: 4,
    generated: true,
  },

  // 3. Pasien chibi baru milik pemilik: Kaf, Koko, Sekai, Haru, Miko (idle + 4 arah jalan asli; sheet duduk 9×4 generated)
  ...NEW_CHIBI_PATIENTS.flatMap((name): AssetDefinition[] => [
    ...CHIBI_SHEET_KINDS.map(([key, file]) =>
      chibiStrip(
        `patient-${name}-${key}`,
        `/assets/characters/${name}-${file}.webp`,
        "npc",
      ),
    ),
    {
      id: `patient-${name}-sit`,
      src: `/assets/characters/${name}-sit.webp`,
      category: "npc",
      width: 1584,
      height: 704,
      frameWidth: 176,
      frameHeight: 176,
      columns: 9,
      rows: 4,
      generated: true,
    },
  ]),

  // 3b. Doc Don — dokter/apoteker senior (pemandu tutorial & dokter bangsal Rawat Inap)
  // 3c. Staf bernama lain: Doc Towa (rekan kerja), Suster Ciel & Suster Sooda (perawat), Kurir Ezra
  ...(["don", "towa", "ciel", "sooda", "ezra"] as const).flatMap((name) =>
    CHIBI_SHEET_KINDS.map(([key, file]) =>
      chibiStrip(
        `npc-${name}-${key}`,
        `/assets/characters/${name}-${file}.webp`,
        "npc",
      ),
    ),
  ),
  // 3c-2. Sheet pose tangan Kurir Ezra saat mengangkat paket (8 kol × 5 baris: idle, down, up, left, right)
  {
    id: "npc-ezra-carry",
    src: "/assets/characters/ezra-carry.webp",
    category: "npc",
    width: 1408,
    height: 880,
    frameWidth: 176,
    frameHeight: 176,
    columns: 8,
    rows: 5,
    generated: true,
  },

  // 3d. Potret bicara setengah badan asli pemilik untuk seluruh 15 karakter aktif (8 frame @ 176×176, generated: false)
  ...([
    "susi",
    "sensei",
    "vas-susi",
    "vas-sensei",
    "don",
    "towa",
    "ciel",
    "sooda",
    "ezra",
    "kahoca",
    "rime",
    "kaf",
    "koko",
    "sekai",
    "haru",
    "miko",
    "riel",
    "rein",
    "edmin",
  ] as const).map((name): AssetDefinition =>
    chibiStrip(
      `portrait-${name}-talk`,
      `/assets/portraits/${name}-talk.webp`,
      "ui",
    ),
  ),
  // 3e. Potret ekspresi (wajah kesal/lelah) untuk karakter yang punya variannya (lihat potret.ts)
  ...(["edmin", "vas-susi"] as const).map((name): AssetDefinition =>
    chibiStrip(
      `portrait-${name}-talk-emotion`,
      `/assets/portraits/${name}-talk-emotion.webp`,
      "ui",
    ),
  ),

  // 4. Non-patient Staff / Vehicle Supplemental Assets (generated: true)
  {
    id: "npc-drive-thru-car",
    src: "/assets/npc/drive-thru-car.png",
    category: "npc",
    width: 192,
    height: 48,
    frameWidth: 64,
    frameHeight: 48,
    columns: 3,
    rows: 1,
    generated: true,
  },

  // 5. Owner Tilesets (Hospital + Modern Interiors 32x32 & 48x48 + Old Tilesets)
  {
    id: "tiles-hospital",
    src: "/assets/tiles/hospital-tileset.webp",
    category: "tiles",
    width: 512,
    height: 512,
    frameWidth: 16,
    frameHeight: 16,
    columns: 32,
    rows: 32,
    generated: false,
  },
  {
    id: "tiles-pharmacy-extras",
    src: "/assets/tiles/pharmacy-extras.webp",
    category: "tiles",
    width: 512,
    height: 288,
    frameWidth: 32,
    frameHeight: 32,
    columns: 16,
    rows: 9,
    generated: true,
  },

  // 6. Supplemental Items & UI
  {
    id: "item-trolley",
    src: "/assets/items/pharmacy-trolley.png",
    category: "items",
    width: 96,
    height: 48,
    frameWidth: 48,
    frameHeight: 48,
    columns: 2,
    rows: 1,
    generated: true,
  },
  {
    id: "item-drug-boxes",
    src: "/assets/items/drug-boxes.png",
    category: "items",
    width: 192,
    height: 32,
    frameWidth: 32,
    frameHeight: 32,
    columns: 6,
    rows: 1,
    generated: true,
  },
  {
    id: "item-parcel-box",
    src: "/assets/items/parcel-box.png",
    category: "items",
    width: 64,
    height: 32,
    frameWidth: 32,
    frameHeight: 32,
    columns: 2,
    rows: 1,
    generated: true,
  },
  {
    id: "item-rx-slip",
    src: "/assets/items/prescription-slip.png",
    category: "items",
    width: 32,
    height: 32,
    frameWidth: 32,
    frameHeight: 32,
    columns: 1,
    rows: 1,
    generated: true,
  },
  {
    id: "item-ppe-kit",
    src: "/assets/items/ppe-kit.png",
    category: "items",
    width: 128,
    height: 32,
    frameWidth: 32,
    frameHeight: 32,
    columns: 4,
    rows: 1,
    generated: true,
  },
  {
    id: "item-benches-up",
    src: "/assets/items/hospital-benches-up.png",
    category: "items",
    width: 128,
    height: 64,
    frameWidth: 64,
    frameHeight: 32,
    columns: 2,
    rows: 2,
    generated: true,
  },
  {
    id: "ui-stat-icons",
    src: "/assets/ui/stat-icons.png",
    category: "ui",
    width: 160,
    height: 32,
    frameWidth: 32,
    frameHeight: 32,
    columns: 5,
    rows: 1,
    generated: true,
  },
  {
    id: "ui-icons-sheet",
    src: "/assets/ui/ui-icons.png",
    category: "ui",
    width: 256,
    height: 128,
    frameWidth: 32,
    frameHeight: 32,
    columns: 8,
    rows: 4,
    generated: true,
  },
  {
    id: "ui-hint-sparkle",
    src: "/assets/ui/hint-sparkle.png",
    category: "ui",
    width: 64,
    height: 16,
    frameWidth: 16,
    frameHeight: 16,
    columns: 4,
    rows: 1,
    generated: true,
  },
  {
    id: "ui-game-icon-strip",
    src: "/assets/ui/game-icon-strip.png",
    category: "ui",
    width: 512,
    height: 64,
    frameWidth: 64,
    frameHeight: 64,
    columns: 8,
    rows: 1,
    generated: false,
  },
  {
    id: "ui-phone-ring-waves",
    src: "/assets/ui/phone-ring-waves.png",
    category: "ui",
    width: 40,
    height: 24,
    frameWidth: 20,
    frameHeight: 24,
    columns: 2,
    rows: 1,
    generated: true,
  },
  {
    id: "item-phone-handset",
    src: "/assets/items/phone-handset.png",
    category: "items",
    width: 72,
    height: 24,
    frameWidth: 24,
    frameHeight: 24,
    columns: 3,
    rows: 1,
    generated: true,
  },
];

export interface LoadedAssetEntry {
  def: AssetDefinition;
  image: HTMLImageElement | null;
  status: "loaded" | "error";
}

export type AssetRegistry = Map<string, LoadedAssetEntry>;

export type FacingDirection = "down" | "up" | "left" | "right";

export function getCharacterAssetId(
  characterId: SpritePemainId,
  facing: FacingDirection,
  moving: boolean,
): string {
  if (!moving) {
    return `char-${characterId}-idle`;
  }
  return `char-${characterId}-${facing}`;
}

export function getChibiPatientAssetId(
  patientId: ChibiCharacterId,
  facing: FacingDirection,
  moving: boolean,
): string {
  // Staf memakai id aset "npc-*", pasien "patient-*"
  const prefix = isStaffCharacter(patientId) ? "npc" : "patient";
  // Animasi idle hanya menghadap depan; saat diam menghadap arah lain pakai frame berdiri sheet jalan
  if (!moving && facing === "down") {
    return `${prefix}-${patientId}-idle`;
  }
  return `${prefix}-${patientId}-${facing}`;
}

/**
 * Aset tahap 1: hanya yang kecil dan dipakai sejak layar pembuka (tileset, item, ikon UI kecil),
 * kira-kira 20 KB. Semua sprite karakter, potret, dan strip ikon besar menunggu pemain
 * meninggalkan layar pembuka (`mulaiAsetGame`) supaya unduhan awal halaman tetap kecil.
 */
export function isCriticalAsset(def: AssetDefinition): boolean {
  if (def.category === "tiles" || def.category === "items") return true;
  return (
    def.id === "ui-hint-sparkle" ||
    def.id === "ui-stat-icons" ||
    def.id === "ui-icons-sheet" ||
    def.id === "ui-phone-ring-waves" ||
    def.id === "npc-drive-thru-car"
  );
}

/** Urutan tahap 2: sprite tokoh utama & strip ikon HUD dulu, lalu sisanya. */
function prioritasTahapDua(def: AssetDefinition): number {
  if (def.id.startsWith("char-") || def.id === "ui-game-icon-strip") return 0;
  if (SPRITE_PEMAIN_IDS.some((id) => def.id === `portrait-${id}-talk`)) return 1;
  return 2;
}

/** Percobaan ulang unduhan gambar yang gagal (jaringan seluler putus sesaat, Safari membatalkan permintaan). */
const COBA_ULANG_ASET = { kali: 2, jedaMs: 500 } as const;

function muatGambar(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => resolve(img.naturalWidth > 0 ? img : null);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadAssetIntoRegistry(
  def: AssetDefinition,
  registry: AssetRegistry,
): Promise<void> {
  // Sebagian browser (terutama Safari seluler) sesekali membatalkan unduhan saat banyak gambar
  // dimuat sekaligus. Tanpa percobaan ulang, aset itu tetap kotak placeholder sampai halaman dimuat ulang.
  for (let coba = 0; coba <= COBA_ULANG_ASET.kali; coba += 1) {
    if (coba > 0) {
      await new Promise((r) => window.setTimeout(r, COBA_ULANG_ASET.jedaMs * coba));
    }
    const src = coba === 0 ? def.src : `${def.src}?coba=${coba}`;
    const img = await muatGambar(src);
    if (img) {
      registry.set(def.id, { def, image: img, status: "loaded" });
      return;
    }
  }
  registry.set(def.id, { def, image: null, status: "error" });
  pasangMuatUlangSaatOnline(registry);
}

const registriMenungguOnline = new Set<AssetRegistry>();
/** Saat koneksi kembali, aset yang gagal dimuat dicoba lagi tanpa memuat ulang halaman. */
function pasangMuatUlangSaatOnline(registry: AssetRegistry): void {
  if (registriMenungguOnline.has(registry)) return;
  registriMenungguOnline.add(registry);
  window.addEventListener(
    "online",
    () => {
      registriMenungguOnline.delete(registry);
      for (const entry of registry.values()) {
        if (entry.status === "error") void loadAssetIntoRegistry(entry.def, registry);
      }
    },
    { once: true },
  );
}

/**
 * Aset opsional: sprite rekan kerja (mis. Edmin, rekan Ezra) yang baru dipakai bila pemilik sudah
 * menaruh berkasnya di `public/assets/characters/`. Dicoba sekali tanpa percobaan ulang; bila
 * berkasnya belum ada, game berjalan seperti biasa (Ezra sendiri yang mengantar).
 */
export const ASET_OPSIONAL: readonly AssetDefinition[] = PASANGAN_KERJA.flatMap((p) =>
  berkasSpriteRekan(p.rekan).map((b) => chibiStrip(b.id, b.src, "npc")),
);

async function muatAsetOpsional(def: AssetDefinition, registry: AssetRegistry): Promise<void> {
  const img = await muatGambar(def.src);
  if (img) registry.set(def.id, { def, image: img, status: "loaded" });
}

let asetTertunda: { selesai: Promise<void>; mulaiSekarang: () => void } | null = null;

/**
 * Memulai pemuatan aset tahap 2 tanpa menunggu. Dipanggil saat pemain meninggalkan layar
 * pembuka, jadi unduhan sprite tidak ikut membebani halaman pertama.
 */
export function mulaiAsetGame(): void {
  asetTertunda?.mulaiSekarang();
}

/**
 * Memulai pemuatan aset tahap 2 seketika dan menunggu sampai selesai (paling lama `batasMs`),
 * supaya shift tidak dimulai dengan sprite pasien/staf yang masih berupa kotak placeholder.
 */
export function percepatAsetTertunda(batasMs = 8000): Promise<void> {
  if (!asetTertunda) return Promise.resolve();
  asetTertunda.mulaiSekarang();
  return Promise.race([
    asetTertunda.selesai,
    new Promise<void>((resolve) => window.setTimeout(resolve, batasMs)),
  ]);
}

export async function preloadAllAssets(
  onProgress?: (percent: number, loadedCount: number, totalCount: number) => void,
): Promise<AssetRegistry> {
  const registry: AssetRegistry = new Map();
  if (ASSET_MANIFEST.length === 0 || typeof window === "undefined") {
    onProgress?.(100, ASSET_MANIFEST.length, ASSET_MANIFEST.length);
    return registry;
  }

  const critical = ASSET_MANIFEST.filter(isCriticalAsset);
  const deferred = ASSET_MANIFEST.filter((def) => !isCriticalAsset(def)).sort(
    (a, b) => prioritasTahapDua(a) - prioritasTahapDua(b),
  );
  const criticalTotal = critical.length;

  // Tahap 2 disiapkan lebih dulu agar `mulaiAsetGame()` yang dipanggil cepat tidak hilang.
  if (deferred.length > 0) {
    let mulai: (() => void) | null = null;
    const selesai = new Promise<void>((resolve) => {
      mulai = () => {
        mulai = null;
        void Promise.all([
          ...deferred.map((def) => loadAssetIntoRegistry(def, registry)),
          ...ASET_OPSIONAL.map((def) => muatAsetOpsional(def, registry)),
        ]).then(() => resolve());
      };
    });
    asetTertunda = {
      selesai,
      mulaiSekarang: () => mulai?.(),
    };
  }

  let completed = 0;
  onProgress?.(0, 0, criticalTotal);

  // Tahap 1: aset kecil layar pembuka agar tombol "SAYA SUDAH SIAP!" muncul seketika
  await Promise.all(
    critical.map((def) =>
      loadAssetIntoRegistry(def, registry).then(() => {
        completed += 1;
        const pct = Math.min(100, Math.round((completed / criticalTotal) * 100));
        onProgress?.(pct, completed, criticalTotal);
      }),
    ),
  );

  // Tahap 2 (sprite karakter, potret, strip ikon) TIDAK dimulai otomatis di sini:
  // dimulai oleh `mulaiAsetGame()` saat pemain masuk menu, atau `percepatAsetTertunda()`.
  // Gambar yang belum siap digambar sebagai placeholder oleh engine.
  return registry;
}

/**
 * Kisi pembulatan posisi sprite: piksel perangkat (1/skala) — bukan piksel logis — agar aktor
 * yang bergerak bergeser sehalus kamera (kamera juga dibulatkan ke piksel perangkat).
 * Diatur engine tiap frame lewat `aturSkalaPiksel`; bawaan 1 = piksel logis.
 */
let skalaPiksel = 1;
export function aturSkalaPiksel(skala: number): void {
  skalaPiksel = Number.isFinite(skala) && skala > 0 ? skala : 1;
}
/** Bulatkan koordinat logis ke piksel perangkat terdekat. */
export function snapPiksel(v: number): number {
  return Math.round(v * skalaPiksel) / skalaPiksel;
}

function drawLabeledPlaceholder(
  ctx: CanvasRenderingContext2D,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  placeholderText: string,
): void {
  const x = Math.round(destX);
  const y = Math.round(destY);
  const w = Math.round(destW);
  const h = Math.round(destH);

  ctx.save();
  ctx.fillStyle = "#325D79";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "#121526";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, Math.max(2, w - 2), Math.max(2, h - 2));
  ctx.fillStyle = "#F7F9FC";
  ctx.font = fontKanvas(12);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    placeholderText.slice(0, 12),
    x + w / 2,
    y + h / 2,
    Math.max(8, w - 4),
  );
  ctx.restore();
}

export function drawSpriteFrameOrPlaceholder(
  ctx: CanvasRenderingContext2D,
  registry: AssetRegistry,
  assetId: string,
  frameCol: number,
  frameRow: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  placeholderText: string,
): void {
  const entry = registry.get(assetId);
  if (entry && entry.status === "loaded" && entry.image) {
    const { frameWidth, frameHeight, columns, rows } = entry.def;
    const safeCol = ((frameCol % columns) + columns) % columns;
    const safeRow = ((frameRow % rows) + rows) % rows;
    ctx.drawImage(
      entry.image,
      safeCol * frameWidth,
      safeRow * frameHeight,
      frameWidth,
      frameHeight,
      snapPiksel(destX),
      snapPiksel(destY),
      snapPiksel(destW),
      snapPiksel(destH),
    );
    return;
  }

  drawLabeledPlaceholder(ctx, destX, destY, destW, destH, placeholderText);
}

/**
 * Menggambar potongan piksel presisi `(sx, sy, sw, sh)` dari tileset pemilik,
 * dengan fallback placeholder anti-crash bila gagal dimuat.
 */
export function drawAtlasRegionOrPlaceholder(
  ctx: CanvasRenderingContext2D,
  registry: AssetRegistry,
  assetId: string,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  destX: number,
  destY: number,
  destW: number,
  destH: number,
  placeholderText: string,
): void {
  const entry = registry.get(assetId);
  if (entry && entry.status === "loaded" && entry.image) {
    ctx.drawImage(
      entry.image,
      sx,
      sy,
      sw,
      sh,
      snapPiksel(destX),
      snapPiksel(destY),
      snapPiksel(destW),
      snapPiksel(destH),
    );
    return;
  }

  drawLabeledPlaceholder(ctx, destX, destY, destW, destH, placeholderText);
}
