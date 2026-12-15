/**
 * Tes keamanan mode admin dengan penyedia memori (logika rute sama dengan produksi).
 * Yang diuji: non-admin & tamu ditolak lewat API langsung, cookie mode admin palsu/diubah/kedaluwarsa/milik orang lain ditolak,
 * konfirmasi password dibatasi lajunya, asal permintaan diperiksa, akun diblokir tidak bisa masuk/bermain, log aksi tercatat.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  denganLayananAdmin,
  tanganiAuditAdmin,
  tanganiBlokirAkunAdmin,
  tanganiDaftarAkunAdmin,
  tanganiDaftarSkorAdmin,
  tanganiEksporSkorAdmin,
  tanganiGantiUsernameAdmin,
  tanganiHapusSkorAdmin,
  tanganiResetPasswordAdmin,
  tanganiKeluarAdmin,
  tanganiMasukAdmin,
  tanganiRingkasanAdmin,
  tanganiStatusAdmin,
} from "@/lib/admin/rute";
import {
  periksaTokenAdmin,
  rahasiaModeAdmin,
  terbitkanTokenAdmin,
} from "@/lib/admin/token-admin";
import {
  NAMA_COOKIE_ADMIN,
  NAMA_COOKIE_AKSES,
  UMUR_MODE_ADMIN_DETIK,
} from "@/lib/auth/konfigurasi";
import type { LayananAkun } from "@/lib/auth/penyedia";
import {
  jadikanAdminUji,
  layananMemori,
  resetLayananMemori,
} from "@/lib/auth/penyedia-memori";
import {
  denganLayanan,
  tanganiDaftar,
  tanganiMasuk,
  tanganiSaya,
} from "@/lib/auth/rute";
import { cookieDari, json, permintaan, type OpsiPermintaan } from "./bantu";

const PW = "frasa panjang sekali 42";
let l: LayananAkun;

type Kuki = Record<string, string>;

let nomorIp = 0;

async function daftar(username: string): Promise<{ kuki: Kuki; id: string }> {
  // Tiap akun uji dari IP berbeda supaya kuota akun baru per IP tidak ikut teruji di sini.
  nomorIp += 1;
  const ip = `10.9.${(nomorIp >> 8) & 255}.${nomorIp & 255}`;
  const res = await denganLayanan(
    tanganiDaftar,
    l,
  )(permintaan("/api/auth/register", { badan: { username, password: PW }, ip }));
  expect(res.status).toBe(201);
  const kuki = cookieDari(res);
  const u = await l.auth.pengguna(kuki[NAMA_COOKIE_AKSES]!);
  return { kuki, id: u!.userId };
}

async function bukaMode(
  kuki: Kuki,
  password = PW,
  ip?: string,
): Promise<Response> {
  return denganLayananAdmin(
    tanganiMasukAdmin,
    l,
  )(permintaan("/api/admin/masuk", { badan: { password }, cookie: kuki, ip }));
}

/** Admin yang sudah konfirmasi password: cookie sesi + cookie mode admin. */
async function adminAktif(username = "kepala_apotek") {
  const a = await daftar(username);
  jadikanAdminUji(a.id);
  const res = await bukaMode(a.kuki);
  expect(res.status).toBe(200);
  return { ...a, kuki: { ...a.kuki, ...cookieDari(res) } };
}

