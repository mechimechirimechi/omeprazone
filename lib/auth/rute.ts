/**
 * Logika rute akun (khusus server). Berkas `app/api/auth/*` dan `app/api/progress` hanya meneruskan ke sini,
 * sehingga tes keamanan bisa memanggil fungsi yang sama dengan penyedia memori.
 *
 * Prinsip: jawaban login seragam ("Username atau password salah."), batas laju disimpan di Supabase
 * (bukan memori serverless), gagal-tertutup bila penyimpanan batas laju tidak tersedia,
 * sesi baru setiap login (sesi lama dicabut), cookie HttpOnly, semua jawaban no-store.
 */
import type { NextRequest } from "next/server";
import { normalisasiKampanye } from "@/lib/game/kampanye";
import { gabungProgres, normalisasiProgres, resepTerbuka } from "@/lib/game/resep-progress";
import { ambilTeks, formatTeks } from "@/lib/teks";
import {
  type AlasanPassword,
  type AlasanUsername,
  normalisasiUsername,
  validasiPassword,
  validasiUsername,
} from "./aturan";
import { asalSama, bacaJsonAman, galat, hashKunci, ipKlien, jawabJson } from "./http";
import { BATAS_AUTH, NAMA_COOKIE_AKSES } from "./konfigurasi";
import { ambilLayananAkun } from "./layanan";
import type { LayananAkun } from "./penyedia";
import { idPemainDari } from "./id-pemain";
import { skemaGantiPassword, skemaHapusAkun, skemaKampanye, skemaKredensial, skemaProgres } from "./skema";
import { ambilSesi, hapusCookieSesi, pasangCookieSesi } from "./sesi";
import { headerTunggu, teksTunggu } from "./tunggu";

const T = () => ambilTeks().akun;

function pesanUsername(a: AlasanUsername): string {
  const g = T().galat;
  return {
    kosong: g.usernameKosong,
    pendek: g.usernamePendek,
    panjang: g.usernamePanjang,
    karakter: g.usernameKarakter,
    cadangan: g.usernameCadangan,
    terlarang: g.usernameTerlarang,
  }[a];
}

function pesanPassword(a: AlasanPassword): string {
  const g = T().galat;
  return {
    pendek: g.passwordPendek,
    panjang: g.passwordPanjang,
    umum: g.passwordUmum,
    sama_username: g.passwordSamaUsername,
    lemah: g.passwordLemah,
  }[a];
}

function terlaluBanyak(detik: number, pesan: string = T().galat.terlaluBanyak) {
  return galat(formatTeks(pesan, { waktu: teksTunggu(detik) }), 429, headerTunggu(detik));
}

const belumTersedia = () => galat(T().galat.belumTersedia, 503);
const layananSibuk = () => galat(T().galat.layananSibuk, 503);

type Tangani = (req: NextRequest, layanan: LayananAkun) => Promise<Response>;

/** Bungkus: layanan tersedia? galat tak terduga → 503 tanpa membocorkan detail. */
export function denganLayanan(fn: Tangani, layanan?: LayananAkun | null) {
  return async (req: NextRequest): Promise<Response> => {
    const l = layanan === undefined ? ambilLayananAkun() : layanan;
    if (!l) return belumTersedia();
    try {
      return await fn(req, l);
    } catch {
      return layananSibuk();
    }
  };
}

