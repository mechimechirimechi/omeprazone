/**
 * Tembok sekat antar ruangan bergaya 3/4: tutup atas, sisi timur, muka selatan, dan bayangan
 * jatuh di lantai. Dinding digambar ke cache tiap ruangan dalam koordinat lokal ruangan itu;
 * geometri dihitung dari denah global sehingga sekat yang dibagi dua ruangan menyambung mulus
 * (masing-masing cache memotong bagiannya sendiri).
 *
 * Daun pintu digambar hidup tiap frame (lihat `gambarDaunPintu`) karena bisa membuka-menutup.
 */
import { CANVAS_BALANCE, type RoleId } from "./balance";
import { DENAH_GABUNGAN, PINTU_LUAR, adaTetangga, tilePintuRuang } from "./peta-dunia";

export const TEMBOK_BALANCE = {
  /** Tebal tembok per sisi ruangan (sekat bersama = 2 × tebal). */
  tebal: 24,
  /** Tinggi tembok sekat (piksel logis) yang terlihat sebagai muka selatan. */
  tinggi: 34,
  /** Lebar sisi timur yang terlihat (kesan tembok sedikit dimiringkan). */
  sisi: 6,
  /** Panjang bayangan jatuh di lantai sebelah timur tembok. */
  bayangan: 14,
  bayanganAlpha: 0.24,
  /** Tinggi daun pintu di dinding utara ruangan bawah. */
  tinggiPintuUtara: 60,
  tebalDaun: 6,
} as const;

export const WARNA_TEMBOK = {
  atas: "#4D5E80",
  tepiAtas: "#6E81A8",
  depan: "#36445F",
  alas: "#232B40",
  sisi: "#28324A",
  garis: "#171D2C",
  /** Bintik piksel terang/gelap untuk tekstur ala pixel art. */
  bintikTerang: "#5A6B8F",
  bintikGelap: "#2E3A52",
} as const;

export const WARNA_PINTU = {
  atas: "#D2A46C",
  depan: "#A06E40",
  depanGelap: "#875A31",
  panel: "#8A5C33",
  garis: "#4E321A",
  gagang: "#F2C94C",
  /** Serat kayu & sorot tepi (tekstur piksel). */
  serat: "#7B4F2A",
  sorot: "#BD8A55",
} as const;