const RUTE_DATA = [
  {
    nama: "ringkasan",
    fn: tanganiRingkasanAdmin,
    jalur: "/api/admin/ringkasan",
  },
  { nama: "daftar akun", fn: tanganiDaftarAkunAdmin, jalur: "/api/admin/akun" },
  { nama: "daftar skor", fn: tanganiDaftarSkorAdmin, jalur: "/api/admin/skor" },
  { nama: "log", fn: tanganiAuditAdmin, jalur: "/api/admin/audit" },
  {
    nama: "blokir akun",
    fn: tanganiBlokirAkunAdmin,
    jalur: "/api/admin/akun",
    badan: { userId: "22222222-2222-4222-8222-222222222222", blokir: true },
  },
  {
    nama: "hapus skor",
    fn: tanganiHapusSkorAdmin,
    jalur: "/api/admin/skor",
    badan: { id: "22222222-2222-4222-8222-222222222222" },
  },
  {
    nama: "ganti username",
    fn: tanganiGantiUsernameAdmin,
    jalur: "/api/admin/akun/username",
    badan: { userId: "22222222-2222-4222-8222-222222222222", username: "nama_baru" },
  },
  {
    nama: "reset password",
    fn: tanganiResetPasswordAdmin,
    jalur: "/api/admin/akun/reset",
    badan: { userId: "22222222-2222-4222-8222-222222222222" },
  },
  { nama: "ekspor csv", fn: tanganiEksporSkorAdmin, jalur: "/api/admin/ekspor" },
] as const;

function panggil(
  r: (typeof RUTE_DATA)[number],
  kuki?: Kuki,
  o: OpsiPermintaan = {},
) {
  const badan = "badan" in r ? r.badan : undefined;
  return denganLayananAdmin(
    r.fn,
    l,
  )(permintaan(r.jalur, { badan, cookie: kuki, ...o }));
}

beforeEach(() => {
  resetLayananMemori();
  l = layananMemori();
});

describe("non-admin ditolak di server (API langsung)", () => {
  it("tamu tanpa sesi: semua rute admin 404 seragam", async () => {
    for (const r of [
      ...RUTE_DATA,
      { nama: "status", fn: tanganiStatusAdmin, jalur: "/api/admin/status" },
    ]) {
      const res = await panggil(r as (typeof RUTE_DATA)[number]);
      expect(res.status, r.nama).toBe(404);
      expect(res.headers.get("cache-control"), r.nama).toContain("no-store");
    }
  });

  it("pemain biasa yang masuk: status, konfirmasi password, dan semua data 404", async () => {
    const p = await daftar("pemain_biasa");
    expect(
      (
        await denganLayananAdmin(
          tanganiStatusAdmin,
          l,
        )(permintaan("/api/admin/status", { cookie: p.kuki }))
      ).status,
    ).toBe(404);
    // Password benar pun tidak membuka apa-apa: peran dicek dari database, bukan dari password.
    expect((await bukaMode(p.kuki)).status).toBe(404);
    for (const r of RUTE_DATA)
      expect((await panggil(r, p.kuki)).status, r.nama).toBe(404);
  });

  it("pemain biasa dengan cookie mode admin hasil curian/tempelan admin tetap 404", async () => {
    const admin = await adminAktif();
    const p = await daftar("penyusup");
    const tempel = {
      ...p.kuki,
      [NAMA_COOKIE_ADMIN]: admin.kuki[NAMA_COOKIE_ADMIN]!,
    };
    for (const r of RUTE_DATA)
      expect((await panggil(r, tempel)).status, r.nama).toBe(404);
  });

  it("menyunting badan/kueri (mis. field admin:true, role) tidak berpengaruh", async () => {
    const p = await daftar("pemain_licik");
    const res = await denganLayananAdmin(
      tanganiMasukAdmin,
      l,
    )(
      permintaan("/api/admin/masuk", {
        badan: { password: PW, admin: true, role: "admin" },
        cookie: p.kuki,
      }),
    );
    expect(res.status).toBe(404);
    const r2 = await denganLayananAdmin(
      tanganiRingkasanAdmin,
      l,
    )(
      permintaan("/api/admin/ringkasan?admin=1&role=admin", {
        cookie: { ...p.kuki, omz_admin: "1", is_admin: "true" },
      }),
    );
    expect(r2.status).toBe(404);
  });

  it("cookie sesi palsu/diubah ditolak", async () => {
    const admin = await adminAktif();
    const diubah: Kuki = {
      ...admin.kuki,
      [NAMA_COOKIE_AKSES]: admin.kuki[NAMA_COOKIE_AKSES]!.slice(0, -2) + "xx",
    };
    // Cookie segar juga diubah agar tidak ada jalur penyegaran sah.
    for (const k of Object.keys(diubah))
      if (k !== NAMA_COOKIE_ADMIN) diubah[k] = `${diubah[k]}zz`;
    for (const r of RUTE_DATA)
      expect((await panggil(r, diubah)).status, r.nama).toBe(404);
  });
});