export const tanganiDaftar: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const p = skemaKredensial.safeParse(badan.data);
  if (!p.success) return galat(T().galat.permintaan, 400);

  const ip = hashKunci(ipKlien(req));
  const b = BATAS_AUTH;
  // 1) Semua percobaan daftar dari IP ini (termasuk yang salah isi) dibatasi longgar.
  const tungguIp = await l.batas.periksa(`daftar:ip:${ip}`, b.daftarPerIp.jendelaDetik, b.daftarPerIp.maks, true);
  if (tungguIp > 0) return terlaluBanyak(tungguIp);

  const u = validasiUsername(p.data.username);
  if (!u.ok) return galat(pesanUsername(u.alasan), 422);
  const pw = validasiPassword(p.data.password, u.username);
  if (!pw.ok) return galat(pesanPassword(pw.alasan), 422);
  // Username terpakai ditolak sebelum kuota akun baru dipotong, supaya salah pilih nama tidak menghabiskan kuota.
  if (await l.auth.usernameAda(u.username)) return galat(T().galat.usernameDipakai, 409);

  // 2) Kuota akun baru dipotong SEBELUM akun dibuat (atomik di penyimpanan batas laju),
  //    jadi banyak permintaan serentak dari satu IP tidak bisa lolos bersamaan.
  const tungguAkunJam = await l.batas.periksa(`akunbaru:ip:${ip}`, b.akunBaruPerIp.jendelaDetik, b.akunBaruPerIp.maks, true);
  if (tungguAkunJam > 0) return terlaluBanyak(tungguAkunJam, T().galat.akunBaruTerlaluBanyak);
  const tungguAkunHari = await l.batas.periksa(`akunbaru:ip-hari:${ip}`, b.akunBaruPerIpHarian.jendelaDetik, b.akunBaruPerIpHarian.maks, true);
  if (tungguAkunHari > 0) return terlaluBanyak(tungguAkunHari, T().galat.akunBaruTerlaluBanyak);
  const tungguGlobal = await l.batas.periksa("akunbaru:global", b.akunBaruGlobal.jendelaDetik, b.akunBaruGlobal.maks, true);
  if (tungguGlobal > 0) return terlaluBanyak(tungguGlobal, T().galat.pendaftaranRamai);

  const hasil = await l.auth.daftar(u.username, p.data.password);
  if (!hasil.ok) {
    return hasil.alasan === "username_dipakai" ? galat(T().galat.usernameDipakai, 409) : layananSibuk();
  }
  const sesi = await l.auth.masuk(u.username, p.data.password);
  if (!sesi) return layananSibuk();
  const res = jawabJson({ username: u.username }, 201);
  pasangCookieSesi(res, sesi);
  return res;
};

export const tanganiMasuk: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const p = skemaKredensial.safeParse(badan.data);
  if (!p.success) return galat(T().galat.kredensial, 401);

  const username = normalisasiUsername(p.data.username).slice(0, 40);
  const kunciIp = `masuk:ip:${hashKunci(ipKlien(req))}`;
  const kunciUser = `masuk:user:${hashKunci(username)}`;
  const kunciUserHari = `masuk:user-hari:${hashKunci(username)}`;
  const gu = BATAS_AUTH.gagalPerUsername;
  const guh = BATAS_AUTH.gagalPerUsernameHarian;

  const tungguIp = await l.batas.periksa(kunciIp, BATAS_AUTH.loginPerIp.jendelaDetik, BATAS_AUTH.loginPerIp.maks, true);
  if (tungguIp > 0) return terlaluBanyak(tungguIp);
  const tungguUser = await l.batas.periksa(kunciUser, gu.jendelaDetik, gu.maks, false);
  if (tungguUser > 0) return terlaluBanyak(tungguUser);
  const tungguUserHari = await l.batas.periksa(kunciUserHari, guh.jendelaDetik, guh.maks, false);
  if (tungguUserHari > 0) return terlaluBanyak(tungguUserHari);

  // Username yang formatnya mustahil tetap melewati jalur yang sama (tanpa pesan berbeda).
  const sesi = validasiUsername(username).ok ? await l.auth.masuk(username, p.data.password) : null;
  if (!sesi) {
    await l.batas.periksa(kunciUser, gu.jendelaDetik, gu.maks, true);
    await l.batas.periksa(kunciUserHari, guh.jendelaDetik, guh.maks, true);
    return galat(T().galat.kredensial, 401);
  }
  await l.batas.reset(kunciUser);
  await l.batas.reset(kunciUserHari);
  if (await l.admin.diblokir(sesi.userId)) {
    await l.auth.keluar(sesi.akses, "lokal").catch(() => {});
    return galat(T().galat.akunDiblokir, 403);
  }

  // Sesi baru setiap login: cabut sesi lama yang mungkin masih ada di cookie (cegah fiksasi sesi).
  const lama = req.cookies.get(NAMA_COOKIE_AKSES)?.value;
  if (lama && lama !== sesi.akses) await l.auth.keluar(lama, "lokal").catch(() => {});

  const res = jawabJson({ username });
  pasangCookieSesi(res, sesi);
  return res;
};

