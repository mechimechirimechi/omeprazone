import { type DifficultyId, PHONE_BALANCE } from "./balance";

/**
 * Mesin status telepon klinis (hidup di dalam engine, tanpa React):
 * diam → berdering → diangkat → bicara → menutup → diam.
 * Bila tidak diangkat sampai batas waktu: berdering → diam (penalti dari `PHONE_BALANCE`).
 */
export type StatusTelepon = "diam" | "berdering" | "diangkat" | "bicara" | "menutup";

/** Asal panggilan: event acak, order telepon peran (Rawat Inap), atau langkah tutorial. */
export type SumberTelepon = "event" | "peran" | "tutorial";

export type TransisiTelepon = "tidak-diangkat" | "siap-bicara" | "selesai";

const R = PHONE_BALANCE.ring;
export const SIKLUS_DERING_DETIK =
  2 * R.burstSeconds + R.burstGapSeconds + R.pauseSeconds;

/** true saat pola "tring-tring" sedang berbunyi (bukan di jeda) — dipakai untuk getar & gelombang. */
export function sedangBerbunyi(elapsedDetik: number): boolean {
  const t = elapsedDetik % SIKLUS_DERING_DETIK;
  return (
    t < R.burstSeconds ||
    (t >= R.burstSeconds + R.burstGapSeconds &&
      t < 2 * R.burstSeconds + R.burstGapSeconds)
  );
}

export class PhoneStateMachine {
  private _status: StatusTelepon = "diam";
  private _sumber: SumberTelepon | null = null;
  private timer = 0;
  private batasDering = Number.POSITIVE_INFINITY;

  public get status(): StatusTelepon {
    return this._status;
  }

  public get sumber(): SumberTelepon | null {
    return this._sumber;
  }

  /** Lama berdering (detik) untuk menyinkronkan getar dengan pola nada. */
  public get lamaBerdering(): number {
    return this._status === "berdering" ? this.timer : 0;
  }

  /** Karakter sedang memegang gagang (animasi angkat, bicara, atau menaruh). */
  public get gagangDiangkat(): boolean {
    return (
      this._status === "diangkat" ||
      this._status === "bicara" ||
      this._status === "menutup"
    );
  }

  /** Pemain dikunci di tempat selama animasi angkat/menaruh gagang. */
  public get mengunciGerak(): boolean {
    return this._status === "diangkat" || this._status === "menutup";
  }

  /** 0 = gagang di tangan bawah, 1 = gagang di telinga. */
  public progresGagang(): number {
    if (this._status === "diangkat") {
      return Math.min(1, this.timer / PHONE_BALANCE.pickupSeconds);
    }
    if (this._status === "bicara") return 1;
    if (this._status === "menutup") {
      return Math.max(0, 1 - this.timer / PHONE_BALANCE.hangupSeconds);
    }
    return 0;
  }

  public mulaiBerdering(
    sumber: SumberTelepon,
    difficulty: DifficultyId,
    tanpaBatasWaktu = false,
  ): boolean {
    if (this._status !== "diam") return false;
    this._status = "berdering";
    this._sumber = sumber;
    this.timer = 0;
    this.batasDering = tanpaBatasWaktu
      ? Number.POSITIVE_INFINITY
      : PHONE_BALANCE.ringTimeoutSeconds[difficulty];
    return true;
  }

  public angkat(): boolean {
    if (this._status !== "berdering") return false;
    this._status = "diangkat";
    this.timer = 0;
    return true;
  }

  /** Dipanggil saat dialog telepon ditutup (pilihan dijawab). */
  public tutup(): void {
    if (this._status !== "bicara") return;
    this._status = "menutup";
    this.timer = 0;
  }

  public reset(): void {
    this._status = "diam";
    this._sumber = null;
    this.timer = 0;
  }

  public update(dt: number): TransisiTelepon | null {
    if (this._status === "diam" || this._status === "bicara") return null;
    this.timer += dt;

    if (this._status === "berdering" && this.timer >= this.batasDering) {
      this.reset();
      return "tidak-diangkat";
    }
    if (
      this._status === "diangkat" &&
      this.timer >= PHONE_BALANCE.pickupSeconds
    ) {
      this._status = "bicara";
      this.timer = 0;
      return "siap-bicara";
    }
    if (
      this._status === "menutup" &&
      this.timer >= PHONE_BALANCE.hangupSeconds
    ) {
      this.reset();
      return "selesai";
    }
    return null;
  }
}