describe("admin: konfirmasi password & cookie mode admin", () => {
  it("admin tanpa konfirmasi password: status terlihat, data minta password (401)", async () => {
    const a = await daftar("admin_baru");
    jadikanAdminUji(a.id);
    const st = await denganLayananAdmin(
      tanganiStatusAdmin,
      l,
    )(permintaan("/api/admin/status", { cookie: a.kuki }));
    expect(st.status).toBe(200);
    expect(await json(st)).toEqual({
      admin: true,
      username: "admin_baru",
      modeAktif: false,
    });
    for (const r of RUTE_DATA) {
      const res = await panggil(r, a.kuki);
      expect(res.status, r.nama).toBe(401);
      expect((await json(res)).perluPassword).toBe(true);
    }
  });

  it("password salah ditolak; cookie mode admin HttpOnly, Secure, SameSite=Strict, umur 30 menit", async () => {
    const a = await daftar("admin_dua");
    jadikanAdminUji(a.id);
    const salah = await bukaMode(a.kuki, "bukan password yang benar");
    expect(salah.status).toBe(401);
    expect(
      salah.headers.getSetCookie().some((c) => c.startsWith(NAMA_COOKIE_ADMIN)),
    ).toBe(false);
    const res = await bukaMode(a.kuki);
    expect(res.status).toBe(200);
    const baris = res.headers
      .getSetCookie()
      .find((c) => c.startsWith(`${NAMA_COOKIE_ADMIN}=`))!;
    expect(baris).toMatch(/HttpOnly/i);
    expect(baris).toMatch(/Secure/i);
    expect(baris).toMatch(/SameSite=strict/i);
    expect(baris).toMatch(new RegExp(`Max-Age=${UMUR_MODE_ADMIN_DETIK}`));
    expect(JSON.stringify(await json(res))).not.toContain(PW);
  });

  it("batas laju konfirmasi password: 5 gagal → 429, password benar pun ditolak sampai jendela habis", async () => {
    const a = await daftar("admin_tiga");
    jadikanAdminUji(a.id);
    for (let i = 0; i < 5; i++)
      expect((await bukaMode(a.kuki, `salah-${i}-panjang`)).status).toBe(401);
    const terkunci = await bukaMode(a.kuki);
    expect(terkunci.status).toBe(429);
    expect(Number(terkunci.headers.get("retry-after"))).toBeGreaterThan(0);
  });

  it("batas laju per IP untuk konfirmasi password", async () => {
    const a = await daftar("admin_empat");
    jadikanAdminUji(a.id);
    let terakhir = 0;
    for (let i = 0; i < 25; i++)
      terakhir = (await bukaMode(a.kuki, `salah-${i}-panjang`, "10.9.9.9"))
        .status;
    expect(terakhir).toBe(429);
  });

  it("cookie mode admin diubah/dipalsukan/kedaluwarsa/milik admin lain ditolak", async () => {
    const a = await adminAktif("admin_lima");
    const b = await adminAktif("admin_enam");
    const asli = a.kuki[NAMA_COOKIE_ADMIN]!;
    const rahasia = rahasiaModeAdmin()!;
    const [id, exp, nonce] = asli.split(".");
    const varian: Record<string, string> = {
      "tanda tangan diubah": `${asli.slice(0, -3)}AAA`,
      "masa berlaku diperpanjang": `${id}.${Number(exp) + 99999}.${nonce}.${asli.split(".")[3]}`,
      "ditandatangani kunci lain": terbitkanTokenAdmin(
        a.id,
        "kunci-penyerang-yang-ditebak",
      ),
      kedaluwarsa: terbitkanTokenAdmin(
        a.id,
        rahasia,
        Date.now() - (UMUR_MODE_ADMIN_DETIK + 60) * 1000,
      ),
      "milik admin lain": b.kuki[NAMA_COOKIE_ADMIN]!,
      kosong: "",
      sampah: "a.b.c.d.e",
    };
    for (const [nama, nilai] of Object.entries(varian)) {
      const res = await panggil(RUTE_DATA[0], {
        ...a.kuki,
        [NAMA_COOKIE_ADMIN]: nilai,
      });
      expect(res.status, nama).toBe(401);
    }
    expect((await panggil(RUTE_DATA[0], a.kuki)).status).toBe(200);
  });

  it("verifikasi token: masa depan terlalu jauh ditolak, token sah diterima", () => {
    const r = "rahasia-uji";
    expect(periksaTokenAdmin(terbitkanTokenAdmin("u1", r), "u1", r)).toBe(true);
    expect(
      periksaTokenAdmin(
        terbitkanTokenAdmin("u1", r, Date.now() + 3600_000),
        "u1",
        r,
      ),
    ).toBe(false);
    expect(periksaTokenAdmin(terbitkanTokenAdmin("u1", r), "u2", r)).toBe(
      false,
    );
  });

  it("mode admin berakhir setelah 30 menit", async () => {
    const a = await adminAktif("admin_tujuh");
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(Date.now() + (UMUR_MODE_ADMIN_DETIK + 5) * 1000);
      const res = await panggil(RUTE_DATA[0], a.kuki);
      // Sesi login uji juga bisa kedaluwarsa; yang penting data tidak terbuka.
      expect([401, 404]).toContain(res.status);
    } finally {
      vi.useRealTimers();
    }
  });

  it("peran dicabut di database → akses langsung hilang walau cookie mode admin masih berlaku", async () => {
    const a = await adminAktif("admin_delapan");
    (l.admin as unknown as { admin: Set<string> }).admin.delete(a.id);
    expect((await panggil(RUTE_DATA[0], a.kuki)).status).toBe(404);
  });

  it("kunci mode admin menghapus cookie", async () => {
    const res = await denganLayananAdmin(
      tanganiKeluarAdmin,
      l,
    )(permintaan("/api/admin/keluar", { badan: {} }));
    expect(res.status).toBe(200);
    expect(
      res.headers
        .getSetCookie()
        .find((c) => c.startsWith(`${NAMA_COOKIE_ADMIN}=`)),
    ).toMatch(/Max-Age=0/);
  });
});

