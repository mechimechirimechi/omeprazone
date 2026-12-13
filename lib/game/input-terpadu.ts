import { JOYSTICK_BALANCE } from "./balance";
import { arahGerak } from "./input";

export interface VektorGerak {
  x: number;
  y: number;
}

export interface HasilJoystick extends VektorGerak {
  /** Besar vektor setelah dead zone (0–1); kecepatan karakter sebanding dengan nilai ini. */
  besar: number;
  /** Posisi kenop relatif pusat setelah dijepit ke radius (px CSS). */
  kenopX: number;
  kenopY: number;
}

/**
 * Mengubah simpangan jari (dx, dy dalam px CSS) menjadi vektor analog ternormalisasi.
 * - Simpangan dijepit ke `radius`.
 * - Di dalam dead zone (±deadZone × radius) vektor = 0.
 * - Di luar dead zone besar vektor dipetakan ulang linear 0..1 sehingga gerak halus mulai dari tepi dead zone.
 */
export function hitungVektorJoystick(
  dx: number,
  dy: number,
  radius: number,
  deadZone: number = JOYSTICK_BALANCE.deadZone,
): HasilJoystick {
  const r = Math.max(1, radius);
  const jarak = Math.hypot(dx, dy);
  if (!Number.isFinite(jarak) || jarak === 0) {
    return { x: 0, y: 0, besar: 0, kenopX: 0, kenopY: 0 };
  }
  const dijepit = Math.min(jarak, r);
  const ux = dx / jarak;
  const uy = dy / jarak;
  const relatif = dijepit / r;
  const dz = Math.min(0.95, Math.max(0, deadZone));
  const besar = relatif <= dz ? 0 : (relatif - dz) / (1 - dz);
  return {
    x: ux * besar,
    y: uy * besar,
    besar,
    kenopX: ux * dijepit,
    kenopY: uy * dijepit,
  };
}

/**
 * Satu sumber input gerak terpadu: keyboard (WASD/Panah), joystick analog, dan klik-jalan (A* di engine).
 * Keyboard menang bila ada tombol arah ditekan; jika tidak, vektor joystick dipakai.
 */
export class InputGerakTerpadu {
  private analog: VektorGerak = { x: 0, y: 0 };
  private analogBaruAktif = false;
  private pemicuAksi = false;

  public setAnalog(x: number, y: number): void {
    const panjang = Math.hypot(x, y);
    const nx = Number.isFinite(x) ? x : 0;
    const ny = Number.isFinite(y) ? y : 0;
    const skala = panjang > 1 ? 1 / panjang : 1;
    const sebelumnyaDiam = this.analog.x === 0 && this.analog.y === 0;
    this.analog = { x: nx * skala, y: ny * skala };
    if (sebelumnyaDiam && (this.analog.x !== 0 || this.analog.y !== 0)) {
      this.analogBaruAktif = true;
    }
  }

  /** Joystick sedang ditahan ke suatu arah (dipakai tes e2e). */
  public get analogAktif(): boolean {
    return this.analog.x !== 0 || this.analog.y !== 0;
  }

  public lepasAnalog(): void {
    this.analog = { x: 0, y: 0 };
  }

  public picuAksi(): void {
    this.pemicuAksi = true;
  }

  public ambilPemicuAksi(): boolean {
    const v = this.pemicuAksi;
    this.pemicuAksi = false;
    return v;
  }

  /** `true` sekali ketika joystick mulai digerakkan (untuk membatalkan rute klik-jalan). */
  public ambilAnalogBaruAktif(): boolean {
    const v = this.analogBaruAktif;
    this.analogBaruAktif = false;
    return v;
  }

  public bersihkan(): void {
    this.analog = { x: 0, y: 0 };
    this.analogBaruAktif = false;
    this.pemicuAksi = false;
  }

  public vektor(tombolDitekan: ReadonlySet<string>): VektorGerak {
    const kb = arahGerak(tombolDitekan);
    if (kb.x !== 0 || kb.y !== 0) return kb;
    return this.analog;
  }
}
