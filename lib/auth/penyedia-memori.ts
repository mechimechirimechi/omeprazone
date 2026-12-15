/**
 * Penyedia akun di memori — HANYA untuk tes (Vitest) dan e2e lokal tanpa Supabase.
 * Password di-hash dengan scrypt bawaan Node (bukan kripto buatan sendiri).
 * Tidak dipakai di produksi karena memori serverless tidak bertahan antar-instance.
 */
import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { SimpananKampanye } from "@/lib/game/kampanye";
import type { ProgresResep } from "@/lib/game/resep-progress";
import type {
  AksiAudit,
  BarisKampanye,
  BarisAudit,
  BarisSkor,
  BarisSkorAdmin,
  FilterSkorAdmin,
  HasilSimpanSkor,
  LayananAkun,
  PenyediaAdmin,
  PenyediaAuth,
  PenyimpanBatasLaju,
  PenyimpanSkor,
  SesiToken,
  SkorBaru,
} from "./penyedia";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const UMUR_AKSES_DETIK = 3600;

interface Pengguna { id: string; username: string; salt: Buffer; hash: Buffer; dibuat: string; diblokir: boolean }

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
  private kampanye = new Map<string, BarisKampanye>();
  private garamPalsu = randomBytes(16);
  private hashPalsu: Promise<Buffer> = hashPassword("password-palsu-untuk-waktu-sama", this.garamPalsu);

  async usernameAda(username: string) {
    return this.akun.has(username);
  }

  async daftar(username: string, password: string) {
    if (this.akun.has(username)) return { ok: false as const, alasan: "username_dipakai" as const };
    const salt = randomBytes(16);
    const p: Pengguna = { id: randomUUID(), username, salt, hash: await hashPassword(password, salt), dibuat: new Date().toISOString(), diblokir: false };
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
    if (!p || !cocok || p.diblokir) return null;
    return this.terbitkan(p.id);
  }

  async pengguna(akses: string) {
    const s = this.akses.get(akses);
    if (!s || s.berakhir < Date.now() || this.penggunaId.get(s.userId)?.diblokir) return null;
    return { userId: s.userId };
  }

  async segarkan(segar: string) {
    const userId = this.segar.get(segar);
    if (!userId) return null;
    this.segar.delete(segar); // token segar sekali pakai (rotasi)
    if (this.penggunaId.get(userId)?.diblokir) return null;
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

  /** Khusus penyedia admin memori. */
  semuaPengguna(): readonly Pengguna[] {
    return [...this.penggunaId.values()];
  }

  penggunaDari(userId: string): Pengguna | undefined {
    return this.penggunaId.get(userId);
  }

  /** Khusus penyedia admin memori: ganti username (kunci peta ikut pindah). */
  gantiNama(userId: string, baru: string): "ok" | "dipakai" | "ditolak" {
    const p = this.penggunaId.get(userId);
    if (!p) return "ditolak";
    if (this.akun.has(baru)) return "dipakai";
    this.akun.delete(p.username);
    p.username = baru;
    this.akun.set(baru, p);
    return "ok";
  }

  /** Cabut semua sesi pengguna (dipakai saat akun diblokir). */
  cabutSemua(userId: string): void {
    for (const [k, v] of this.akses) if (v.userId === userId) this.akses.delete(k);
    for (const [k, v] of this.segar) if (v === userId) this.segar.delete(k);
  }

  async hapusAkun(userId: string) {
    const p = this.penggunaId.get(userId);
    if (!p) return false;
    this.cabutSemua(userId);
    this.penggunaId.delete(userId);
    this.akun.delete(p.username);
    this.progres.delete(userId);
    this.kampanye.delete(userId);
    return true;
  }

  async muatProgres(userId: string) {
    return this.progres.get(userId)?.progres ?? null;
  }

  async simpanProgres(userId: string, progres: ProgresResep, resep: readonly string[]) {
    this.progres.set(userId, { progres, resep });
    return true;
  }

  async muatKampanye(userId: string) {
    const b = this.kampanye.get(userId);
    return b ? { ...b, data: structuredClone(b.data) } : null;
  }

  async simpanKampanye(userId: string, data: SimpananKampanye | null, autoSimpan: boolean) {
    if (!this.penggunaId.has(userId)) return null;
    const diperbarui = new Date().toISOString();
    this.kampanye.set(userId, { data: structuredClone(data), autoSimpan, diperbarui });
    return diperbarui;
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
  baris: (BarisSkor & { userId: string; nonce: string })[] = [];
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
  async hapusMilik(userId: string) {
    this.baris = this.baris.filter((b) => b.userId !== userId);
    return true;
  }
}

class AdminMemori implements PenyediaAdmin {
  private admin = new Set<string>();
  private audit: BarisAudit[] = [];
  constructor(
    private auth: AuthMemori,
    private skor: SkorMemori,
  ) {}

  /** Tes/e2e lokal: jadikan akun admin (setara baris `admin_users` di Supabase). */
  jadikanAdmin(userId: string): void {
    this.admin.add(userId);
  }

  async adalahAdmin(userId: string) {
    return this.admin.has(userId);
  }

  async diblokir(userId: string) {
    return this.auth.penggunaDari(userId)?.diblokir ?? false;
  }

  async ringkasan() {
    const semua = this.auth.semuaPengguna();
    const sejak = Date.now() - 24 * 3600_000;
    return {
      akun: semua.length,
      akunDiblokir: semua.filter((p) => p.diblokir).length,
      skor: this.skor.baris.length,
      skor24Jam: this.skor.baris.filter((b) => Date.parse(b.created_at) >= sejak).length,
    };
  }

  async daftarAkun(cari: string, halaman: number, batas: number) {
    const q = cari.toLowerCase();
    const cocok = this.auth
      .semuaPengguna()
      .filter((p) => !q || p.username.includes(q))
      .sort((a, b) => b.dibuat.localeCompare(a.dibuat));
    const baris = [];
    for (const p of cocok.slice(halaman * batas, halaman * batas + batas)) {
      baris.push({
        id: p.id,
        username: p.username,
        created_at: p.dibuat,
        diblokir: p.diblokir,
        admin: await this.adalahAdmin(p.id),
        jumlahSkor: this.skor.baris.filter((b) => b.userId === p.id).length,
      });
    }
    return { baris, total: cocok.length };
  }

  async aturBlokir(userId: string, blokir: boolean) {
    const p = this.auth.penggunaDari(userId);
    if (!p || (await this.adalahAdmin(userId))) return false;
    p.diblokir = blokir;
    if (blokir) this.auth.cabutSemua(userId);
    return true;
  }

  async gantiUsername(userId: string, usernameBaru: string) {
    if (!this.auth.penggunaDari(userId) || (await this.adalahAdmin(userId))) return "ditolak" as const;
    const h = this.auth.gantiNama(userId, usernameBaru);
    if (h === "ok") for (const b of this.skor.baris) if (b.userId === userId) b.player_name = usernameBaru;
    return h;
  }

  async resetPassword(userId: string, passwordSementara: string) {
    if (!this.auth.penggunaDari(userId) || (await this.adalahAdmin(userId))) return "ditolak" as const;
    this.auth.cabutSemua(userId);
    return (await this.auth.gantiPassword(userId, passwordSementara)) ? ("ok" as const) : ("gagal" as const);
  }

  async daftarSkor(f: FilterSkorAdmin) {
    const cocok = this.skor.baris
      .filter((b) => (!f.role || b.role === f.role) && (!f.difficulty || b.difficulty === f.difficulty) && (!f.shiftLength || b.shift_length === f.shiftLength))
      .sort((a, b) => (f.urut === "tertinggi" ? b.score - a.score : 0) || b.created_at.localeCompare(a.created_at));
    const baris: BarisSkorAdmin[] = cocok.slice(f.halaman * f.batas, f.halaman * f.batas + f.batas).map((b) => {
      const { userId, nonce: _n, ...publik } = b;
      void _n;
      return { ...(publik as BarisSkor), pemilik: this.auth.penggunaDari(userId)?.username ?? null };
    });
    return { baris, total: cocok.length };
  }

  async hapusSkor(id: string) {
    const i = this.skor.baris.findIndex((b) => b.id === id);
    if (i < 0) return false;
    this.skor.baris.splice(i, 1);
    return true;
  }

  async catatAudit(adminId: string, aksi: AksiAudit, target: string | null) {
    this.audit.unshift({
      id: String(this.audit.length + 1),
      admin: this.auth.penggunaDari(adminId)?.username ?? null,
      aksi,
      target,
      created_at: new Date().toISOString(),
    });
  }

  async daftarAudit(batas: number) {
    return this.audit.slice(0, batas);
  }
}

const g = globalThis as unknown as { __omzLayananMemori?: LayananAkun };

export function layananMemori(): LayananAkun {
  if (!g.__omzLayananMemori) {
    const auth = new AuthMemori();
    const skor = new SkorMemori();
    g.__omzLayananMemori = { auth, batas: new BatasMemori(), skor, admin: new AdminMemori(auth, skor) };
  }
  return g.__omzLayananMemori;
}

/** Untuk tes: jadikan akun admin di penyedia memori. */
export function jadikanAdminUji(userId: string): void {
  (layananMemori().admin as AdminMemori).jadikanAdmin(userId);
}

/** Untuk tes: mulai dari keadaan kosong. */
export function resetLayananMemori(): void {
  g.__omzLayananMemori = undefined;
}