describe("CSRF & validasi input", () => {
  it("asal lain atau tanpa asal ditolak, juga untuk GET", async () => {
    const a = await adminAktif();
    for (const r of RUTE_DATA) {
      // POST ditolak lebih awal saat membaca badan (403), GET oleh penjaga admin (404): keduanya tanpa data.
      expect([403, 404], r.nama).toContain(
        (await panggil(r, a.kuki, { origin: "https://jahat.example" })).status,
      );
      expect([403, 404], r.nama).toContain(
        (await panggil(r, a.kuki, { origin: null })).status,
      );
    }
    expect((await bukaMode({ ...a.kuki }, PW)).status).toBe(200);
  });

  it("parameter tidak valid → 400 (injeksi pola cari, id bukan UUID, filter asing)", async () => {
    const a = await adminAktif();
    const get = (jalur: string, fn: typeof tanganiDaftarAkunAdmin) =>
      denganLayananAdmin(fn, l)(permintaan(jalur, { cookie: a.kuki }));
    expect(
      (await get("/api/admin/akun?cari=%25' or 1=1", tanganiDaftarAkunAdmin))
        .status,
    ).toBe(400);
    expect(
      (await get("/api/admin/skor?role=admin", tanganiDaftarSkorAdmin)).status,
    ).toBe(400);
    expect(
      (await get("/api/admin/skor?urut=acak", tanganiDaftarSkorAdmin)).status,
    ).toBe(400);
    const post = (fn: typeof tanganiBlokirAkunAdmin, badan: unknown) =>
      denganLayananAdmin(
        fn,
        l,
      )(permintaan("/api/admin/akun", { badan, cookie: a.kuki }));
    expect(
      (await post(tanganiBlokirAkunAdmin, { userId: "1 or 1=1", blokir: true }))
        .status,
    ).toBe(400);
    expect(
      (
        await post(tanganiBlokirAkunAdmin, {
          userId: a.id,
          blokir: true,
          tambahan: 1,
        })
      ).status,
    ).toBe(400);
    expect((await post(tanganiHapusSkorAdmin, { id: "../../" })).status).toBe(
      400,
    );
  });
});

