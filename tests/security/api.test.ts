import { calculateShiftScoreBreakdown } from "@/lib/game/scoring";
/**
 * Tes keamanan rute akun, progres, dan skor dengan penyedia memori (logika rute sama dengan produksi).
 */
import { beforeEach, describe, expect, it } from "vitest";
import {
  denganLayanan,
  tanganiDaftar,
  tanganiGantiPassword,
  tanganiHapusAkun,
  tanganiKeluar,
  tanganiMasuk,
  tanganiMuatKampanye,
  tanganiMuatProgres,
  tanganiSaya,
  tanganiSimpanKampanye,
  tanganiSimpanProgres,
} from "@/lib/auth/rute";
import { BATAS_AUTH } from "@/lib/auth/konfigurasi";
import { BADAN_MAKS_BYTE, normalisasiIp } from "@/lib/auth/http";
import { NAMA_COOKIE_AKSES, NAMA_COOKIE_SEGAR } from "@/lib/auth/konfigurasi";
import type { LayananAkun } from "@/lib/auth/penyedia";
import { jadikanAdminUji, layananMemori, resetLayananMemori } from "@/lib/auth/penyedia-memori";
import { tanganiAmbilSkor, tanganiKirimSkor } from "@/lib/skor/rute";
import { terbitkanTokenShift } from "@/lib/skor/token-shift";
import { rahasiaTokenShift } from "@/lib/auth/layanan";
import { cookieDari, json, permintaan } from "./bantu";

const PW = "frasa panjang sekali 42";
let l: LayananAkun;

const daftar = (username: string, password = PW, ip?: string) =>
  denganLayanan(tanganiDaftar, l)(permintaan("/api/auth/register", { badan: { username, password }, ip }));
const masuk = (username: string, password = PW, ip?: string, cookie?: Record<string, string>) =>
  denganLayanan(tanganiMasuk, l)(permintaan("/api/auth/login", { badan: { username, password }, ip, cookie }));
const saya = (cookie: Record<string, string>) => denganLayanan(tanganiSaya, l)(permintaan("/api/auth/me", { cookie }));

beforeEach(() => {
  resetLayananMemori();
  l = layananMemori();
});

