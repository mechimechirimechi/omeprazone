"use client";

/**
 * Halaman mode admin. Ini HANYA tampilan: semua izin diputuskan server
 * (sesi login + peran di tabel admin_users + konfirmasi password ≤ 30 menit) pada setiap permintaan.
 * Menyembunyikan/menampilkan elemen di sini lewat DevTools tidak memberi akses ke data apa pun.
 */
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  auditAdmin,
  blokirAkunAdmin,
  bukaModeAdmin,
  daftarAkunAdmin,
  daftarSkorAdmin,
  gantiUsernameAdmin,
  hapusSkorAdmin,
  kunciModeAdmin,
  resetPasswordAdmin,
  ringkasanAdmin,
  statusAdmin,
  unduhCsvSkorAdmin,
  type FilterSkorKlien,
  type HasilAdmin,
  type Halaman,
} from "@/lib/admin/klien";
import type {
  BarisAkunAdmin,
  BarisAudit,
  BarisSkorAdmin,
  RingkasanAdmin,
} from "@/lib/auth/penyedia";
import { DIFFICULTY_IDS, ROLE_IDS, SHIFT_LENGTH_IDS } from "@/lib/game/balance";
import { formatTeks, TEKS } from "@/lib/teks";
import { PixelButton } from "./ui/PixelUI";

const A = TEKS.admin;
type Tahap = "memuat" | "tidak" | "password" | "aktif";
type Tab = "ringkasan" | "akun" | "skor" | "log";

const waktu = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "-"
    : d.toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
};

interface Konfirmasi {
  pesan: string;
  bahaya: boolean;
  jalankan: () => Promise<void>;
}

