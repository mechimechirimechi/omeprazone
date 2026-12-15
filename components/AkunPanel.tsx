"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { statusAdmin } from "@/lib/admin/klien";
import {
  kekuatanPassword,
  normalisasiUsername,
  PASSWORD_MIN,
  USERNAME_MAKS,
  validasiPassword,
  validasiUsername,
  type AlasanPassword,
  type AlasanUsername,
} from "@/lib/auth/aturan";
import {
  daftarAkun,
  gantiPasswordAkun,
  hapusAkunSendiri,
  type HasilAkun,
  masukAkun,
} from "@/lib/auth/klien";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { PixelButton, PixelIcon, PixelSegmentedBar } from "./ui/PixelUI";

type Tab = "masuk" | "daftar";
const WARNA_KEKUATAN = [
  "var(--px-red)",
  "#E07B39",
  "var(--px-gold)",
  "var(--px-mint)",
  "#3F8F6F",
] as const;

export function pesanUsername(
  a: AlasanUsername,
  g: ReturnType<typeof ambilTeks>["akun"]["galat"],
): string {
  return {
    kosong: g.usernameKosong,
    pendek: g.usernamePendek,
    panjang: g.usernamePanjang,
    karakter: g.usernameKarakter,
    cadangan: g.usernameCadangan,
    terlarang: g.usernameTerlarang,
  }[a];
}

export function pesanPassword(
  a: AlasanPassword,
  g: ReturnType<typeof ambilTeks>["akun"]["galat"],
): string {
  return {
    pendek: g.passwordPendek,
    panjang: g.passwordPanjang,
    umum: g.passwordUmum,
    sama_username: g.passwordSamaUsername,
    lemah: g.passwordLemah,
  }[a];
}

export function pesanServer(
  h: Extract<HasilAkun, { ok: false }>,
  g: ReturnType<typeof ambilTeks>["akun"]["galat"],
): string {
  if (h.status === 0) return g.jaringan;
  return h.pesan ?? g.layananSibuk;
}

export function Kolom({
  label,
  ui,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  ui: string;
}) {
  return (
    <label className="block text-xs font-bold text-[var(--px-ink)]">
      <span className="mb-0.5 block">{label}</span>
      <input
        {...props}
        data-ui={ui}
        className="px-inset w-full bg-[var(--px-white)] px-2 py-1.5 text-sm font-normal text-[var(--px-ink)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--px-gold)]"
      />
    </label>
  );
}

export function MeterKekuatan({ nilai }: { nilai: number }) {
  const dict = ambilTeks();
  const label = dict.akun.kekuatan[nilai] ?? dict.akun.kekuatan[0]!;
  return (
    <div data-ui="meter-kekuatan" data-nilai={nilai} className="space-y-1">
      <PixelSegmentedBar
        value={nilai + 1}
        max={5}
        segments={5}
        fillHex={WARNA_KEKUATAN[nilai] ?? WARNA_KEKUATAN[0]}
        hiHex="var(--px-paper)"
      />
      <p
        className="text-xs font-bold text-[var(--px-ink-muted)]"
        aria-live="polite"
      >
        {formatTeks(dict.akun.kekuatanLabel, { nilai: label })}
      </p>
    </div>
  );
}