describe("daftar & masuk", () => {
  it("daftar membuat sesi dengan cookie HttpOnly; Secure; SameSite=Lax dan no-store", async () => {
    const res = await daftar("apoteker_a");
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const baris = res.headers.getSetCookie();
    expect(baris).toHaveLength(2);
    for (const b of baris) {
      expect(b).toMatch(/^__Host-omz_/);
      expect(b).toMatch(/HttpOnly/i);
      expect(b).toMatch(/Secure/i);
      expect(b).toMatch(/SameSite=lax/i);
      expect(b).toMatch(/Path=\//);
    }
    const body = await json(res);
    expect(JSON.stringify(body)).not.toContain(PW);
    expect(await json(await saya(cookieDari(res)))).toEqual({ username: "apoteker_a" });
  });

  it("username tidak peka huruf besar dan unik", async () => {
    expect((await daftar("Apoteker_B")).status).toBe(201);
    const dua = await daftar("apoteker_b");
    expect(dua.status).toBe(409);
    expect((await masuk("APOTEKER_B")).status).toBe(200);
  });

  it("menolak username cadangan/berbahaya dan password lemah", async () => {
    expect((await daftar("admin")).status).toBe(422);
    expect((await daftar("<img src=x onerror=1>")).status).toBe(422);
    expect((await daftar("apoteker_c", "password123")).status).toBe(422);
    expect((await daftar("apoteker_c", "apoteker_c_123456")).status).toBe(422);
  });

  it("login salah: jawaban & status seragam untuk username tak dikenal maupun password salah (tanpa enumerasi)", async () => {
    await daftar("apoteker_d");
    const salahPw = await masuk("apoteker_d", "bukan password ini 99", "10.1.1.1");
    const takAda = await masuk("tidak_terdaftar", "bukan password ini 99", "10.1.1.2");
    const formatAneh = await masuk("x y <z>", "bukan password ini 99", "10.1.1.3");
    for (const r of [salahPw, takAda, formatAneh]) {
      expect(r.status).toBe(401);
      expect(await json(r)).toEqual({ error: "Username atau password salah." });
      expect(r.headers.getSetCookie()).toHaveLength(0);
    }
  });

  it("brute force dibatasi per username: setelah 5 gagal, password benar pun ditolak 429", async () => {
    await daftar("apoteker_e");
    for (let i = 0; i < 5; i++) {
      expect((await masuk("apoteker_e", `tebakan salah nomor ${i}`, `10.2.0.${i}`)).status).toBe(401);
    }
    const kunci = await masuk("apoteker_e", PW, "10.2.0.99");
    expect(kunci.status).toBe(429);
    expect(Number(kunci.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("brute force dibatasi per IP lintas username", async () => {
    let terakhir = 0;
    for (let i = 0; i < 31; i++) terakhir = (await masuk(`akun_${i}`, "apa saja boleh 123", "10.3.3.3")).status;
    expect(terakhir).toBe(429);
  });

  it("akun baru dibatasi per IP: 3 per jam, dengan pesan jelas dan Retry-After", async () => {
    const status: number[] = [];
    for (let i = 0; i < 3; i++) status.push((await daftar(`apoteker_ip${i}`, PW, "10.4.4.4")).status);
    expect(status).toEqual([201, 201, 201]);
    const keempat = await daftar("apoteker_ip3", PW, "10.4.4.4");
    expect(keempat.status).toBe(429);
    expect(Number(keempat.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(String((await json(keempat)).error)).toMatch(/terlalu banyak akun baru dari jaringan ini\. Coba lagi dalam \d+ menit/);
    // IP lain tidak ikut terhalang.
    expect((await daftar("apoteker_ip4", PW, "10.4.4.5")).status).toBe(201);
  });

  it("isian salah dan username terpakai tidak menghabiskan kuota akun baru", async () => {
    await daftar("sudah_ada", PW, "10.5.0.1");
    for (let i = 0; i < 5; i++) {
      expect((await daftar(`pemain_salah${i}`, "pendek", "10.5.5.5")).status).toBe(422);
      expect((await daftar("sudah_ada", PW, "10.5.5.5")).status).toBe(409);
    }
    for (let i = 0; i < 3; i++) expect((await daftar(`pemain_sah${i}`, PW, "10.5.5.5")).status).toBe(201);
  });

  it("percobaan daftar per IP tetap dibatasi walau semuanya salah isi", async () => {
    let terakhir = 0;
    for (let i = 0; i < BATAS_AUTH.daftarPerIp.maks + 1; i++) terakhir = (await daftar(`coba_${i}`, "pendek", "10.6.6.6")).status;
    expect(terakhir).toBe(429);
  });

  it("akun baru per IP dibatasi harian (pesan memakai jam)", async () => {
    const b = BATAS_AUTH as unknown as Record<string, { jendelaDetik: number; maks: number }>;
    const lama = b.akunBaruPerIp!;
    b.akunBaruPerIp = { jendelaDetik: 60 * 60, maks: 100 };
    try {
      for (let i = 0; i < BATAS_AUTH.akunBaruPerIpHarian.maks; i++) {
        expect((await daftar(`harian_${i}`, PW, "10.7.7.7")).status).toBe(201);
      }
      const lebih = await daftar("harian_lebih", PW, "10.7.7.7");
      expect(lebih.status).toBe(429);
      expect(String((await json(lebih)).error)).toMatch(/terlalu banyak akun baru.*Coba lagi dalam \d+ jam/);
    } finally {
      b.akunBaruPerIp = lama;
    }
  }, 30_000);

  it("ada batas akun baru global untuk spam dari banyak IP", async () => {
    const b = BATAS_AUTH as unknown as Record<string, { jendelaDetik: number; maks: number }>;
    const lama = b.akunBaruGlobal!;
    b.akunBaruGlobal = { jendelaDetik: 60 * 60, maks: 4 };
    try {
      for (let i = 0; i < 4; i++) expect((await daftar(`global_${i}`, PW, `10.8.0.${i + 1}`)).status).toBe(201);
      const ramai = await daftar("global_lebih", PW, "10.8.1.1");
      expect(ramai.status).toBe(429);
      expect(String((await json(ramai)).error)).toMatch(/Pendaftaran akun sedang ramai/);
    } finally {
      b.akunBaruGlobal = lama;
    }
  });

  it("variasi penulisan IP tidak bisa mengakali batas: port, IPv4-dalam-IPv6, dan alamat lain di /64 yang sama", async () => {
    expect((await daftar("ipv4_a", PW, "203.0.113.9:5555")).status).toBe(201);
    expect((await daftar("ipv4_b", PW, "::ffff:203.0.113.9")).status).toBe(201);
    expect((await daftar("ipv4_c", PW, "203.0.113.9")).status).toBe(201);
    expect((await daftar("ipv4_d", PW, "[::ffff:203.0.113.9]:80")).status).toBe(429);

    expect((await daftar("ipv6_a", PW, "2001:db8:1:2::1")).status).toBe(201);
    expect((await daftar("ipv6_b", PW, "2001:0db8:0001:0002:ffff:aaaa:bbbb:cccc")).status).toBe(201);
    expect((await daftar("ipv6_c", PW, "2001:DB8:1:2:0:0:0:99")).status).toBe(201);
    expect((await daftar("ipv6_d", PW, "2001:db8:1:2:abcd::7")).status).toBe(429);
    // /64 tetangga dihitung terpisah.
    expect((await daftar("ipv6_e", PW, "2001:db8:1:3::1")).status).toBe(201);
  });

  it("gagal login per username juga dibatasi harian (tebakan pelan sepanjang hari)", async () => {
    await daftar("apoteker_pelan", PW, "10.10.0.1");
    const lama = { ...BATAS_AUTH.gagalPerUsername };
    const b = BATAS_AUTH as unknown as Record<string, { jendelaDetik: number; maks: number }>;
    b.gagalPerUsername = { jendelaDetik: 15 * 60, maks: 1000 };
    try {
      for (let i = 0; i < BATAS_AUTH.gagalPerUsernameHarian.maks; i++) {
        expect((await masuk("apoteker_pelan", `tebakan salah ${i}`, `10.11.${i >> 8}.${i & 255}`)).status).toBe(401);
      }
      expect((await masuk("apoteker_pelan", PW, "10.12.0.1")).status).toBe(429);
    } finally {
      b.gagalPerUsername = lama;
    }
  });

  it("login berhasil mereset hitungan gagal dan membuat sesi baru (sesi lama di cookie dicabut)", async () => {
    const awal = cookieDari(await daftar("apoteker_f"));
    await masuk("apoteker_f", "salah sekali dua tiga");
    const baru = await masuk("apoteker_f", PW, undefined, awal);
    expect(baru.status).toBe(200);
    const c = cookieDari(baru);
    expect(c[NAMA_COOKIE_AKSES]).not.toBe(awal[NAMA_COOKIE_AKSES]);
    expect(await json(await saya({ [NAMA_COOKIE_AKSES]: awal[NAMA_COOKIE_AKSES]! }))).toEqual({ username: null });
    expect(await json(await saya(c))).toEqual({ username: "apoteker_f" });
  });

  it("keluar mencabut sesi dan menghapus cookie", async () => {
    const c = cookieDari(await daftar("apoteker_g"));
    const res = await denganLayanan(tanganiKeluar, l)(permintaan("/api/auth/logout", { badan: {}, cookie: c }));
    expect(res.status).toBe(200);
    expect(res.headers.getSetCookie().every((b) => /Max-Age=0/i.test(b))).toBe(true);
    expect(await json(await saya({ [NAMA_COOKIE_AKSES]: c[NAMA_COOKIE_AKSES]! }))).toEqual({ username: null });
    expect(await json(await saya({ [NAMA_COOKIE_SEGAR]: c[NAMA_COOKIE_SEGAR]! }))).toEqual({ username: null });
  });

  it("token segar dipakai sekali (rotasi)", async () => {
    const c = cookieDari(await daftar("apoteker_h"));
    const r1 = await saya({ [NAMA_COOKIE_SEGAR]: c[NAMA_COOKIE_SEGAR]! });
    expect(await json(r1)).toEqual({ username: "apoteker_h" });
    expect(cookieDari(r1)[NAMA_COOKIE_SEGAR]).toBeTruthy();
    expect(await json(await saya({ [NAMA_COOKIE_SEGAR]: c[NAMA_COOKIE_SEGAR]! }))).toEqual({ username: null });
  });

  it("cookie palsu/berisi karakter aneh diabaikan", async () => {
    expect(await json(await saya({ [NAMA_COOKIE_AKSES]: "palsu<script>" }))).toEqual({ username: null });
  });
});

describe("ganti password", () => {
  const ganti = (cookie: Record<string, string>, passwordLama: string, passwordBaru: string) =>
    denganLayanan(tanganiGantiPassword, l)(permintaan("/api/auth/password", { badan: { passwordLama, passwordBaru }, cookie }));

  it("butuh sesi, password lama benar, lalu semua sesi lama dicabut", async () => {
    const c = cookieDari(await daftar("apoteker_i"));
    const lain = cookieDari(await masuk("apoteker_i"));
    expect((await ganti({}, PW, "password baru yang panjang 7")).status).toBe(401);
    expect((await ganti(c, "salah salah salah", "password baru yang panjang 7")).status).toBe(403);
    const ok = await ganti(c, PW, "password baru yang panjang 7");
    expect(ok.status).toBe(200);
    expect(await json(await saya(lain))).toEqual({ username: null });
    expect(await json(await saya(cookieDari(ok)))).toEqual({ username: "apoteker_i" });
    expect((await masuk("apoteker_i", PW)).status).toBe(401);
    expect((await masuk("apoteker_i", "password baru yang panjang 7")).status).toBe(200);
  });
});

describe("pengaman permintaan (CSRF, tipe, ukuran, skema)", () => {
  it("Origin lain ditolak 403", async () => {
    const r = await denganLayanan(tanganiMasuk, l)(permintaan("/api/auth/login", { badan: { username: "a", password: "b" }, origin: "https://jahat.test" }));
    expect(r.status).toBe(403);
  });
  it("tanpa Origin dan tanpa Sec-Fetch-Site same-origin ditolak 403", async () => {
    const r = await denganLayanan(tanganiMasuk, l)(permintaan("/api/auth/login", { badan: { username: "a", password: "b" }, origin: null }));
    expect(r.status).toBe(403);
  });
  it("logout lintas-situs ditolak", async () => {
    const r = await denganLayanan(tanganiKeluar, l)(permintaan("/api/auth/logout", { badan: {}, origin: "https://jahat.test" }));
    expect(r.status).toBe(403);
  });
  it("content-type selain application/json ditolak 415", async () => {
    const r = await denganLayanan(tanganiMasuk, l)(permintaan("/api/auth/login", { mentah: "username=a&password=b", tipe: "application/x-www-form-urlencoded" }));
    expect(r.status).toBe(415);
  });
  it("badan terlalu besar ditolak 413", async () => {
    const r = await denganLayanan(tanganiDaftar, l)(permintaan("/api/auth/register", { badan: { username: "a", password: "x".repeat(BADAN_MAKS_BYTE) } }));
    expect(r.status).toBe(413);
  });
  it("JSON rusak 400, kunci asing ditolak", async () => {
    expect((await denganLayanan(tanganiDaftar, l)(permintaan("/api/auth/register", { mentah: "{rusak" }))).status).toBe(400);
    expect((await denganLayanan(tanganiDaftar, l)(permintaan("/api/auth/register", { badan: { username: "apoteker_j", password: PW, admin: true } }))).status).toBe(400);
  });
  it("tanpa backend akun → 503, bukan crash", async () => {
    expect((await denganLayanan(tanganiMasuk, null)(permintaan("/api/auth/login", { badan: { username: "a", password: "b" } }))).status).toBe(503);
  });
  it("penyimpanan batas laju gagal → gagal-tertutup (503), login tidak dicoba", async () => {
    let dicoba = false;
    const rusak: LayananAkun = {
      ...l,
      auth: { ...l.auth, masuk: async () => { dicoba = true; return null; } } as LayananAkun["auth"],
      batas: { periksa: async () => { throw new Error("db mati"); }, reset: async () => {} },
    };
    const r = await denganLayanan(tanganiMasuk, rusak)(permintaan("/api/auth/login", { badan: { username: "apoteker_k", password: PW } }));
    expect(r.status).toBe(503);
    expect(dicoba).toBe(false);
  });
});

describe("progres akun", () => {
  const muat = (cookie: Record<string, string>) => denganLayanan(tanganiMuatProgres, l)(permintaan("/api/progress", { cookie }));
  const simpan = (cookie: Record<string, string>, badan: unknown) =>
    denganLayanan(tanganiSimpanProgres, l)(permintaan("/api/progress", { metode: "PUT", badan, cookie }));
  const progres = (pencapaian: string[], racikanTotal = 0) => ({ versi: 1, pencapaian, jawabanBenarTotal: 0, racikanTotal, tigaBintangTotal: 0 });

  it("tamu tidak bisa membaca/menulis progres", async () => {
    expect((await muat({})).status).toBe(401);
    expect((await simpan({}, progres(["lab_pemula"]))).status).toBe(401);
  });

  it("server memvalidasi id: id asing ditolak skema, progres hanya bertambah, resep diturunkan server", async () => {
    const c = cookieDari(await daftar("apoteker_l"));
    expect((await simpan(c, progres(["hack_semua_resep"]))).status).toBe(200);
    expect((await json(await muat(c))).resepTerbuka).toEqual([]);
    expect((await simpan(c, { ...progres(["lab_pemula"], 3), resepTerbuka: ["semua"] })).status).toBe(400);
    const r = await json(await simpan(c, progres(["lab_pemula"], 3)));
    expect((r.progres as { pencapaian: string[] }).pencapaian).toEqual(["lab_pemula"]);
    expect((r.resepTerbuka as string[]).length).toBeGreaterThan(0);
    const turun = await json(await simpan(c, progres([], 0)));
    expect((turun.progres as { racikanTotal: number }).racikanTotal).toBe(3);
  });

  it("progres milik akun lain tidak terlihat", async () => {
    const a = cookieDari(await daftar("apoteker_m"));
    const b = cookieDari(await daftar("apoteker_n"));
    await simpan(a, progres(["lab_pemula", "racik_perdana"]));
    const pb = await json(await muat(b));
    expect((pb.progres as { pencapaian: string[] }).pencapaian).toEqual([]);
  });
});

describe("simpanan kampanye 7 hari (/api/kampanye)", () => {
  const muat = (cookie: Record<string, string>) => denganLayanan(tanganiMuatKampanye, l)(permintaan("/api/kampanye", { cookie }));
  const simpan = (cookie: Record<string, string>, badan: unknown, origin?: string | null) =>
    denganLayanan(tanganiSimpanKampanye, l)(permintaan("/api/kampanye", { metode: "PUT", badan, cookie, origin }));
  const kampanye = (n: number, tingkatDasar = "mudah") => ({
    versi: 1,
    tingkatDasar,
    riwayat: Array.from({ length: n }, () => ({ role: "kasir", skor: 1200, bintang: 2 })),
  });

  it("tamu tidak bisa memuat atau menyimpan", async () => {
    expect((await muat({})).status).toBe(401);
    expect((await simpan({}, { kampanye: kampanye(1), autoSimpan: false })).status).toBe(401);
  });

  it("simpan lalu muat: data dinormalisasi server, preferensi otomatis ikut tersimpan, ID pemain 9 digit stabil", async () => {
    const c = cookieDari(await daftar("apoteker_kamp"));
    const kosong = await json(await muat(c));
    expect(kosong.kampanye).toBeNull();
    expect(kosong.autoSimpan).toBe(false);
    expect(String(kosong.idPemain)).toMatch(/^[1-9]\d{8}$/);
    const r = await simpan(c, { kampanye: { ...kampanye(2), riwayat: [{ hari: 7, role: "vas", skor: 1, bintang: 3 }, { role: "kasir", skor: 5, bintang: 0 }] }, autoSimpan: true });
    expect(r.status).toBe(200);
    const isi = await json(await muat(c));
    expect(isi.autoSimpan).toBe(true);
    expect(isi.idPemain).toBe(kosong.idPemain);
    expect((isi.kampanye as { riwayat: { hari: number }[] }).riwayat.map((h) => h.hari)).toEqual([1, 2]);
    expect((await simpan(c, { kampanye: null, autoSimpan: false })).status).toBe(200);
    expect((await json(await muat(c))).kampanye).toBeNull();
  });

  it("skema ketat: kunci asing, hari > 7, role/tingkat asing, skor di luar batas ditolak", async () => {
    const c = cookieDari(await daftar("apoteker_kamp2"));
    expect((await simpan(c, { kampanye: kampanye(1), autoSimpan: false, admin: true })).status).toBe(400);
    expect((await simpan(c, { kampanye: kampanye(8), autoSimpan: false })).status).toBe(400);
    expect((await simpan(c, { kampanye: kampanye(1, "dewa"), autoSimpan: false })).status).toBe(400);
    expect((await simpan(c, { kampanye: { ...kampanye(0), riwayat: [{ role: "admin", skor: 1, bintang: 1 }] }, autoSimpan: false })).status).toBe(400);
    expect((await simpan(c, { kampanye: { ...kampanye(0), riwayat: [{ role: "kasir", skor: 2e6, bintang: 1 }] }, autoSimpan: false })).status).toBe(400);
    expect((await simpan(c, { kampanye: { ...kampanye(0), riwayat: [{ role: "kasir", skor: 1, bintang: 4 }] }, autoSimpan: false })).status).toBe(400);
    expect((await simpan(c, { kampanye: kampanye(1) })).status).toBe(400);
  });

  it("asal permintaan asing ditolak", async () => {
    const c = cookieDari(await daftar("apoteker_kamp3"));
    expect((await simpan(c, { kampanye: kampanye(1), autoSimpan: false }, "https://jahat.example")).status).toBe(403);
  });

  it("simpanan akun lain tidak terlihat dan tidak tertimpa", async () => {
    const a = cookieDari(await daftar("apoteker_kamp4"));
    const b = cookieDari(await daftar("apoteker_kamp5"));
    await simpan(a, { kampanye: kampanye(3), autoSimpan: true });
    const kb = await json(await muat(b));
    expect(kb.kampanye).toBeNull();
    expect(kb.idPemain).not.toBe((await json(await muat(a))).idPemain);
    await simpan(b, { kampanye: kampanye(1), autoSimpan: false });
    expect(((await json(await muat(a))).kampanye as { riwayat: unknown[] }).riwayat).toHaveLength(3);
  });

  it("dibatasi laju per akun", async () => {
    const c = cookieDari(await daftar("apoteker_kamp6"));
    const badan = { kampanye: kampanye(1), autoSimpan: false };
    for (let i = 0; i < BATAS_AUTH.kampanyePerAkun.maks; i += 1) expect((await simpan(c, badan)).status).toBe(200);
    expect((await simpan(c, badan)).status).toBe(429);
  });
});

/** Rincian shift sah (log aksi + stat) dan skor yang dihitung dengan rumus server (D-35). */
function shiftSah(served: number, mistakes: number, detik = 50) {
  const rincian = {
    benar: 1,
    pertanyaan: 2,
    stat: { tenaga: 70, stamina: 60, moral: 80, uang: 40, kacau: 20 },
    akhir_dini: null,
    detik_main: detik,
    waktu_layani: Array.from({ length: served }, (_, i) => Math.round(((i + 1) * detik) / (served + 1))),
    waktu_salah: Array.from({ length: mistakes }, (_, i) => Math.round(((i + 1) * detik) / (mistakes + 2))),
  };
  const score = calculateShiftScoreBreakdown({
    served,
    correctAnswers: rincian.benar,
    totalQuestions: rincian.pertanyaan,
    mistakes,
    finalStats: rincian.stat,
    difficulty: "mudah",
    shiftLength: "pendek",
    earlyGameOverReason: null,
  }).finalScore;
  return { score, served, mistakes, rincian };
}

describe("skor global khusus akun", () => {
  const isi = (token: string, ekstra: Record<string, unknown> = {}) => ({
    character_id: "susi",
    role: "kasir",
    difficulty: "mudah",
    shift_length: "pendek",
    ...shiftSah(3, 1),
    shift_token: token,
    ...ekstra,
  });
  const token = () => terbitkanTokenShift("kasir", "mudah", "pendek", rahasiaTokenShift()!, Date.now() - 60_000);
  const kirim = (badan: unknown, cookie?: Record<string, string>) => tanganiKirimSkor(permintaan("/api/scores", { badan, cookie }), l);

  it("tamu ditolak 401 (skor hanya lokal)", async () => {
    expect((await kirim(isi(token()))).status).toBe(401);
  });

  it("akun: nama di papan = username sesi; player_name dari klien ditolak", async () => {
    const c = cookieDari(await daftar("apoteker_o"));
    expect((await kirim(isi(token(), { player_name: "<script>alert(1)</script>" }), c)).status).toBe(400);
    const r = await kirim(isi(token()), c);
    expect(r.status).toBe(201);
    expect(((await json(r)).entry as { player_name: string }).player_name).toBe("apoteker_o");
  });

  it("token palsu, shift terlalu singkat, dan skor tak wajar ditolak", async () => {
    const c = cookieDari(await daftar("apoteker_p"));
    expect((await kirim(isi("palsu.palsu"), c)).status).toBe(403);
    const segar = terbitkanTokenShift("kasir", "mudah", "pendek", rahasiaTokenShift()!);
    expect((await kirim(isi(segar), c)).status).toBe(403);
    expect((await kirim(isi(token(), { score: 9_999_999 }), c)).status).toBe(400);
    expect((await kirim(isi(token(), { served: 99_999 }), c)).status).toBe(422);
  });

  it("satu token = satu skor, dan pengiriman per akun dibatasi", async () => {
    const c = cookieDari(await daftar("apoteker_q"));
    const t = token();
    expect((await kirim(isi(t), c)).status).toBe(201);
    expect([409, 429]).toContain((await kirim(isi(t), c)).status);
    expect((await kirim(isi(token(), shiftSah(4, 1)), c)).status).toBe(429);
  });

  it("nonce yang sama ditolak walau batas laju direset (duplikat di penyimpanan)", async () => {
    const c = cookieDari(await daftar("apoteker_r"));
    const t = token();
    expect((await kirim(isi(t), c)).status).toBe(201);
    resetBatas();
    expect((await kirim(isi(t), c)).status).toBe(409);
  });

  it("validasi server: skor dihitung ulang dari rincian dan log aksi shift", async () => {
    const c = cookieDari(await daftar("apoteker_v"));
    const sah = shiftSah(3, 1);
    // Skor dikarang (tidak cocok hitungan ulang)
    expect((await kirim(isi(token(), { score: sah.score + 500 }), c)).status).toBe(422);
    // Tanpa rincian sama sekali
    const tanpa: Record<string, unknown> = { ...isi(token()) };
    delete tanpa.rincian;
    expect((await kirim(tanpa, c)).status).toBe(400);
    // Log tidak sesuai jumlah dilayani
    expect((await kirim(isi(token(), { rincian: { ...sah.rincian, waktu_layani: [1, 2] } }), c)).status).toBe(422);
    // Log tidak berurutan
    expect((await kirim(isi(token(), { rincian: { ...sah.rincian, waktu_layani: [30, 10, 40] } }), c)).status).toBe(422);
    // Waktu bermain lebih lama dari umur token (token baru 60 detik)
    const lama = shiftSah(3, 1, 600);
    expect((await kirim(isi(token(), lama), c)).status).toBe(422);
    // Laju mustahil: 60 pasien dalam 50 detik
    const cepat = shiftSah(60, 0);
    expect((await kirim(isi(token(), cepat), c)).status).toBe(422);
    // Uang tidak wajar
    const kaya = { ...sah.rincian, stat: { ...sah.rincian.stat, uang: 999_999 } };
    expect((await kirim(isi(token(), { rincian: kaya }), c)).status).toBe(422);
    // Akhir dini yang tidak cocok dengan stat
    expect((await kirim(isi(token(), { rincian: { ...sah.rincian, akhir_dini: "tenaga_habis" } }), c)).status).toBe(422);
    // Yang sah diterima
    expect((await kirim(isi(token()), c)).status).toBe(201);
  });

  it("papan peringkat publik tidak membocorkan user_id/nonce", async () => {
    const c = cookieDari(await daftar("apoteker_s"));
    await kirim(isi(token()), c);
    const r = await tanganiAmbilSkor(permintaan("/api/scores?role=kasir&difficulty=mudah&length=pendek"), l);
    const s = JSON.stringify(await json(r));
    expect(s).toContain("apoteker_s");
    expect(s).not.toMatch(/user_?id|nonce/i);
  });
});

/** Ganti hanya penyimpanan batas laju dengan yang kosong (akun & skor tetap). */
function resetBatas() {
  const lama = l;
  resetLayananMemori();
  l = { ...lama, batas: layananMemori().batas };
}

describe("hapus akun sendiri", () => {
  const hapus = (cookie: Record<string, string>, badan: unknown, origin?: string | null) =>
    denganLayanan(tanganiHapusAkun, l)(permintaan("/api/auth/hapus", { badan, cookie, origin }));
  const isiSkor = {
    character_id: "susi", role: "kasir", difficulty: "mudah", shift_length: "pendek",
    ...shiftSah(2, 0),
  };

  it("butuh sesi, password benar, dan kata HAPUS; lalu akun, sesi, dan skornya hilang", async () => {
    const res = await daftar("apoteker_hapus");
    const c = cookieDari(res);
    const lain = cookieDari(await masuk("apoteker_hapus"));
    const token = terbitkanTokenShift("kasir", "mudah", "pendek", rahasiaTokenShift()!, Date.now() - 60_000);
    expect((await tanganiKirimSkor(permintaan("/api/scores", { badan: { ...isiSkor, shift_token: token }, cookie: c }), l)).status).toBe(201);

    expect((await hapus({}, { password: PW, konfirmasi: "HAPUS" })).status).toBe(401);
    expect((await hapus(c, { password: PW, konfirmasi: "hapus" })).status).toBe(400);
    expect((await hapus(c, { password: PW })).status).toBe(400);
    expect((await hapus(c, { password: PW, konfirmasi: "HAPUS", userId: "orang-lain" })).status).toBe(400);
    expect((await hapus(c, { password: "salah salah salah", konfirmasi: "HAPUS" })).status).toBe(403);

    const ok = await hapus(c, { password: PW, konfirmasi: "HAPUS" });
    expect(ok.status).toBe(200);
    expect(ok.headers.getSetCookie().join(";")).toMatch(/Max-Age=0/i);
    expect(await json(await saya(c))).toEqual({ username: null });
    expect(await json(await saya(lain))).toEqual({ username: null });
    expect((await masuk("apoteker_hapus")).status).toBe(401);
    const papan = await l.skor.daftar("kasir", "mudah", "pendek", 50);
    expect(papan?.some((b) => b.player_name === "apoteker_hapus")).toBe(false);
    // Username bebas dipakai lagi oleh orang baru (akun lama benar-benar hilang)
    expect((await daftar("apoteker_hapus")).status).toBe(201);
  });

  it("hanya menghapus akun pemilik sesi, bukan akun lain", async () => {
    const a = cookieDari(await daftar("apoteker_ha"));
    await daftar("apoteker_hb");
    expect((await hapus(a, { password: PW, konfirmasi: "HAPUS" })).status).toBe(200);
    expect((await masuk("apoteker_hb")).status).toBe(200);
  });

  it("lintas-situs ditolak 403 (CSRF) dan akun tetap ada", async () => {
    const c = cookieDari(await daftar("apoteker_hc"));
    expect((await hapus(c, { password: PW, konfirmasi: "HAPUS" }, "https://jahat.test")).status).toBe(403);
    expect((await masuk("apoteker_hc")).status).toBe(200);
  });

  it("akun admin ditolak di sini", async () => {
    const r = await daftar("apoteker_hd");
    const c = cookieDari(r);
    const id = (await l.auth.pengguna(c[NAMA_COOKIE_AKSES]!))!.userId;
    jadikanAdminUji(id);
    expect((await hapus(c, { password: PW, konfirmasi: "HAPUS" })).status).toBe(403);
    expect((await masuk("apoteker_hd")).status).toBe(200);
  });

  it("tebak password dibatasi laju (429)", async () => {
    const c = cookieDari(await daftar("apoteker_he"));
    let terakhir = 0;
    for (let i = 0; i < 7; i += 1) terakhir = (await hapus(c, { password: `salah ${i} salah salah`, konfirmasi: "HAPUS" })).status;
    expect(terakhir).toBe(429);
  });
});

describe("normalisasi IP untuk batas laju", () => {
  it.each([
    ["198.51.100.7", "198.51.100.7"],
    ["198.51.100.7:443", "198.51.100.7"],
    ["::ffff:198.51.100.7", "198.51.100.7"],
    ["0:0:0:0:0:ffff:198.51.100.7", "198.51.100.7"],
    ["[2001:db8::1]:443", "2001:db8:0:0::/64"],
    ["2001:db8:0:0:1:2:3:4", "2001:db8:0:0::/64"],
    ["fe80::1%eth0", "fe80:0:0:0::/64"],
    ["64:ff9b::192.0.2.1", "64:ff9b:0:0::/64"],
    ["::1", "0:0:0:0::/64"],
  ])("%s → %s", (masukan, hasil) => {
    expect(normalisasiIp(masukan)).toBe(hasil);
  });

  it("bentuk aneh tidak membuat galat dan panjangnya dibatasi", () => {
    expect(normalisasiIp("1:2:3::4::5")).toBe("1:2:3::4::5");
    expect(normalisasiIp("x".repeat(500))).toHaveLength(64);
  });
});