describe("aksi admin", () => {
  it("blokir akun: sesi pemain langsung tidak berlaku, tidak bisa masuk, buka blokir memulihkan; log tercatat", async () => {
    const a = await adminAktif();
    const p = await daftar("pemain_nakal");
    const blokir = await denganLayananAdmin(
      tanganiBlokirAkunAdmin,
      l,
    )(
      permintaan("/api/admin/akun", {
        badan: { userId: p.id, blokir: true },
        cookie: a.kuki,
      }),
    );
    expect(blokir.status).toBe(200);
    expect(
      await json(
        await denganLayanan(
          tanganiSaya,
          l,
        )(permintaan("/api/auth/me", { cookie: p.kuki })),
      ),
    ).toEqual({ username: null });
    const masuk = await denganLayanan(
      tanganiMasuk,
      l,
    )(
      permintaan("/api/auth/login", {
        badan: { username: "pemain_nakal", password: PW },
      }),
    );
    expect([401, 403]).toContain(masuk.status);
    expect(masuk.headers.getSetCookie()).toHaveLength(0);

    await denganLayananAdmin(
      tanganiBlokirAkunAdmin,
      l,
    )(
      permintaan("/api/admin/akun", {
        badan: { userId: p.id, blokir: false },
        cookie: a.kuki,
      }),
    );
    const lagi = await denganLayanan(
      tanganiMasuk,
      l,
    )(
      permintaan("/api/auth/login", {
        badan: { username: "pemain_nakal", password: PW },
      }),
    );
    expect(lagi.status).toBe(200);

    const log = await json(
      await denganLayananAdmin(
        tanganiAuditAdmin,
        l,
      )(permintaan("/api/admin/audit", { cookie: a.kuki })),
    );
    const aksi = (log.baris as { aksi: string }[]).map((b) => b.aksi);
    expect(aksi).toEqual(
      expect.arrayContaining([
        "masuk_admin",
        "blokir_akun",
        "buka_blokir_akun",
      ]),
    );
  });

  it("tidak bisa memblokir diri sendiri atau admin lain", async () => {
    const a = await adminAktif("admin_satu");
    const b = await adminAktif("admin_lain");
    const blok = (userId: string) =>
      denganLayananAdmin(
        tanganiBlokirAkunAdmin,
        l,
      )(
        permintaan("/api/admin/akun", {
          badan: { userId, blokir: true },
          cookie: a.kuki,
        }),
      );
    expect((await blok(a.id)).status).toBe(422);
    expect((await blok(b.id)).status).toBe(409);
  });

  it("hapus skor: skor hilang dari daftar, id tak dikenal 404, log tercatat", async () => {
    const a = await adminAktif();
    const p = await daftar("pemain_skor");
    const simpan = await l.skor.simpan({
      userId: p.id,
      username: "pemain_skor",
      characterId: "susi",
      role: "kasir",
      difficulty: "mudah",
      shiftLength: "pendek",
      score: 999,
      served: 3,
      mistakes: 0,
      shiftNonce: "nonce-uji-hapus",
    });
    expect(simpan.ok).toBe(true);
    const id = simpan.ok ? simpan.entry.id : "";
    const daftarSkor = async () =>
      (await json(
        await denganLayananAdmin(
          tanganiDaftarSkorAdmin,
          l,
        )(permintaan("/api/admin/skor?urut=tertinggi", { cookie: a.kuki })),
      )) as {
        baris: { id: string; pemilik: string | null }[];
      };
    const sebelum = await daftarSkor();
    expect(sebelum.baris.find((b) => b.id === id)?.pemilik).toBe("pemain_skor");
    expect(JSON.stringify(sebelum)).not.toMatch(/nonce|user_id|userId/);
    const hapus = (x: string) =>
      denganLayananAdmin(
        tanganiHapusSkorAdmin,
        l,
      )(permintaan("/api/admin/skor", { badan: { id: x }, cookie: a.kuki }));
    expect((await hapus(id)).status).toBe(200);
    expect((await daftarSkor()).baris.find((b) => b.id === id)).toBeUndefined();
    expect((await hapus(id)).status).toBe(404);
  });

  it("daftar akun tidak membocorkan password, hash, atau token", async () => {
    const a = await adminAktif();
    await daftar("pemain_x");
    const res = await denganLayananAdmin(
      tanganiDaftarAkunAdmin,
      l,
    )(permintaan("/api/admin/akun?cari=pemain", { cookie: a.kuki }));
    const teks = JSON.stringify(await json(res));
    expect(teks).toContain("pemain_x");
    expect(teks).not.toContain(PW);
    expect(teks).not.toMatch(/hash|salt|token|akses|segar|password/i);
  });

  it("batas laju aksi admin per akun", async () => {
    const a = await adminAktif();
    let terakhir = 0;
    for (let i = 0; i < 130; i++)
      terakhir = (await panggil(RUTE_DATA[0], a.kuki)).status;
    expect(terakhir).toBe(429);
  });
});