export function AdminPanel() {
  const [tahap, setTahap] = useState<Tahap>("memuat");
  const [username, setUsername] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("ringkasan");
  const [password, setPassword] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [pesan, setPesan] = useState<{ teks: string; galat: boolean } | null>(
    null,
  );
  const [konfirmasi, setKonfirmasi] = useState<Konfirmasi | null>(null);

  /** Tangani hasil gagal yang berlaku umum. Mengembalikan true bila hasil sudah ditangani. */
  const tanganiGagal = useCallback(
    <T,>(h: HasilAdmin<T>): h is Extract<HasilAdmin<T>, { ok: false }> => {
      if (h.ok) return false;
      if (h.status === 404) setTahap("tidak");
      else if (h.perluPassword) {
        setTahap("password");
        setPesan({ teks: h.pesan ?? A.galat.kedaluwarsa, galat: true });
      } else
        setPesan({
          teks: h.pesan ?? TEKS.akun.galat.layananSibuk,
          galat: true,
        });
      return true;
    },
    [],
  );

  useEffect(() => {
    let batal = false;
    void statusAdmin().then((h) => {
      if (batal) return;
      if (!h.ok) {
        setTahap("tidak");
        return;
      }
      setUsername(h.data.username);
      setTahap(h.data.modeAktif ? "aktif" : "password");
    });
    return () => {
      batal = true;
    };
  }, []);

  async function kirimPassword(e: FormEvent) {
    e.preventDefault();
    if (sibuk || !password) return;
    setSibuk(true);
    setPesan(null);
    const h = await bukaModeAdmin(password);
    setPassword("");
    setSibuk(false);
    if (h.ok) {
      setUsername(h.data.username);
      setTahap("aktif");
      return;
    }
    if (h.status === 404) setTahap("tidak");
    else setPesan({ teks: h.pesan ?? A.galat.password, galat: true });
  }

  async function kunci() {
    await kunciModeAdmin();
    setPesan(null);
    setTahap("password");
  }

  const konteks = { tanganiGagal, setPesan, minta: setKonfirmasi };

  return (
    <main className="px-bg-lobby flex min-h-dvh items-start justify-center p-2 sm:p-4">
      <section
        data-ui="panel-admin"
        aria-labelledby="judul-admin"
        className="px-panel-clinical flex w-full max-w-5xl flex-col overflow-hidden text-sm text-[var(--px-ink)]"
      >
        <div className="px-titlebar shrink-0 flex-wrap gap-2">
          <h1 id="judul-admin" className="text-sm font-bold sm:text-base">
            {A.judul}
            {tahap === "aktif" && username ? (
              <span className="ml-2 font-normal">
                · {formatTeks(A.masukSebagai, { username })}
              </span>
            ) : null}
          </h1>
          <div className="flex gap-1">
            {tahap === "aktif" ? (
              <PixelButton
                variant="warn"
                className="px-2 py-1"
                onClick={() => void kunci()}
              >
                {A.tombolKunci}
              </PixelButton>
            ) : null}
            {/* Halaman game dimuat penuh (bukan navigasi klien) karena berada di luar aplikasi admin. */}
            <a href="/main" className="px-btn px-btn-secondary px-2 py-1">
              <span className="px-btn-inner justify-center">{A.kembali}</span>
            </a>
          </div>
        </div>

        <div className="space-y-2 p-2 sm:p-3">
          {pesan ? (
            <p
              role={pesan.galat ? "alert" : "status"}
              className={`px-inset px-2 py-1 ${pesan.galat ? "bg-[var(--px-red-tint)]" : "bg-[var(--px-mint-hi)]"}`}
            >
              {pesan.teks}
            </p>
          ) : null}

          {tahap === "memuat" ? <p>{A.memuat}</p> : null}
          {tahap === "tidak" ? (
            <p data-ui="admin-tidak">{A.tidakDitemukan}</p>
          ) : null}

          {tahap === "password" ? (
            <form
              onSubmit={(e) => void kirimPassword(e)}
              className="px-inset mx-auto max-w-md space-y-2 bg-[var(--px-sterile)] p-2"
              data-ui="form-admin"
            >
              <h2 className="font-bold">{A.konfirmasiJudul}</h2>
              <p>{A.konfirmasiInfo}</p>
              <label className="block">
                <span className="mb-1 block font-bold">{A.password}</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  maxLength={200}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="px-inset w-full bg-[var(--px-white)] px-2 py-1"
                />
              </label>
              <PixelButton
                type="submit"
                variant="primary"
                disabled={sibuk || !password}
                className="w-full"
              >
                {A.tombolBuka}
              </PixelButton>
            </form>
          ) : null}

          {tahap === "aktif" ? (
            <>
              <div
                role="tablist"
                aria-label={A.judul}
                className="flex flex-wrap gap-1"
              >
                {(["ringkasan", "akun", "skor", "log"] as const).map((t) => (
                  <PixelButton
                    key={t}
                    role="tab"
                    aria-selected={tab === t}
                    selected={tab === t}
                    variant={tab === t ? "slate" : "secondary"}
                    className="px-2 py-1"
                    onClick={() => {
                      setPesan(null);
                      setTab(t);
                    }}
                  >
                    {A.tab[t]}
                  </PixelButton>
                ))}
              </div>
              <div role="tabpanel">
                {tab === "ringkasan" ? <TabRingkasan {...konteks} /> : null}
                {tab === "akun" ? <TabAkun {...konteks} /> : null}
                {tab === "skor" ? <TabSkor {...konteks} /> : null}
                {tab === "log" ? <TabLog {...konteks} /> : null}
              </div>
            </>
          ) : null}
        </div>
      </section>

      {konfirmasi ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3"
          role="dialog"
          aria-modal="true"
          aria-labelledby="judul-konfirmasi"
        >
          <div className="px-panel-alert w-full max-w-sm space-y-3 p-3 text-[var(--px-ink)]">
            <p id="judul-konfirmasi" className="font-bold">
              {konfirmasi.pesan}
            </p>
            <div className="flex justify-end gap-2">
              <PixelButton
                variant="secondary"
                onClick={() => setKonfirmasi(null)}
                autoFocus
              >
                {A.batal}
              </PixelButton>
              <PixelButton
                variant={konfirmasi.bahaya ? "danger" : "primary"}
                onClick={() => {
                  const k = konfirmasi;
                  setKonfirmasi(null);
                  void k.jalankan();
                }}
              >
                {A.ya}
              </PixelButton>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

interface KonteksTab {
  tanganiGagal: <T>(h: HasilAdmin<T>) => boolean;
  setPesan: (p: { teks: string; galat: boolean } | null) => void;
  minta: (k: Konfirmasi) => void;
}

function Tabel({
  kepala,
  children,
  kosong,
}: {
  kepala: string[];
  children: ReactNode;
  kosong: boolean;
}) {
  return (
    <div className="px-inset overflow-x-auto bg-[var(--px-white)]">
      <table className="w-full border-collapse text-left text-xs sm:text-sm">
        <thead className="bg-[var(--px-sterile)]">
          <tr>
            {kepala.map((k) => (
              <th
                key={k}
                scope="col"
                className="border-b-2 border-[var(--px-ink)] px-2 py-1 font-bold whitespace-nowrap"
              >
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {kosong ? (
            <tr>
              <td colSpan={kepala.length} className="px-2 py-2">
                {A.kosong}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

const sel = "border-b border-[var(--px-sterile-shad)] px-2 py-1 align-middle";

function Pager({
  halaman,
  total,
  batas,
  ke,
}: {
  halaman: number;
  total: number;
  batas: number;
  ke: (h: number) => void;
}) {
  const jumlah = Math.max(1, Math.ceil(total / batas));
  return (
    <div className="flex items-center justify-between gap-2">
      <PixelButton
        variant="secondary"
        className="px-2 py-1"
        disabled={halaman <= 0}
        onClick={() => ke(halaman - 1)}
      >
        {A.sebelumnya}
      </PixelButton>
      <span>
        {formatTeks(A.halaman, { nomor: halaman + 1, total: jumlah })}
      </span>
      <PixelButton
        variant="secondary"
        className="px-2 py-1"
        disabled={halaman + 1 >= jumlah}
        onClick={() => ke(halaman + 1)}
      >
        {A.berikutnya}
      </PixelButton>
    </div>
  );
}

function TabRingkasan({ tanganiGagal }: KonteksTab) {
  const [data, setData] = useState<RingkasanAdmin | null>(null);
  useEffect(() => {
    void ringkasanAdmin().then((h) => {
      if (!tanganiGagal(h) && h.ok) setData(h.data);
    });
  }, [tanganiGagal]);
  if (!data) return <p>{A.memuat}</p>;
  const isi: [string, number][] = [
    [A.ringkasan.akun, data.akun],
    [A.ringkasan.diblokir, data.akunDiblokir],
    [A.ringkasan.skor, data.skor],
    [A.ringkasan.skor24, data.skor24Jam],
  ];
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {isi.map(([label, nilai]) => (
        <div key={label} className="px-inset bg-[var(--px-white)] p-2">
          <dt className="text-xs">{label}</dt>
          <dd className="text-xl font-bold">{nilai}</dd>
        </div>
      ))}
    </dl>
  );
}

function TabAkun({ tanganiGagal, setPesan, minta }: KonteksTab) {
  const [cari, setCari] = useState("");
  const [kueri, setKueri] = useState({ cari: "", halaman: 0 });
  const [data, setData] = useState<Halaman<BarisAkunAdmin> | null>(null);
  const [versi, setVersi] = useState(0);
  const [gantiNama, setGantiNama] = useState<{ akun: BarisAkunAdmin; nilai: string } | null>(null);
  const [sementara, setSementara] = useState<{ username: string; password: string } | null>(null);
  const [tersalin, setTersalin] = useState(false);

  async function simpanNama(e: FormEvent) {
    e.preventDefault();
    if (!gantiNama) return;
    const h = await gantiUsernameAdmin(gantiNama.akun.id, gantiNama.nilai.trim().toLowerCase());
    if (tanganiGagal(h)) return;
    setGantiNama(null);
    setPesan({ teks: A.berhasil, galat: false });
    setVersi((v) => v + 1);
  }

  function reset(a: BarisAkunAdmin) {
    minta({
      pesan: formatTeks(A.yakinReset, { username: a.username }),
      bahaya: true,
      jalankan: async () => {
        const h = await resetPasswordAdmin(a.id);
        if (tanganiGagal(h) || !h.ok) return;
        setTersalin(false);
        setSementara({ username: a.username, password: h.data.passwordSementara });
      },
    });
  }

  useEffect(() => {
    let batal = false;
    void daftarAkunAdmin(kueri.cari, kueri.halaman).then((h) => {
      if (batal) return;
      if (!tanganiGagal(h) && h.ok) setData(h.data);
    });
    return () => {
      batal = true;
    };
  }, [kueri, versi, tanganiGagal]);

  function ubah(a: BarisAkunAdmin) {
    const blokir = !a.diblokir;
    const jalankan = async () => {
      const h = await blokirAkunAdmin(a.id, blokir);
      if (tanganiGagal(h)) return;
      setPesan({ teks: A.berhasil, galat: false });
      setVersi((v) => v + 1);
    };
    if (blokir)
      minta({
        pesan: formatTeks(A.yakinBlokir, { username: a.username }),
        bahaya: true,
        jalankan,
      });
    else void jalankan();
  }

  return (
    <div className="space-y-2">
      <form
        className="flex gap-1"
        onSubmit={(e) => {
          e.preventDefault();
          setKueri({ cari: cari.trim().toLowerCase(), halaman: 0 });
        }}
      >
        <input
          aria-label={A.cariAkun}
          placeholder={A.cariAkun}
          value={cari}
          maxLength={20}
          pattern="[A-Za-z0-9_]*"
          onChange={(e) => setCari(e.target.value)}
          className="px-inset min-w-0 flex-1 bg-[var(--px-white)] px-2 py-1"
        />
        <PixelButton type="submit" variant="slate" className="px-2 py-1">
          {A.tombolCari}
        </PixelButton>
      </form>
      {!data ? (
        <p>{A.memuat}</p>
      ) : (
        <>
          <Tabel
            kepala={[
              A.kolom.username,
              A.kolom.dibuat,
              A.kolom.skor,
              A.kolom.status,
              A.kolom.aksi,
            ]}
            kosong={data.baris.length === 0}
          >
            {data.baris.map((a) => (
              <tr key={a.id}>
                <td className={`${sel} font-bold`}>{a.username}</td>
                <td className={sel}>{waktu(a.created_at)}</td>
                <td className={sel}>{a.jumlahSkor}</td>
                <td className={sel}>
                  {a.admin
                    ? A.status.admin
                    : a.diblokir
                      ? A.status.diblokir
                      : A.status.aktif}
                </td>
                <td className={sel}>
                  {a.admin ? (
                    "-"
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      <PixelButton
                        variant={a.diblokir ? "secondary" : "danger"}
                        className="px-2 py-1 text-xs"
                        onClick={() => ubah(a)}
                      >
                        {a.diblokir ? A.tombolBukaBlokir : A.tombolBlokir}
                      </PixelButton>
                      <PixelButton
                        variant="slate"
                        className="px-2 py-1 text-xs"
                        data-ui="tombol-ganti-nama"
                        onClick={() => setGantiNama({ akun: a, nilai: a.username })}
                      >
                        {A.tombolGantiNama}
                      </PixelButton>
                      <PixelButton
                        variant="warn"
                        className="px-2 py-1 text-xs"
                        data-ui="tombol-reset-password"
                        onClick={() => reset(a)}
                      >
                        {A.tombolResetPassword}
                      </PixelButton>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </Tabel>
          <Pager
            halaman={kueri.halaman}
            total={data.total}
            batas={data.batas}
            ke={(h) => setKueri((k) => ({ ...k, halaman: h }))}
          />
        </>
      )}
      {gantiNama ? (
        <form
          onSubmit={(e) => void simpanNama(e)}
          className="px-inset space-y-1 bg-[var(--px-sterile)] p-2"
          data-ui="form-ganti-nama"
        >
          <p className="text-sm font-bold">
            {formatTeks(A.gantiNamaJudul, { username: gantiNama.akun.username })}
          </p>
          <p className="text-xs">{A.gantiNamaInfo}</p>
          <label className="block text-xs font-bold">
            {A.usernameBaru}
            <input
              value={gantiNama.nilai}
              maxLength={20}
              pattern="[A-Za-z0-9_]{3,20}"
              required
              onChange={(e) => setGantiNama({ ...gantiNama, nilai: e.target.value })}
              className="px-inset mt-1 block w-full bg-[var(--px-white)] px-2 py-1 font-normal"
            />
          </label>
          <div className="flex gap-1">
            <PixelButton type="submit" variant="secondary" className="px-2 py-1 text-xs">
              {A.simpan}
            </PixelButton>
            <PixelButton variant="slate" className="px-2 py-1 text-xs" onClick={() => setGantiNama(null)}>
              {A.batal}
            </PixelButton>
          </div>
        </form>
      ) : null}
      {sementara ? (
        <div role="status" className="px-inset space-y-1 bg-[var(--px-sterile)] p-2" data-ui="password-sementara">
          <p className="text-sm font-bold">
            {formatTeks(A.passwordSementaraJudul, { username: sementara.username })}
          </p>
          <code className="block break-all bg-[var(--px-white)] px-2 py-1 font-mono text-sm select-all">
            {sementara.password}
          </code>
          <p className="text-xs">{A.passwordSementaraInfo}</p>
          <div className="flex gap-1">
            <PixelButton
              variant="secondary"
              className="px-2 py-1 text-xs"
              onClick={() =>
                void navigator.clipboard?.writeText(sementara.password).then(
                  () => setTersalin(true),
                  () => {},
                )
              }
            >
              {tersalin ? A.tersalin : A.salin}
            </PixelButton>
            <PixelButton variant="slate" className="px-2 py-1 text-xs" onClick={() => setSementara(null)}>
              {A.tutup}
            </PixelButton>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Pilihan({
  label,
  nilai,
  opsi,
  ubah,
}: {
  label: string;
  nilai: string;
  opsi: [string, string][];
  ubah: (v: string) => void;
}) {
  return (
    <label className="flex flex-col text-xs font-bold">
      {label}
      <select
        value={nilai}
        onChange={(e) => ubah(e.target.value)}
        className="px-inset mt-1 bg-[var(--px-white)] px-1 py-1 text-sm font-normal"
      >
        {opsi.map(([v, t]) => (
          <option key={v} value={v}>
            {t}
          </option>
        ))}
      </select>
    </label>
  );
}

function TabSkor({ tanganiGagal, setPesan, minta }: KonteksTab) {
  const [f, setF] = useState<FilterSkorKlien>({
    role: "",
    difficulty: "",
    length: "",
    urut: "terbaru",
    halaman: 0,
  });
  const [data, setData] = useState<Halaman<BarisSkorAdmin> | null>(null);
  const [versi, setVersi] = useState(0);

  useEffect(() => {
    let batal = false;
    void daftarSkorAdmin(f).then((h) => {
      if (batal) return;
      if (!tanganiGagal(h) && h.ok) setData(h.data);
    });
    return () => {
      batal = true;
    };
  }, [f, versi, tanganiGagal]);

  const atur = (kunci: keyof FilterSkorKlien) => (v: string) =>
    setF((x) => ({ ...x, [kunci]: v, halaman: 0 }));
  const semua: [string, string] = ["", A.semua];

  function hapus(s: BarisSkorAdmin) {
    minta({
      pesan: formatTeks(A.yakinHapus, {
        nilai: s.score,
        pemain: s.player_name,
      }),
      bahaya: true,
      jalankan: async () => {
        const h = await hapusSkorAdmin(s.id);
        if (tanganiGagal(h)) return;
        setPesan({ teks: A.berhasil, galat: false });
        setVersi((v) => v + 1);
      },
    });
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
        <Pilihan
          label={A.filter.peran}
          nilai={f.role}
          ubah={atur("role")}
          opsi={[
            semua,
            ...ROLE_IDS.map((r) => [r, TEKS.roles[r].name] as [string, string]),
          ]}
        />
        <Pilihan
          label={A.filter.kesulitan}
          nilai={f.difficulty}
          ubah={atur("difficulty")}
          opsi={[
            semua,
            ...DIFFICULTY_IDS.map(
              (d) => [d, TEKS.difficulties[d].name] as [string, string],
            ),
          ]}
        />
        <Pilihan
          label={A.filter.durasi}
          nilai={f.length}
          ubah={atur("length")}
          opsi={[
            semua,
            ...SHIFT_LENGTH_IDS.map(
              (l) => [l, TEKS.shiftLengths[l].name] as [string, string],
            ),
          ]}
        />
        <Pilihan
          label={A.filter.urut}
          nilai={f.urut}
          ubah={atur("urut")}
          opsi={[
            ["terbaru", A.urutTerbaru],
            ["tertinggi", A.urutTertinggi],
          ]}
        />
      </div>
      <div className="flex justify-end">
        <PixelButton
          variant="slate"
          className="px-2 py-1 text-xs"
          data-ui="tombol-ekspor-csv"
          onClick={() =>
            void unduhCsvSkorAdmin().then((h) => {
              if (!tanganiGagal(h)) setPesan({ teks: A.berhasil, galat: false });
            })
          }
        >
          {A.tombolEkspor}
        </PixelButton>
      </div>
      {!data ? (
        <p>{A.memuat}</p>
      ) : (
        <>
          <Tabel
            kepala={[
              A.kolom.pemain,
              A.kolom.pemilik,
              A.kolom.peran,
              A.kolom.nilai,
              A.kolom.waktu,
              A.kolom.aksi,
            ]}
            kosong={data.baris.length === 0}
          >
            {data.baris.map((s) => (
              <tr key={s.id}>
                <td className={`${sel} font-bold`}>{s.player_name}</td>
                <td className={sel}>{s.pemilik ?? "-"}</td>
                <td className={sel}>
                  {TEKS.roles[s.role as keyof typeof TEKS.roles]?.name ??
                    s.role}{" "}
                  · {s.difficulty} · {s.shift_length}
                </td>
                <td className={sel}>{s.score}</td>
                <td className={sel}>{waktu(s.created_at)}</td>
                <td className={sel}>
                  <PixelButton
                    variant="danger"
                    className="px-2 py-1 text-xs"
                    onClick={() => hapus(s)}
                  >
                    {A.tombolHapus}
                  </PixelButton>
                </td>
              </tr>
            ))}
          </Tabel>
          <Pager
            halaman={f.halaman}
            total={data.total}
            batas={data.batas}
            ke={(h) => setF((x) => ({ ...x, halaman: h }))}
          />
        </>
      )}
    </div>
  );
}

function TabLog({ tanganiGagal }: KonteksTab) {
  const [data, setData] = useState<BarisAudit[] | null>(null);
  useEffect(() => {
    void auditAdmin().then((h) => {
      if (!tanganiGagal(h) && h.ok) setData(h.data.baris);
    });
  }, [tanganiGagal]);
  if (!data) return <p>{A.memuat}</p>;
  return (
    <Tabel
      kepala={[A.kolom.waktu, A.kolom.admin, A.kolom.aksi, A.kolom.target]}
      kosong={data.length === 0}
    >
      {data.map((b) => (
        <tr key={b.id}>
          <td className={sel}>{waktu(b.created_at)}</td>
          <td className={sel}>{b.admin ?? "-"}</td>
          <td className={sel}>{A.aksiLog[b.aksi]}</td>
          <td className={`${sel} font-mono text-xs break-all`}>
            {b.target ?? "-"}
          </td>
        </tr>
      ))}
    </Tabel>
  );
}
