/**
 * Penyedia akun di memori — HANYA untuk tes (Vitest) dan e2e lokal tanpa Supabase.
 * Password di-hash dengan scrypt bawaan Node (bukan kripto buatan sendiri).
 * Tidak dipakai di produksi karena memori serverless tidak bertahan antar-instance.
 */
import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { ProgresResep } from "@/lib/game/resep-progress";
import type { BarisSkor, HasilSimpanSkor, LayananAkun, PenyediaAuth, PenyimpanBatasLaju, PenyimpanSkor, SesiToken, SkorBaru } from "./penyedia";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const UMUR_AKSES_DETIK = 3600;

interface Pengguna { id: string; username: string; salt: Buffer; hash: Buffer }

async function hashPassword(pw: string, salt: Buffer): Promise<Buffer> {
  return scrypt(pw, salt, 64);
}

class AuthMemori implements PenyediaAuth {
  readonly nama = "memori" as const;
  private akun = new Map<string, Pengguna>();
  private penggunaId = new Map<string, Pengguna>();
  private akses = new Map<string, { userId: string; berakhir: number }>();
  private segar = new Map<string, string>();
  private progres = new Map<string, { progres: ProgresResep; resep: readonly string[] }>();
  private garamPalsu = randomBytes(16);
  private hashPalsu: Promise<Buffer> = hashPassword("password-palsu-untuk-waktu-sama", this.garamPalsu);

  async daftar(username: string, password: string) {
    if (this.akun.has(username)) return { ok: false as const, alasan: "username_dipakai" as const };
    const salt = randomBytes(16);
    const p: Pengguna = { id: randomUUID(), username, salt, hash: await hashPassword(password, salt) };
    this.akun.set(username, p);
    this.penggunaId.set(p.id, p);
    return { ok: true as const, userId: p.id };
  }

  private terbitkan(userId: string): SesiToken {
    const akses = randomBytes(32).toString("base64url");
    const segar = randomBytes(32).toString("base64url");
    this.akses.set(akses, { userId, berakhir: Date.now() + UMUR_AKSES_DETIK * 1000 });
    this.segar.set(segar, userId);
    return { akses, segar, aksesBerlakuDetik: UMUR_AKSES_DETIK, userId };
  }

  async masuk(username: string, password: string) {
    const p = this.akun.get(username);
    const salt = p?.salt ?? this.garamPalsu;
    const target = p?.hash ?? (await this.hashPalsu);
    const hasil = await hashPassword(password, salt);
    const cocok = hasil.length === target.length && timingSafeEqual(hasil, target);
    if (!p || !cocok) return null;
    return this.terbitkan(p.id);
  }

  async pengguna(akses: string) {
    const s = this.akses.get(akses);
    if (!s || s.berakhir < Date.now()) return null;
    return { userId: s.userId };
  }

  async segarkan(segar: string) {
    const userId = this.segar.get(segar);
    if (!userId) return null;
    this.segar.delete(segar); // token segar sekali pakai (rotasi)
    return this.terbitkan(userId);
  }

  async keluar(akses: string, cakupan: "lokal" | "global") {
    const s = this.akses.get(akses);
    this.akses.delete(akses);
    if (!s) return;
    if (cakupan === "global") {
      for (const [k, v] of this.akses) if (v.userId === s.userId) this.akses.delete(k);
    }
    for (const [k, v] of this.segar) if (v === s.userId) this.segar.delete(k);
  }

  async gantiPassword(userId: string, passwordBaru: string) {
    const p = this.penggunaId.get(userId);
    if (!p) return false;
    p.salt = randomBytes(16);
    p.hash = await hashPassword(passwordBaru, p.salt);
    return true;
  }

  async usernameDari(userId: string) {
    return this.penggunaId.get(userId)?.username ?? null;
  }

  async muatProgres(userId: string) {
    return this.progres.get(userId)?.progres ?? null;
  }

  async simpanProgres(userId: string, progres: ProgresResep, resep: readonly string[]) {
    this.progres.set(userId, { progres, resep });
    return true;
  }
}

class BatasMemori implements PenyimpanBatasLaju {
  private data = new Map<string, { mulai: number; jumlah: number }>();
  async periksa(kunci: string, jendelaDetik: number, maks: number, tambah: boolean) {
    const now = Date.now();
    let e = this.data.get(kunci);
    if (!e || now - e.mulai >= jendelaDetik * 1000) {
      e = { mulai: now, jumlah: 0 };
      this.data.set(kunci, e);
    }
    if (tambah) e.jumlah += 1;
    const lebih = tambah ? e.jumlah > maks : e.jumlah >= maks;
    if (!lebih) return 0;
    return Math.max(1, Math.ceil((e.mulai + jendelaDetik * 1000 - now) / 1000));
  }
  async reset(kunci: string) {
    this.data.delete(kunci);
  }
}

const JENDELA_DUPLIKAT_MS = 5 * 60_000;

class SkorMemori implements PenyimpanSkor {
  private baris: (BarisSkor & { userId: string; nonce: string })[] = [];
  async daftar(role: string, difficulty: string, shiftLength: string, batas: number) {
    return this.baris
      .filter((b) => b.role === role && b.difficulty === difficulty && b.shift_length === shiftLength)
      .sort((a, b) => b.score - a.score || a.created_at.localeCompare(b.created_at))
      .slice(0, batas)
      .map((b) => ({
        id: b.id,
        player_name: b.player_name,
        character_id: b.character_id,
        role: b.role,
        difficulty: b.difficulty,
        shift_length: b.shift_length,
        score: b.score,
        served: b.served,
        mistakes: b.mistakes,
        created_at: b.created_at,
      }));
  }
  async simpan(s: SkorBaru): Promise<HasilSimpanSkor> {
    const now = Date.now();
    const duplikat = this.baris.some(
      (b) =>
        b.nonce === s.shiftNonce ||
        (b.userId === s.userId &&
          now - Date.parse(b.created_at) < JENDELA_DUPLIKAT_MS &&
          b.role === s.role && b.difficulty === s.difficulty && b.shift_length === s.shiftLength &&
          b.score === s.score && b.served === s.served && b.mistakes === s.mistakes),
    );
    if (duplikat) return { ok: false, alasan: "duplikat" };
    const entry: BarisSkor = {
      id: randomUUID(),
      player_name: s.username,
      character_id: s.characterId,
      role: s.role,
      difficulty: s.difficulty,
      shift_length: s.shiftLength,
      score: s.score,
      served: s.served,
      mistakes: s.mistakes,
      created_at: new Date(now).toISOString(),
    };
    this.baris.push({ ...entry, userId: s.userId, nonce: s.shiftNonce });
    return { ok: true, entry };
  }
}

const g = globalThis as unknown as { __omzLayananMemori?: LayananAkun };

export function layananMemori(): LayananAkun {
  g.__omzLayananMemori ??= { auth: new AuthMemori(), batas: new BatasMemori(), skor: new SkorMemori() };
  return g.__omzLayananMemori;
}

/** Untuk tes: mulai dari keadaan kosong. */
export function resetLayananMemori(): void {
  g.__omzLayananMemori = undefined;
}