/** Hash bilangan bulat deterministik (tanpa Math.random) untuk bintik tekstur yang stabil. */
export function hashPiksel(x: number, y: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Taburkan bintik 2×2 piksel pada kotak secara deterministik (grid 4 px). */
function taburBintik(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  terang: string,
  gelap: string,
  peluang = 0.07,
): void {
  for (let y = Math.ceil(y0 / 4) * 4; y + 2 <= y1; y += 4) {
    for (let x = Math.ceil(x0 / 4) * 4; x + 2 <= x1; x += 4) {
      const h = hashPiksel(x, y);
      if (h < peluang) {
        c.fillStyle = h < peluang / 2 ? terang : gelap;
        c.fillRect(x, y, 2, 2);
      }
    }
  }
}

export interface SegmenTembok {
  /** Tapak tembok di lantai (piksel global denah). */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  arah: "tegak" | "datar";
  /** Tutup atas diteruskan ke atas sampai puncak dinding utara (pilar sudut ruangan). */
  pilarAtas: number | null;
}

/** Piksel global pojok kiri-atas ruangan (y tanpa gridOffsetY). */
export function asalRuangPx(role: RoleId): { x: number; y: number } {
  const { tileSize } = CANVAS_BALANCE;
  const d = DENAH_GABUNGAN[role];
  return { x: d.col * tileSize, y: d.row * tileSize };
}

function rentangTanpaPintu(awal: number, akhir: number, pintu: ReadonlySet<number>): Array<[number, number]> {
  const hasil: Array<[number, number]> = [];
  let mulai: number | null = null;
  for (let i = awal; i <= akhir; i += 1) {
    const kosong = i === akhir || pintu.has(i);
    if (!kosong && mulai === null) mulai = i;
    if (kosong && mulai !== null) {
      hasil.push([mulai, i]);
      mulai = null;
    }
  }
  return hasil;
}

/** Semua segmen tembok sekat & tembok luar samping/bawah di denah (piksel global). */
export function segmenTembokGlobal(): SegmenTembok[] {
  const { tileSize, gridCols, gridRows, gridOffsetY } = CANVAS_BALANCE;
  const { tebal } = TEMBOK_BALANCE;
  const lebar = gridCols * tileSize;
  const hasil: SegmenTembok[] = [];
  for (const role of Object.keys(DENAH_GABUNGAN) as RoleId[]) {
    const asal = asalRuangPx(role);
    const yBaris = (i: number) => asal.y + gridOffsetY + i * tileSize;
    const pintuKanan = new Set(tilePintuRuang(role).filter((p) => p.sisi === "kanan").map((p) => p.row));
    const sisiTegak: Array<{ x0: number; x1: number; pintu: ReadonlySet<number> }> = [];
    if (adaTetangga(role, "kanan")) {
      // Sekat bersama digambar sekali penuh (dua tebal) dari ruangan kiri
      sisiTegak.push({ x0: asal.x + lebar - tebal, x1: asal.x + lebar + tebal, pintu: pintuKanan });
    } else {
      sisiTegak.push({ x0: asal.x + lebar - tebal, x1: asal.x + lebar, pintu: pintuKanan });
    }
    if (!adaTetangga(role, "kiri")) {
      sisiTegak.push({ x0: asal.x, x1: asal.x + tebal, pintu: new Set() });
    }
    for (const s of sisiTegak) {
      for (const [a, b] of rentangTanpaPintu(2, gridRows, s.pintu)) {
        hasil.push({
          x0: s.x0,
          x1: s.x1,
          y0: yBaris(a),
          y1: yBaris(b),
          arah: "tegak",
          pilarAtas: a === 2 ? yBaris(0) : null,
        });
      }
    }
    if (!adaTetangga(role, "bawah")) {
      // Tembok luar bawah; Unit VAS punya celah pintu luar tempat pasien datang & pulang
      const celah = new Set(role === PINTU_LUAR.role ? PINTU_LUAR.posisi : []);
      for (const [a, b] of rentangTanpaPintu(0, gridCols, celah)) {
        hasil.push({
          x0: asal.x + a * tileSize,
          x1: asal.x + b * tileSize,
          y0: yBaris(gridRows) - tebal,
          y1: yBaris(gridRows),
          arah: "datar",
          pilarAtas: null,
        });
      }
    }
  }
  return hasil;
}

/** Celah pintu luar gedung di tembok bawah Unit VAS (piksel global denah). */
export function celahPintuLuarPx(): { x0: number; x1: number; y0: number; y1: number } {
  const { tileSize, gridRows, gridOffsetY } = CANVAS_BALANCE;
  const asal = asalRuangPx(PINTU_LUAR.role);
  const kolom = PINTU_LUAR.posisi;
  const y1 = asal.y + gridOffsetY + gridRows * tileSize;
  return {
    x0: asal.x + Math.min(...kolom) * tileSize,
    x1: asal.x + (Math.max(...kolom) + 1) * tileSize,
    y0: y1 - TEMBOK_BALANCE.tebal,
    y1,
  };
}

/** Ambang pintu luar: lantai ambang gelap dan kusen kayu di kedua sisi celah. */
function gambarAmbangPintuLuar(c: CanvasRenderingContext2D): void {
  const { tinggi } = TEMBOK_BALANCE;
  const W = WARNA_TEMBOK;
  const P = WARNA_PINTU;
  const g = celahPintuLuarPx();
  const lebar = g.x1 - g.x0;
  // Lantai ambang (tebal tembok) + garis tepi
  c.fillStyle = W.alas;
  c.fillRect(g.x0, g.y0, lebar, g.y1 - g.y0);
  c.fillStyle = W.sisi;
  c.fillRect(g.x0, g.y0, lebar, 2);
  c.fillStyle = P.serat;
  c.fillRect(g.x0 + 4, g.y1 - 6, lebar - 8, 2);
  // Kusen kayu di kedua sisi celah, setinggi tembok
  const kusen = 4;
  for (const x of [g.x0, g.x1 - kusen]) {
    c.fillStyle = P.depan;
    c.fillRect(x, g.y0 - tinggi, kusen, g.y1 - g.y0 + tinggi);
    c.fillStyle = P.garis;
    c.fillRect(x === g.x0 ? x + kusen - 1 : x, g.y0 - tinggi, 1, g.y1 - g.y0 + tinggi);
    c.fillStyle = P.sorot;
    c.fillRect(x, g.y0 - tinggi, kusen, 2);
  }
}

let cacheSegmen: SegmenTembok[] | null = null;
function semuaSegmen(): SegmenTembok[] {
  cacheSegmen ??= segmenTembokGlobal();
  return cacheSegmen;
}

function bersilangan(s: SegmenTembok, x0: number, y0: number, x1: number, y1: number): boolean {
  const { tinggi, bayangan } = TEMBOK_BALANCE;
  const atas = (s.pilarAtas ?? s.y0 - tinggi) - 4;
  return s.x1 + bayangan > x0 && s.x0 < x1 && s.y1 > y0 && atas < y1;
}

/**
 * Gambar tembok yang mengenai ruangan `role` ke kanvas cache ruangan itu (koordinat lokal).
 * Semua bentuk persegi (fillRect) agar seni piksel tetap tajam.
 */
export function gambarTembokRuang(c: CanvasRenderingContext2D, role: RoleId): void {
  const { tileSize, gridCols, gridRows, gridOffsetY } = CANVAS_BALANCE;
  const asal = asalRuangPx(role);
  const w = gridCols * tileSize;
  const h = gridOffsetY + gridRows * tileSize;
  const segmen = semuaSegmen().filter((s) =>
    bersilangan(s, asal.x - 8, asal.y - 8, asal.x + w + 8, asal.y + h + 8),
  );
  c.save();
  c.translate(-asal.x, -asal.y);
  // Bayangan lebih dulu agar tertutup tembok lain yang bersilangan
  for (const s of segmen) gambarBayanganTembok(c, s);
  const urut = [...segmen].sort((a, b) => a.y1 - b.y1 || a.x0 - b.x0);
  for (const s of urut) gambarKotakTembok(c, s);
  if (role === PINTU_LUAR.role && !adaTetangga(role, "bawah")) gambarAmbangPintuLuar(c);
  c.restore();
}

function gambarBayanganTembok(c: CanvasRenderingContext2D, s: SegmenTembok): void {
  const { bayangan, bayanganAlpha } = TEMBOK_BALANCE;
  const langkah = 2;
  if (s.arah === "tegak") {
    // Bayangan jatuh ke timur, memudar bertahap (pita 2 px)
    for (let i = 0; i < bayangan; i += langkah) {
      const a = bayanganAlpha * (1 - i / bayangan);
      c.fillStyle = `rgba(16, 22, 36, ${a.toFixed(3)})`;
      c.fillRect(s.x1 + i, s.y0 + 4, langkah, s.y1 - s.y0 - 4);
    }
    // Oklusi tipis di sisi barat
    c.fillStyle = "rgba(16, 22, 36, 0.12)";
    c.fillRect(s.x0 - 4, s.y0, 4, s.y1 - s.y0);
  } else {
    c.fillStyle = "rgba(16, 22, 36, 0.14)";
    c.fillRect(s.x0, s.y0 - TEMBOK_BALANCE.tinggi - 6, s.x1 - s.x0, 6);
  }
}

function gambarKotakTembok(c: CanvasRenderingContext2D, s: SegmenTembok): void {
  const { tinggi, sisi } = TEMBOK_BALANCE;
  const W = WARNA_TEMBOK;
  const atasY = s.pilarAtas ?? s.y0 - tinggi;
  const mukaY = s.y1 - tinggi;
  const kananTutup = s.arah === "tegak" ? s.x1 - sisi : s.x1;
  // Sisi timur (kesan miring)
  if (s.arah === "tegak") {
    c.fillStyle = W.sisi;
    c.fillRect(s.x1 - sisi, atasY + 2, sisi, s.y1 - atasY - 2);
    c.fillStyle = W.garis;
    c.fillRect(s.x1 - 1, atasY + 2, 1, s.y1 - atasY - 2);
  }
  // Tutup atas
  c.fillStyle = W.atas;
  c.fillRect(s.x0, atasY, kananTutup - s.x0, mukaY - atasY);
  c.fillStyle = W.tepiAtas;
  c.fillRect(s.x0, atasY, kananTutup - s.x0, 2);
  c.fillRect(s.x0, atasY, 2, mukaY - atasY);
  c.fillStyle = W.garis;
  c.fillRect(kananTutup - 1, atasY, 1, mukaY - atasY);
  taburBintik(c, s.x0 + 2, atasY + 2, kananTutup - 1, mukaY, W.tepiAtas, W.bintikGelap, 0.06);
  // Muka selatan + plint
  c.fillStyle = W.depan;
  c.fillRect(s.x0, mukaY, kananTutup - s.x0, tinggi);
  c.fillStyle = W.garis;
  c.fillRect(s.x0, mukaY, kananTutup - s.x0, 1);
  c.fillStyle = W.alas;
  c.fillRect(s.x0, s.y1 - 5, kananTutup - s.x0, 5);
  // Bata piksel: nat datar tiap 9 px + nat tegak berselang-seling
  const lebarMuka = kananTutup - s.x0;
  for (let y = mukaY + 9; y < s.y1 - 6; y += 9) {
    c.fillStyle = W.bintikGelap;
    c.fillRect(s.x0, y, lebarMuka, 1);
    c.fillStyle = "rgba(255, 255, 255, 0.06)";
    c.fillRect(s.x0, y + 1, lebarMuka, 1);
  }
  c.fillStyle = W.bintikGelap;
  let r = 0;
  for (let y = mukaY + 1; y < s.y1 - 6; y += 9) {
    const geser = r % 2 === 0 ? 0 : 8;
    const tinggiBata = Math.min(8, s.y1 - 6 - y);
    for (let x = Math.ceil((s.x0 + geser) / 16) * 16 - geser; x < kananTutup - 1; x += 16) {
      if (x > s.x0) c.fillRect(x, y, 1, tinggiBata);
    }
    r += 1;
  }
  taburBintik(c, s.x0, mukaY + 2, kananTutup - 1, s.y1 - 6, W.bintikTerang, W.alas, 0.05);
}

export interface Titik {
  x: number;
  y: number;
}

/**
 * Daun pintu sebagai kotak tipis berengsel di `engsel`, mengarah `arah` (vektor satuan),
 * setinggi `tinggi`. Muka yang menghadap selatan terlihat; tutup atas digambar terakhir.
 * Mengembalikan y alas terbesar (untuk urutan-Y).
 */
export function gambarDaunPintu(
  c: CanvasRenderingContext2D,
  engsel: Titik,
  arah: Titik,
  panjang: number,
  tinggi: number,
): void {
  const t = TEMBOK_BALANCE.tebalDaun / 2;
  const nx = -arah.y;
  const ny = arah.x;
  const ujungX = engsel.x + arah.x * panjang;
  const ujungY = engsel.y + arah.y * panjang;
  const sudut: Titik[] = [
    { x: engsel.x + nx * t, y: engsel.y + ny * t },
    { x: ujungX + nx * t, y: ujungY + ny * t },
    { x: ujungX - nx * t, y: ujungY - ny * t },
    { x: engsel.x - nx * t, y: engsel.y - ny * t },
  ];
  const pusat = { x: (engsel.x + ujungX) / 2, y: (engsel.y + ujungY) / 2 };
  const P = WARNA_PINTU;
  for (let i = 0; i < 4; i += 1) {
    const p = sudut[i]!;
    const q = sudut[(i + 1) % 4]!;
    const mx = (p.x + q.x) / 2 - pusat.x;
    const my = (p.y + q.y) / 2 - pusat.y;
    const len = Math.hypot(mx, my) || 1;
    if (my / len <= 0.02) continue;
    c.fillStyle = mx > 0 ? P.depanGelap : P.depan;
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(q.x, q.y);
    c.lineTo(q.x, q.y - tinggi);
    c.lineTo(p.x, p.y - tinggi);
    c.closePath();
    c.fill();
    const panjangMuka = Math.hypot(q.x - p.x, q.y - p.y);
    if (panjangMuka > 20) {
      // Panel kayu & gagang pada muka lebar daun
      const ins = 0.18;
      const a = { x: p.x + (q.x - p.x) * ins, y: p.y + (q.y - p.y) * ins };
      const b = { x: q.x - (q.x - p.x) * ins, y: q.y - (q.y - p.y) * ins };
      c.fillStyle = P.panel;
      c.beginPath();
      c.moveTo(a.x, a.y - tinggi * 0.14);
      c.lineTo(b.x, b.y - tinggi * 0.14);
      c.lineTo(b.x, b.y - tinggi * 0.86);
      c.lineTo(a.x, a.y - tinggi * 0.86);
      c.closePath();
      c.fill();
      // Serat kayu piksel: garis tegak 1 px pada panel + sorot di bibir atas panel
      c.fillStyle = P.serat;
      for (const f of [0.3, 0.55, 0.78]) {
        const gx = Math.round(a.x + (b.x - a.x) * f);
        const gy = a.y + (b.y - a.y) * f;
        const atas = Math.round(gy - tinggi * 0.82);
        const bawah = Math.round(gy - tinggi * (f === 0.55 ? 0.4 : 0.2));
        c.fillRect(gx, atas, 1, bawah - atas);
      }
      c.fillStyle = P.sorot;
      for (let f = 0; f <= 1; f += 0.25) {
        const sx = Math.round(a.x + (b.x - a.x) * f);
        const sy = Math.round(a.y + (b.y - a.y) * f - tinggi * 0.86);
        c.fillRect(sx, sy, 2, 1);
      }
      // Gagang di ujung jauh dari engsel
      const jauh = Math.hypot(p.x - engsel.x, p.y - engsel.y) > Math.hypot(q.x - engsel.x, q.y - engsel.y) ? p : q;
      const dekat = jauh === p ? q : p;
      const g = { x: jauh.x + (dekat.x - jauh.x) * 0.12, y: jauh.y + (dekat.y - jauh.y) * 0.12 };
      c.fillStyle = P.garis;
      c.fillRect(Math.round(g.x) - 2, Math.round(g.y - tinggi * 0.5) - 2, 5, 5);
      c.fillStyle = P.gagang;
      c.fillRect(Math.round(g.x) - 1, Math.round(g.y - tinggi * 0.5) - 1, 3, 3);
    }
  }
  c.fillStyle = P.atas;
  c.beginPath();
  c.moveTo(sudut[0]!.x, sudut[0]!.y - tinggi);
  for (let i = 1; i < 4; i += 1) c.lineTo(sudut[i]!.x, sudut[i]!.y - tinggi);
  c.closePath();
  c.fill();
  c.strokeStyle = P.garis;
  c.lineWidth = 1;
  c.stroke();
}