export const tanganiKeluar: Tangani = async (req, l) => {
  if (!asalSama(req)) return galat(T().galat.permintaan, 403);
  const akses = req.cookies.get(NAMA_COOKIE_AKSES)?.value;
  if (akses) await l.auth.keluar(akses, "lokal").catch(() => {});
  const res = jawabJson({ ok: true });
  hapusCookieSesi(res);
  return res;
};

export const tanganiSaya: Tangani = async (req, l) => {
  const sesi = await ambilSesi(req, l);
  if (!sesi) {
    const res = jawabJson({ username: null });
    hapusCookieSesi(res);
    return res;
  }
  const username = await l.auth.usernameDari(sesi.userId);
  const res = jawabJson({ username });
  if (sesi.sesiBaru) pasangCookieSesi(res, sesi.sesiBaru);
  return res;
};

export const tanganiGantiPassword: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const sesi = await ambilSesi(req, l);
  if (!sesi) return galat(T().galat.perluMasuk, 401);
  const p = skemaGantiPassword.safeParse(badan.data);
  if (!p.success) return galat(T().galat.permintaan, 400);

  const kunci = `ganti:user:${hashKunci(sesi.userId)}`;
  const tunggu = await l.batas.periksa(kunci, BATAS_AUTH.gantiPasswordPerAkun.jendelaDetik, BATAS_AUTH.gantiPasswordPerAkun.maks, true);
  if (tunggu > 0) return terlaluBanyak(tunggu);

  const username = await l.auth.usernameDari(sesi.userId);
  if (!username) return galat(T().galat.perluMasuk, 401);
  const cek = await l.auth.masuk(username, p.data.passwordLama);
  if (!cek) return galat(T().galat.passwordLamaSalah, 403);
  await l.auth.keluar(cek.akses, "lokal").catch(() => {});

  const pw = validasiPassword(p.data.passwordBaru, username);
  if (!pw.ok) return galat(pesanPassword(pw.alasan), 422);
  if (!(await l.auth.gantiPassword(sesi.userId, p.data.passwordBaru))) return layananSibuk();

  // Cabut semua sesi lama, lalu terbitkan sesi baru untuk perangkat ini.
  await l.auth.keluar(sesi.akses, "global").catch(() => {});
  const baru = await l.auth.masuk(username, p.data.passwordBaru);
  const res = jawabJson({ ok: true });
  if (baru) pasangCookieSesi(res, baru);
  else hapusCookieSesi(res);
  return res;
};

/**
 * Pemilik menghapus akunnya sendiri: wajib sesi + password saat ini + konfirmasi "HAPUS".
 * Skor milik akun ikut dihapus; profil & progres ikut lewat cascade. Akun admin ditolak di sini
 * (supaya tidak ada admin yang terhapus tanpa sengaja; cabut perannya lewat SQL dulu).
 */
export const tanganiHapusAkun: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const sesi = await ambilSesi(req, l);
  if (!sesi) return galat(T().galat.perluMasuk, 401);
  const p = skemaHapusAkun.safeParse(badan.data);
  if (!p.success) return galat(T().galat.konfirmasiHapus, 400);

  const kunci = `hapus:user:${hashKunci(sesi.userId)}`;
  const tunggu = await l.batas.periksa(kunci, BATAS_AUTH.hapusAkunPerAkun.jendelaDetik, BATAS_AUTH.hapusAkunPerAkun.maks, true);
  if (tunggu > 0) return terlaluBanyak(tunggu);

  const username = await l.auth.usernameDari(sesi.userId);
  if (!username) return galat(T().galat.perluMasuk, 401);
  const cek = await l.auth.masuk(username, p.data.password);
  if (!cek) return galat(T().galat.passwordSalah, 403);
  await l.auth.keluar(cek.akses, "lokal").catch(() => {});
  if (cek.userId !== sesi.userId) return galat(T().galat.perluMasuk, 401);
  if (await l.admin.adalahAdmin(sesi.userId)) return galat(T().galat.adminTakBisaHapus, 403);

  await l.auth.keluar(sesi.akses, "global").catch(() => {});
  if (!(await l.skor.hapusMilik(sesi.userId))) return layananSibuk();
  if (!(await l.auth.hapusAkun(sesi.userId))) return layananSibuk();
  const res = jawabJson({ ok: true });
  hapusCookieSesi(res);
  return res;
};