describe("admin lanjutan: ganti username, reset password, ekspor CSV", () => {
  const panggilAksi = (fn: typeof tanganiGantiUsernameAdmin, jalur: string, kuki: Kuki, badan?: unknown) =>
    denganLayananAdmin(fn, l)(permintaan(jalur, { badan, cookie: kuki }));
  const masukSebagai = (username: string, password = PW) =>
    denganLayanan(tanganiMasuk, l)(permintaan("/api/auth/login", { badan: { username, password } }));

  it("ganti username: pemain masuk dengan nama baru, nama lama tidak berlaku, log tercatat", async () => {
    const admin = await adminAktif();
    const p = await daftar("nama_kasar");
    const res = await panggilAksi(tanganiGantiUsernameAdmin, "/api/admin/akun/username", admin.kuki, { userId: p.id, username: "Pemain_Rapi" });
    expect(res.status).toBe(200);
    expect(await json(res)).toEqual({ ok: true, username: "pemain_rapi" });
    expect((await masukSebagai("nama_kasar")).status).toBe(401);
    expect((await masukSebagai("pemain_rapi")).status).toBe(200);
    expect(await json(await denganLayanan(tanganiSaya, l)(permintaan("/api/auth/me", { cookie: p.kuki })))).toEqual({ username: "pemain_rapi" });
    const log = await l.admin.daftarAudit(10);
    expect(log.some((b) => b.aksi === "ganti_username" && b.target === p.id)).toBe(true);
  });

  it("ganti username menolak nama tidak sah, nama terpakai, diri sendiri, dan akun admin", async () => {
    const admin = await adminAktif();
    const p = await daftar("pemain_satu");
    await daftar("pemain_dua");
    const lain = await daftar("admin_lain");
    jadikanAdminUji(lain.id);
    const g = (badan: unknown) => panggilAksi(tanganiGantiUsernameAdmin, "/api/admin/akun/username", admin.kuki, badan);
    expect((await g({ userId: p.id, username: "a" })).status).toBe(422);
    expect((await g({ userId: p.id, username: "<script>" })).status).toBe(422);
    expect((await g({ userId: p.id, username: "admin" })).status).toBe(422);
    expect((await g({ userId: p.id, username: "pemain_dua" })).status).toBe(409);
    expect((await g({ userId: admin.id, username: "nama_baru" })).status).toBe(422);
    expect((await g({ userId: lain.id, username: "nama_baru" })).status).toBe(409);
    expect((await g({ userId: p.id, username: "nama_baru", admin: true })).status).toBe(400);
    expect((await masukSebagai("pemain_satu")).status).toBe(200);
  });

  it("reset password: sandi sementara acak sekali tampil, sesi lama & password lama mati, tidak tercatat di log", async () => {
    const admin = await adminAktif();
    const p = await daftar("lupa_sandi");
    const res = await panggilAksi(tanganiResetPasswordAdmin, "/api/admin/akun/reset", admin.kuki, { userId: p.id });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const { passwordSementara } = (await json(res)) as { passwordSementara: string };
    expect(passwordSementara.length).toBeGreaterThanOrEqual(20);
    expect(await json(await denganLayanan(tanganiSaya, l)(permintaan("/api/auth/me", { cookie: p.kuki })))).toEqual({ username: null });
    expect((await masukSebagai("lupa_sandi")).status).toBe(401);
    expect((await masukSebagai("lupa_sandi", passwordSementara)).status).toBe(200);
    const kedua = (await json(await panggilAksi(tanganiResetPasswordAdmin, "/api/admin/akun/reset", admin.kuki, { userId: p.id }))) as { passwordSementara: string };
    expect(kedua.passwordSementara).not.toBe(passwordSementara);
    const log = JSON.stringify(await l.admin.daftarAudit(20));
    expect(log).toContain("reset_password");
    expect(log).not.toContain(passwordSementara);
  });

  it("reset password menolak diri sendiri dan akun admin lain", async () => {
    const admin = await adminAktif();
    const lain = await daftar("admin_dua");
    jadikanAdminUji(lain.id);
    expect((await panggilAksi(tanganiResetPasswordAdmin, "/api/admin/akun/reset", admin.kuki, { userId: admin.id })).status).toBe(422);
    expect((await panggilAksi(tanganiResetPasswordAdmin, "/api/admin/akun/reset", admin.kuki, { userId: lain.id })).status).toBe(409);
    expect((await masukSebagai("admin_dua")).status).toBe(200);
  });

  it("ekspor CSV: unduhan no-store, sel rumus dinetralkan, batas laju, log tercatat", async () => {
    const admin = await adminAktif();
    // Nama di papan selalu username (huruf kecil/angka/_), jadi sisipkan baris jahat langsung ke penyimpanan memori.
    const skor = l.skor as unknown as { baris: Record<string, unknown>[] };
    skor.baris.push({
      id: "33333333-3333-4333-8333-333333333333",
      player_name: '=HYPERLINK("http://jahat.test","klik")',
      character_id: "susi",
      role: "kasir",
      difficulty: "mudah",
      shift_length: "pendek",
      score: 10,
      served: 1,
      mistakes: 0,
      created_at: new Date().toISOString(),
      userId: "tanpa-akun",
      nonce: "n1",
    });
    const res = await panggilAksi(tanganiEksporSkorAdmin, "/api/admin/ekspor", admin.kuki);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("content-disposition")).toContain("attachment");
    const teks = await res.text();
    expect(teks).toContain(`"'=HYPERLINK(""http://jahat.test"",""klik"")"`);
    expect(teks).not.toMatch(/(^|,)"=/m);
    expect((await l.admin.daftarAudit(10)).some((b) => b.aksi === "ekspor_csv")).toBe(true);
    let terakhir = 0;
    for (let i = 0; i < 12; i += 1) terakhir = (await panggilAksi(tanganiEksporSkorAdmin, "/api/admin/ekspor", admin.kuki)).status;
    expect(terakhir).toBe(429);
  });
});