/** Isi modal "Akun": masuk/daftar untuk tamu, atau info akun + ganti password + keluar. */
export function AkunPanel() {
  const dict = ambilTeks();
  const t = dict.akun;
  const statusAkun = useGameStore((s) => s.statusAkun);
  const username = useGameStore((s) => s.username);
  const setAkunMasuk = useGameStore((s) => s.setAkunMasuk);
  const keluarDariAkun = useGameStore((s) => s.keluarDariAkun);

  const [tab, setTab] = useState<Tab>("masuk");
  const [u, setU] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [baru2, setBaru2] = useState("");
  const [pwHapus, setPwHapus] = useState("");
  const [kataHapus, setKataHapus] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  /** Hanya untuk menampilkan tautan; halaman & API admin tetap memeriksa peran di server. */
  const [adminUntuk, setAdminUntuk] = useState<string | null>(null);

  useEffect(() => {
    if (statusAkun !== "masuk" || !username) return;
    let batal = false;
    void statusAdmin().then((h) => {
      if (!batal && h.ok) setAdminUntuk(username);
    });
    return () => {
      batal = true;
    };
  }, [statusAkun, username]);

  const bersihkanPassword = () => {
    setPw("");
    setPw2("");
    setLama("");
    setBaru("");
    setBaru2("");
    setPwHapus("");
    setKataHapus("");
  };

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sibuk) return;
    setGalat(null);
    setInfo(null);
    const nama = normalisasiUsername(u);
    if (tab === "daftar") {
      const vu = validasiUsername(nama);
      if (!vu.ok) return setGalat(pesanUsername(vu.alasan, t.galat));
      const vp = validasiPassword(pw, vu.username);
      if (!vp.ok) return setGalat(pesanPassword(vp.alasan, t.galat));
      if (pw !== pw2) return setGalat(t.galat.passwordTidakSama);
    } else if (!nama || !pw) {
      return setGalat(t.galat.kredensial);
    }
    setSibuk(true);
    const h =
      tab === "daftar" ? await daftarAkun(nama, pw) : await masukAkun(nama, pw);
    setSibuk(false);
    if (!h.ok) {
      setPw("");
      setPw2("");
      return setGalat(pesanServer(h, t.galat));
    }
    bersihkanPassword();
    const akhir = h.username ?? nama;
    setInfo(
      formatTeks(tab === "daftar" ? t.berhasilDaftar : t.berhasilMasuk, {
        username: akhir,
      }),
    );
    await setAkunMasuk(akhir);
  };

  const ganti = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sibuk || !username) return;
    setGalat(null);
    setInfo(null);
    const vp = validasiPassword(baru, username);
    if (!vp.ok) return setGalat(pesanPassword(vp.alasan, t.galat));
    if (baru !== baru2) return setGalat(t.galat.passwordTidakSama);
    setSibuk(true);
    const h = await gantiPasswordAkun(lama, baru);
    setSibuk(false);
    bersihkanPassword();
    if (!h.ok) return setGalat(pesanServer(h, t.galat));
    setInfo(t.berhasilGanti);
  };

  const hapus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sibuk || !username) return;
    setGalat(null);
    setInfo(null);
    if (kataHapus.trim() !== "HAPUS" || !pwHapus) return setGalat(t.galat.konfirmasiHapus);
    setSibuk(true);
    const h = await hapusAkunSendiri(pwHapus, "HAPUS");
    bersihkanPassword();
    if (!h.ok) {
      setSibuk(false);
      return setGalat(pesanServer(h, t.galat));
    }
    await keluarDariAkun();
    setSibuk(false);
    setInfo(t.berhasilHapus);
  };

  const keluar = async () => {
    setSibuk(true);
    await keluarDariAkun();
    setSibuk(false);
    bersihkanPassword();
    setInfo(t.berhasilKeluar);
  };

  const pesan = (
    <>
      {galat && (
        <p
          role="alert"
          data-ui="galat-akun"
          className="border-2 border-[var(--px-red)] bg-[#FBE3E1] px-2 py-1.5 text-sm font-bold text-[#8E2620]"
        >
          {galat}
        </p>
      )}
      {info && (
        <p
          role="status"
          data-ui="info-akun"
          className="border-2 border-[var(--px-mint-shad)] bg-[#E2F4EC] px-2 py-1.5 text-sm font-bold text-[#1F5A45]"
        >
          {info}
        </p>
      )}
    </>
  );

  if (statusAkun === "masuk" && username) {
    return (
      <div
        data-ui="panel-akun"
        data-status="masuk"
        className="grid gap-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-start"
      >
        <div className="space-y-2">
          <div className="px-panel-rx flex items-center gap-2 p-2.5">
            <PixelIcon name="lock" size={24} />
            <span className="text-sm font-bold" data-ui="username-aktif">
              {formatTeks(t.masukSebagai, { username })}
            </span>
          </div>
          {pesan}
          <PixelButton
            variant="warn"
            sfxCue="click"
            onClick={() => void keluar()}
            disabled={sibuk}
            data-ui="tombol-keluar"
            className="w-full text-sm"
          >
            {t.tombolKeluar}
          </PixelButton>
          {adminUntuk === username ? (
            <Link href="/admin" data-ui="tautan-admin" className="px-btn px-btn-slate w-full text-sm">
              <span className="px-btn-inner justify-center">{t.tombolAdmin}</span>
            </Link>
          ) : null}
          <details className="px-inset bg-[var(--px-sterile)] p-2" data-ui="bagian-hapus-akun">
            <summary className="cursor-pointer text-sm font-bold text-[#8E2620]">{t.hapusJudul}</summary>
            <form onSubmit={hapus} className="mt-2 space-y-2" data-ui="form-hapus-akun">
              <p className="text-xs leading-snug text-[var(--px-ink-muted)]">{t.hapusPenjelasan}</p>
              <Kolom
                label={t.hapusPasswordLabel}
                ui="password-hapus"
                type="password"
                autoComplete="current-password"
                value={pwHapus}
                onChange={(e) => setPwHapus(e.target.value)}
                maxLength={200}
                required
              />
              <Kolom
                label={t.hapusKonfirmasiLabel}
                ui="konfirmasi-hapus"
                type="text"
                autoComplete="off"
                value={kataHapus}
                onChange={(e) => setKataHapus(e.target.value)}
                maxLength={10}
                required
              />
              <PixelButton
                type="submit"
                variant="warn"
                sfxCue="click"
                disabled={sibuk || kataHapus.trim() !== "HAPUS" || !pwHapus}
                data-ui="tombol-hapus-akun"
                className="w-full text-sm"
              >
                {sibuk ? t.memproses : t.tombolHapus}
              </PixelButton>
            </form>
          </details>
        </div>
        <form
          onSubmit={ganti}
          className="px-inset space-y-2 bg-[var(--px-sterile)] p-2.5"
          data-ui="form-ganti-password"
        >
          <p className="text-sm font-bold">{t.tombolGanti}</p>
          <Kolom
            label={t.passwordLama}
            ui="password-lama"
            type="password"
            autoComplete="current-password"
            value={lama}
            onChange={(e) => setLama(e.target.value)}
            maxLength={200}
            required
          />
          <Kolom
            label={t.passwordBaru}
            ui="password-baru"
            type="password"
            autoComplete="new-password"
            value={baru}
            onChange={(e) => setBaru(e.target.value)}
            maxLength={200}
            minLength={PASSWORD_MIN}
            required
          />
          {baru && <MeterKekuatan nilai={kekuatanPassword(baru, username)} />}
          <Kolom
            label={t.passwordUlang}
            ui="password-baru-ulang"
            type="password"
            autoComplete="new-password"
            value={baru2}
            onChange={(e) => setBaru2(e.target.value)}
            maxLength={200}
            required
          />
          <PixelButton
            type="submit"
            variant="secondary"
            sfxCue="confirm"
            disabled={sibuk}
            className="w-full text-sm"
          >
            {sibuk ? t.memproses : t.tombolSimpanPassword}
          </PixelButton>
          <p className="text-xs text-[var(--px-ink-muted)]">
            {t.peringatanLupa}
          </p>
        </form>
      </div>
    );
  }

  return (
    <div
      data-ui="panel-akun"
      data-status={statusAkun}
      className="grid gap-2.5 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] sm:items-start"
    >
      <div className="space-y-2">
        <p className="text-sm leading-snug text-[var(--px-ink-muted)]">
          {t.tamuInfo}
        </p>
        <p className="text-sm leading-snug font-bold text-[var(--px-slate-shad)] [@media(max-height:430px)]:hidden">
          {t.keuntungan}
        </p>
        <div className="grid grid-cols-2 gap-2" role="tablist">
          {(["masuk", "daftar"] as const).map((x) => (
            <PixelButton
              key={x}
              role="tab"
              aria-selected={tab === x}
              variant={tab === x ? "primary" : "slate"}
              sfxCue="click"
              data-ui={`tab-${x}`}
              onClick={() => {
                setTab(x);
                setGalat(null);
                setInfo(null);
              }}
              className="text-sm"
            >
              {x === "masuk" ? t.tabMasuk : t.tabDaftar}
            </PixelButton>
          ))}
        </div>
        {tab === "daftar" && (
          <ul className="list-inside list-disc space-y-0.5 text-xs leading-snug text-[var(--px-ink-muted)]">
            <li id="petunjuk-username">{t.petunjukUsername}</li>
            <li id="petunjuk-password">{t.petunjukPassword}</li>
          </ul>
        )}
      </div>
      <div className="space-y-2">
        {pesan}
        <form
          onSubmit={kirim}
          className="px-inset space-y-2 bg-[var(--px-sterile)] p-2.5"
          data-ui={`form-${tab}`}
          noValidate
        >
          <Kolom
            label={t.username}
            ui="input-username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            inputMode="text"
            value={u}
            onChange={(e) => setU(e.target.value.toLowerCase())}
            maxLength={USERNAME_MAKS}
            aria-describedby={
              tab === "daftar" ? "petunjuk-username" : undefined
            }
            required
          />
          <div className={tab === "daftar" ? "grid gap-2 sm:grid-cols-2" : ""}>
            <Kolom
              label={t.password}
              ui="input-password"
              type="password"
              autoComplete={tab === "daftar" ? "new-password" : "current-password"}
              aria-describedby={tab === "daftar" ? "petunjuk-password" : undefined}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              maxLength={200}
              required
            />
            {tab === "daftar" && (
              <Kolom
                label={t.passwordUlang}
                ui="input-password-ulang"
                type="password"
                autoComplete="new-password"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                maxLength={200}
                required
              />
            )}
          </div>
          {tab === "daftar" && pw && <MeterKekuatan nilai={kekuatanPassword(pw, normalisasiUsername(u))} />}
          <PixelButton
            type="submit"
            variant="primary"
            sfxCue="confirm"
            disabled={sibuk}
            data-ui="tombol-kirim-akun"
            className="w-full text-sm"
          >
            {sibuk
              ? t.memproses
              : tab === "daftar"
                ? t.tombolDaftar
                : t.tombolMasuk}
          </PixelButton>
        </form>
        <p
          className="text-xs leading-snug text-[#8E2620]"
          data-ui="peringatan-lupa"
        >
          {t.peringatanLupa}
        </p>
      </div>
    </div>
  );
}