export const tanganiMuatProgres: Tangani = async (req, l) => {
  const sesi = await ambilSesi(req, l);
  if (!sesi) return galat(T().galat.perluMasuk, 401);
  const progres = normalisasiProgres(await l.auth.muatProgres(sesi.userId));
  const res = jawabJson({ progres, resepTerbuka: resepTerbuka(progres) });
  if (sesi.sesiBaru) pasangCookieSesi(res, sesi.sesiBaru);
  return res;
};

export const tanganiSimpanProgres: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const sesi = await ambilSesi(req, l);
  if (!sesi) return galat(T().galat.perluMasuk, 401);
  const p = skemaProgres.safeParse(badan.data);
  if (!p.success) return galat(T().galat.permintaan, 400);

  const tunggu = await l.batas.periksa(`progres:user:${hashKunci(sesi.userId)}`, BATAS_AUTH.progresPerAkun.jendelaDetik, BATAS_AUTH.progresPerAkun.maks, true);
  if (tunggu > 0) return terlaluBanyak(tunggu);

  // Server memvalidasi id pencapaian/resep; id asing dibuang. Progres hanya bisa bertambah (digabung dengan yang tersimpan).
  const tersimpan = normalisasiProgres(await l.auth.muatProgres(sesi.userId));
  const gabung = gabungProgres(tersimpan, normalisasiProgres(p.data));
  if (!(await l.auth.simpanProgres(sesi.userId, gabung, resepTerbuka(gabung)))) return layananSibuk();
  const res = jawabJson({ progres: gabung, resepTerbuka: resepTerbuka(gabung) });
  if (sesi.sesiBaru) pasangCookieSesi(res, sesi.sesiBaru);
  return res;
};

/** GET /api/kampanye — simpanan kampanye 7 hari + preferensi simpan otomatis + ID pemain. */
export const tanganiMuatKampanye: Tangani = async (req, l) => {
  const sesi = await ambilSesi(req, l);
  if (!sesi) return galat(T().galat.perluMasuk, 401);
  const baris = await l.auth.muatKampanye(sesi.userId);
  const res = jawabJson({
    kampanye: baris ? normalisasiKampanye(baris.data) : null,
    autoSimpan: baris?.autoSimpan ?? false,
    diperbarui: baris?.diperbarui || null,
    idPemain: idPemainDari(sesi.userId),
  });
  if (sesi.sesiBaru) pasangCookieSesi(res, sesi.sesiBaru);
  return res;
};

/** PUT /api/kampanye — simpan manual/otomatis. Isi divalidasi ketat lalu dinormalisasi; bentuk aneh ditolak 400. */
export const tanganiSimpanKampanye: Tangani = async (req, l) => {
  const badan = await bacaJsonAman(req);
  if (!badan.ok) return badan.respons;
  const sesi = await ambilSesi(req, l);
  if (!sesi) return galat(T().galat.perluMasuk, 401);
  const p = skemaKampanye.safeParse(badan.data);
  if (!p.success) return galat(T().galat.permintaan, 400);
  const kampanye = p.data.kampanye === null ? null : normalisasiKampanye(p.data.kampanye);
  if (p.data.kampanye !== null && !kampanye) return galat(T().galat.permintaan, 400);

  const b = BATAS_AUTH.kampanyePerAkun;
  const tunggu = await l.batas.periksa(`kampanye:user:${hashKunci(sesi.userId)}`, b.jendelaDetik, b.maks, true);
  if (tunggu > 0) return terlaluBanyak(tunggu);

  const diperbarui = await l.auth.simpanKampanye(sesi.userId, kampanye, p.data.autoSimpan);
  if (!diperbarui) return layananSibuk();
  const res = jawabJson({ kampanye, autoSimpan: p.data.autoSimpan, diperbarui, idPemain: idPemainDari(sesi.userId) });
  if (sesi.sesiBaru) pasangCookieSesi(res, sesi.sesiBaru);
  return res;
};
