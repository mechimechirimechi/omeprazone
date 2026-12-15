"use client";

/**
 * HP dalam game: semua fitur bisa dibuka dari satu layar (hubungi unit, catatan, resep aktif,
 * agenda 7 hari, simpan progres, peringkat, panduan, pengaturan, dan lain-lain).
 * Saat HP terbuka, waktu shift berhenti seperti menu jeda; karakter di kanvas mengangkat HP.
 * Ikon digambar sendiri sebagai piksel 9x9 agar serasi dengan gaya OmepraZone.
 */
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  type DifficultyId,
  KAMPANYE_BALANCE,
  PONSEL_BALANCE,
  SHIFT_CLOCK_BALANCE,
  STAFF_CHARACTER_IDS,
  type StaffCharacterId,
} from "@/lib/game/balance";
import type { HasilBantuanUnit } from "@/lib/game/engine";
import { aturanHari, hariBerjalan, type NomorHari, totalBintang, totalSkor } from "@/lib/game/kampanye";
import { playUiSfx } from "@/lib/game/audio";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { useGameStore } from "@/lib/store/game-store";
import { useKampanyeStore } from "@/lib/store/kampanye-store";

const KUNCI_CATATAN = "fc_catatan_ponsel_v1";

type Aplikasi =
  | "kontak"
  | "catatan"
  | "resep"
  | "bukuResep"
  | "agenda"
  | "simpan"
  | "peringkat"
  | "panduan"
  | "tutorial"
  | "lencana"
  | "akun"
  | "status"
  | "pengaturan"
  | "jeda"
  | "keluar";

type Tampilan = "beranda" | "kontak" | "catatan" | "resep" | "agenda" | "simpan" | "status" | "konfirmasi_tutorial" | "konfirmasi_keluar";

export interface PonselGameProps {
  onAngkat: () => void;
  onTurunkan: () => void;
  hubungiUnit: (staf: StaffCharacterId) => HasilBantuanUnit;
  sisaJedaBantuan: () => Record<StaffCharacterId, number>;
  onBukaBukuResep: () => void;
  onJeda: () => void;
  onKeluar: () => void;
  onTutorial: () => void;
}

/* ---------- Ikon piksel buatan sendiri (9x9) ---------- */
const WARNA: Record<string, string> = {
  k: "#1c2a6b",
  w: "#fffbea",
  r: "#ff8a9a",
  b: "#59a8ff",
  y: "#ffd54a",
  g: "#8ad889",
  o: "#ffb27a",
};

const PETA_IKON: Record<Aplikasi, readonly string[]> = {
  kontak: [".........", ".kk......", ".kwk.....", ".kwk.....", "..kwk....", "...kwk.kk", "....kwkwk", ".....kwwk", "......kk."],
  catatan: [".kkkkkkk.", ".kwwwwwk.", ".kwkkkwk.", ".kwwwwwk.", ".kwkkkwk.", ".kwwwwwk.", ".kwkkwwk.", ".kwwwwwk.", ".kkkkkkk."],
  resep: [".kkkkkk..", ".kwwwwwk.", ".kwkkwwk.", ".kwkwkwk.", ".kwkkwwk.", ".kwkwkwk.", ".kwkwwkk.", ".kwwwwwk.", ".kkkkkkk."],
  bukuResep: [".........", ".kkkkkkk.", ".krrrrrk.", ".krwwwrk.", ".krrrrrk.", ".krrrrrk.", ".krrrrrk.", ".kwwwwwk.", ".kkkkkkk."],
  agenda: ["..k...k..", ".kkkkkkk.", ".krrrrrk.", ".kkkkkkk.", ".kwkwkwk.", ".kwwwwwk.", ".kwkwkwk.", ".kwwwwwk.", ".kkkkkkk."],
  simpan: [".kkkkkkk.", ".kbwwwbk.", ".kbwwwbk.", ".kbbbbbk.", ".kbbbbbk.", ".kbwwwbk.", ".kbwkwbk.", ".kbwwwbk.", ".kkkkkkk."],
  peringkat: [".kkkkkkk.", "kyyyyyyyk", "kykyyykyk", ".kyyyyyk.", "..kyyyk..", "...kyk...", "...kyk...", "..kkkkk..", "..kyyyk.."],
  panduan: [".........", "kkkk.kkkk", "kwwwkwwwk", "kwkwkwkwk", "kwwwkwwwk", "kwkwkwkwk", "kwwwkwwwk", "kkkkkkkkk", "........."],
  tutorial: [".........", "kkkkkkkkk", "kbbbbbbbk", "kbbwbbbbk", "kbbwwbbbk", "kbbwwwbbk", "kbbwwbbbk", "kbbwbbbbk", "kkkkkkkkk"],
  lencana: [".kk...kk.", "..kr.rk..", "...krk...", "..kkkkk..", ".kyyyyyk.", ".kyywyyk.", ".kyyyyyk.", "..kkkkk..", "........."],
  akun: ["...kkk...", "..kwwwk..", "..kwwwk..", "...kkk...", "..kkkkk..", ".kbbbbbk.", ".kbbbbbk.", ".kkkkkkk.", "........."],
  status: [".........", ".......k.", "......kgk", "...k..kgk", "..kgk.kgk", "..kgk.kgk", "..kgk.kgk", "kkkkkkkkk", "........."],
  pengaturan: ["...kkk...", ".k.kwk.k.", ".kkwwwkk.", "kkwwkwwkk", "kwwk.kwwk", "kkwwkwwkk", ".kkwwwkk.", ".k.kwk.k.", "...kkk..."],
  jeda: [".........", ".kkk.kkk.", ".kwk.kwk.", ".kwk.kwk.", ".kwk.kwk.", ".kwk.kwk.", ".kwk.kwk.", ".kkk.kkk.", "........."],
  keluar: ["kkkkk....", "kwwwk....", "kwwwk..k.", "kwwwkkkkk", "kwkwk..k.", "kwwwk....", "kwwwk....", "kkkkk....", "........."],
};

const LATAR_APL: Record<Aplikasi, string> = {
  kontak: "#c6f3b8",
  catatan: "#fff0a0",
  resep: "#dcefff",
  bukuResep: "#ffd3ec",
  agenda: "#ffe6cf",
  simpan: "#dcefff",
  peringkat: "#fff0a0",
  panduan: "#e6bf8c",
  tutorial: "#b7d4f4",
  lencana: "#ffe3e6",
  akun: "#c6f3b8",
  status: "#e6f6cc",
  pengaturan: "#d8dcef",
  jeda: "#d8dcef",
  keluar: "#ffe3e6",
};

function IkonPiksel({ nama, ukuran = 27 }: { nama: Aplikasi; ukuran?: number }) {
  const peta = PETA_IKON[nama];
  return (
    <svg
      aria-hidden="true"
      width={ukuran}
      height={ukuran}
      viewBox="0 0 9 9"
      shapeRendering="crispEdges"
      className="pixel-art block"
    >
      {peta.flatMap((baris, y) =>
        [...baris].map((c, x) =>
          c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={WARNA[c]} />,
        ),
      )}
    </svg>
  );
}

function formatJam(menit: number): string {
  const t = Math.max(0, Math.floor(menit));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

function bacaCatatan(): string {
  try {
    return (window.localStorage.getItem(KUNCI_CATATAN) ?? "").slice(0, PONSEL_BALANCE.catatanMaks);
  } catch {
    return "";
  }
}

export function PonselGame(props: PonselGameProps) {
  const { onAngkat, onTurunkan } = props;
  const reduceMotion = useReducedMotion();
  const locale = useGameStore((s) => s.locale);
  const d = ambilTeks(locale);
  const t = d.ponsel;
  const hud = useGameStore((s) => s.hud);
  const username = useGameStore((s) => s.username);
  const statusAkun = useGameStore((s) => s.statusAkun);
  const selectedRole = useGameStore((s) => s.selectedRole);
  const selectedDifficulty = useGameStore((s) => s.selectedDifficulty);
  const tutorialMode = useGameStore((s) => s.tutorialMode);
  const sfxVolume = useGameStore((s) => (s.isMuted ? 0 : s.sfxVolume));
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const bukaDariPonsel = useGameStore((s) => s.bukaDariPonsel);
  const idPemain = useKampanyeStore((s) => s.idPemain);
  const modeMain = useKampanyeStore((s) => s.modeMain);
  const kampanye = useKampanyeStore((s) => s.kampanye);

  const [tampilan, setTampilan] = useState<Tampilan>("beranda");
  const [idTersalin, setIdTersalin] = useState(false);

  // Karakter mengangkat HP saat panel muncul, menurunkannya saat panel ditutup.
  useEffect(() => {
    onAngkat();
    return () => onTurunkan();
  }, [onAngkat, onTurunkan]);

  const tutup = useCallback(() => {
    playUiSfx("click", sfxVolume);
    setActiveModal("none");
  }, [setActiveModal, sfxVolume]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (tampilan === "beranda") setActiveModal("none");
      else setTampilan("beranda");
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => window.removeEventListener("keydown", onKey, { capture: true });
  }, [tampilan, setActiveModal]);

  const hariIni = kampanye && modeMain === "kampanye" && !tutorialMode ? hariBerjalan(kampanye) : null;
  const labelMode = tutorialMode
    ? t.apl.tutorial
    : hariIni
      ? formatTeks(d.kampanye.hariDari, { n: hariIni })
      : d.kampanye.modeBebas;

  const cuaca =
    hud.clockMinutes < SHIFT_CLOCK_BALANCE.morningEndMinutes
      ? t.cuaca.pagi
      : hud.clockMinutes < SHIFT_CLOCK_BALANCE.afternoonEndMinutes
        ? t.cuaca.siang
        : hud.clockMinutes < SHIFT_CLOCK_BALANCE.closingSoonMinutes
          ? t.cuaca.sore
          : t.cuaca.tutup;

  const salinId = async () => {
    if (!idPemain) return;
    try {
      await navigator.clipboard.writeText(idPemain);
      setIdTersalin(true);
      window.setTimeout(() => setIdTersalin(false), 1500);
    } catch {
      // Clipboard ditolak browser: ID tetap terlihat di layar.
    }
  };

  const bukaAplikasi = (a: Aplikasi) => {
    playUiSfx("panel_open", sfxVolume);
    switch (a) {
      case "kontak":
      case "catatan":
      case "resep":
      case "agenda":
      case "simpan":
      case "status":
        setTampilan(a);
        return;
      case "bukuResep":
        setActiveModal("none");
        props.onBukaBukuResep();
        return;
      case "peringkat":
        bukaDariPonsel("leaderboard");
        return;
      case "panduan":
        bukaDariPonsel("how_to_play");
        return;
      case "lencana":
        bukaDariPonsel("badges");
        return;
      case "akun":
        bukaDariPonsel("akun");
        return;
      case "pengaturan":
        bukaDariPonsel("settings");
        return;
      case "tutorial":
        setTampilan("konfirmasi_tutorial");
        return;
      case "keluar":
        setTampilan("konfirmasi_keluar");
        return;
      case "jeda":
        setActiveModal("none");
        props.onJeda();
        return;
    }
  };

  const daftarApl: readonly Aplikasi[] = [
    "kontak",
    "catatan",
    "resep",
    ...(hud.adaLabRacik ? (["bukuResep"] as const) : []),
    "agenda",
    "simpan",
    "peringkat",
    "panduan",
    "tutorial",
    "lencana",
    "akun",
    "status",
  ];

  const masuk = { y: reduceMotion ? 0 : "105%", opacity: reduceMotion ? 0 : 1 };

  return (
    <m.div
      key="ponsel-latar"
      data-ui-modal="true"
      data-ui="ponsel"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: PONSEL_BALANCE.turunMs / 1000 } }}
      className="px-safe-pad fixed inset-0 z-(--z-buku) flex items-end justify-center bg-[var(--px-ink)]/45 p-2 sm:items-center"
      onClick={tutup}
    >
      <m.section
        role="dialog"
        aria-modal="true"
        aria-label={t.tombolAria}
        initial={masuk}
        animate={{ y: 0, opacity: 1 }}
        exit={{ ...masuk, transition: { duration: PONSEL_BALANCE.turunMs / 1000 } }}
        transition={{
          delay: reduceMotion ? 0 : PONSEL_BALANCE.angkatMs / 1000,
          duration: PONSEL_BALANCE.panelMs / 1000,
          ease: [0.2, 0.8, 0.2, 1],
        }}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-[min(94vw,25rem)] flex-col rounded-[1.4rem] border-[3px] border-[var(--px-ink)] bg-[#24305f] p-2 shadow-[6px_6px_0_rgba(28,42,107,0.55)]"
        style={{ height: "min(40rem, 100%)" }}
      >
        {/* Kamera & speaker */}
        <div className="mx-auto mb-1 flex shrink-0 items-center gap-1" aria-hidden="true">
          <span className="h-1.5 w-1.5 rounded-full bg-[#59a8ff]" />
          <span className="h-1 w-12 rounded-full bg-[#0f1638]" />
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[0.9rem] border-2 border-[var(--px-ink)] bg-gradient-to-b from-[var(--px-latar-atas)] to-[var(--px-sterile)] text-[var(--px-ink)]">
          {/* Baris status */}
          <div className="flex shrink-0 items-center justify-between bg-[var(--px-ink)] px-3 py-1 text-[11px] font-bold text-[var(--px-paper)]">
            <span className="font-pixel-num">{formatJam(hud.clockMinutes)}</span>
            <span>{cuaca}</span>
            <span className="flex items-end gap-1" aria-label={t.sinyal}>
              {[3, 5, 7, 9].map((h) => (
                <span key={h} className="w-1 bg-[var(--px-mint)]" style={{ height: `${h}px` }} />
              ))}
              <span className="ml-1 inline-block h-2 w-4 border border-[var(--px-paper)] p-px">
                <span className="block h-full bg-[var(--px-mint)]" style={{ width: `${Math.max(10, Math.min(100, hud.stamina))}%` }} />
              </span>
            </span>
          </div>

          {/* Profil pemain */}
          <div className="flex shrink-0 items-center gap-2 border-b-2 border-[var(--px-ink)]/20 px-3 py-2">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[var(--px-ink)] bg-[var(--px-pink-hi)]">
              <IkonPiksel nama="akun" ukuran={24} />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-bold" data-ui="ponsel-nama">
                {statusAkun === "masuk" && username ? username : t.tamu}
              </p>
              <p className="truncate text-[11px] text-[var(--px-ink-muted)]" data-ui="ponsel-id">
                {idPemain && statusAkun === "masuk" ? formatTeks(t.id, { id: idPemain }) : t.idTamu}
              </p>
            </div>
            {idPemain && statusAkun === "masuk" ? (
              <button
                type="button"
                onClick={salinId}
                className="shrink-0 rounded border-2 border-[var(--px-ink)] bg-[var(--px-paper)] px-1 py-1 text-[10px] font-bold"
              >
                {idTersalin ? t.idTersalin : t.salinId}
              </button>
            ) : null}
            <span className="shrink-0 rounded border-2 border-[var(--px-ink)] bg-[var(--px-gold-hi)] px-1 py-1 text-[10px] font-bold">
              {labelMode}
            </span>
          </div>

          {/* Isi layar */}
          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
            <AnimatePresence mode="wait" initial={false}>
              <m.div
                key={tampilan}
                initial={{ opacity: 0, x: reduceMotion ? 0 : 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduceMotion ? 0 : -12 }}
                transition={{ duration: 0.12 }}
              >
                {tampilan === "beranda" ? (
                  <div className="grid grid-cols-4 gap-x-1 gap-y-3 pt-1" role="list">
                    {daftarApl.map((a) => (
                      <button
                        key={a}
                        type="button"
                        role="listitem"
                        data-apl={a}
                        onClick={() => bukaAplikasi(a)}
                        className="group flex flex-col items-center gap-1 rounded-lg p-1 outline-none focus-visible:ring-2 focus-visible:ring-[var(--px-blue)]"
                      >
                        <span
                          className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--px-ink)] shadow-[2px_2px_0_var(--px-ink)] transition-transform group-hover:-translate-y-0.5 group-active:translate-y-0.5"
                          style={{ backgroundColor: LATAR_APL[a] }}
                        >
                          <IkonPiksel nama={a} />
                        </span>
                        <span className="text-center text-[10px] leading-tight font-bold">{t.apl[a]}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => setTampilan("beranda")}
                      className="self-start rounded border-2 border-[var(--px-ink)] bg-[var(--px-paper)] px-2 py-1 text-[11px] font-bold"
                    >
                      ‹ {t.kembali}
                    </button>
                    {tampilan === "kontak" && <AplKontak {...props} />}
                    {tampilan === "catatan" && <AplCatatan />}
                    {tampilan === "resep" && (
                      <AplResep
                        onBukaBuku={() => {
                          setActiveModal("none");
                          props.onBukaBukuResep();
                        }}
                      />
                    )}
                    {tampilan === "agenda" && <AplAgenda dasarCadangan={selectedDifficulty} />}
                    {tampilan === "simpan" && <AplSimpan onMasuk={() => bukaDariPonsel("akun")} />}
                    {tampilan === "status" && (
                      <AplStatus role={selectedRole} labelMode={labelMode} />
                    )}
                    {tampilan === "konfirmasi_tutorial" && (
                      <Konfirmasi
                        teks={t.tutorialKonfirmasi}
                        onYa={() => {
                          setActiveModal("none");
                          props.onTutorial();
                        }}
                        onBatal={() => setTampilan("beranda")}
                      />
                    )}
                    {tampilan === "konfirmasi_keluar" && (
                      <Konfirmasi
                        teks={t.keluarKonfirmasi}
                        onYa={() => {
                          setActiveModal("none");
                          props.onKeluar();
                        }}
                        onBatal={() => setTampilan("beranda")}
                      />
                    )}
                  </div>
                )}
              </m.div>
            </AnimatePresence>
          </div>

          {/* Bilah bawah */}
          <nav className="flex shrink-0 items-center justify-around bg-[var(--px-ink)] px-2 py-1">
            {(["pengaturan", "jeda", "keluar"] as const).map((a) => (
              <button
                key={a}
                type="button"
                data-apl={`bawah-${a}`}
                aria-label={t.apl[a]}
                title={t.apl[a]}
                onClick={() => bukaAplikasi(a)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--px-paper)]/90 outline-none focus-visible:ring-2 focus-visible:ring-[var(--px-gold)]"
              >
                <IkonPiksel nama={a} ukuran={20} />
              </button>
            ))}
            <button
              type="button"
              data-ui="ponsel-tutup"
              onClick={tutup}
              aria-label={t.tutupAria}
              title={t.tutupAria}
              className="rounded-full border-2 border-[var(--px-paper)] px-3 py-1 text-[11px] font-bold text-[var(--px-paper)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--px-gold)]"
            >
              {t.tutup}
            </button>
          </nav>
        </div>
      </m.section>
    </m.div>
  );
}

/* ---------- Aplikasi ---------- */

function useTeks() {
  const locale = useGameStore((s) => s.locale);
  return ambilTeks(locale);
}

function Kartu({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border-2 border-[var(--px-ink)] bg-[var(--px-paper)] p-2 text-xs">{children}</div>;
}

function AplKontak({ hubungiUnit, sisaJedaBantuan }: PonselGameProps) {
  const d = useTeks();
  const t = d.ponsel.kontak;
  const [jeda, setJeda] = useState(() => sisaJedaBantuan());
  const [pesan, setPesan] = useState<string | null>(null);

  return (
    <>
      <h3 className="text-sm font-bold">{t.judul}</h3>
      <p className="text-[11px] text-[var(--px-ink-muted)]">{t.ringkas}</p>
      {pesan ? (
        <p role="status" className="rounded border-2 border-[var(--px-mint-shad)] bg-[var(--px-mint-hi)] px-2 py-1 text-[11px] font-bold">
          {pesan}
        </p>
      ) : null}
      <ul className="flex flex-col gap-1">
        {STAFF_CHARACTER_IDS.map((staf) => {
          const sisa = jeda[staf];
          return (
            <li key={staf}>
              <Kartu>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{d.gameplay.namaStaf[staf]}</p>
                    <p className="text-[10px] text-[var(--px-ink-muted)]">{t.unit[staf]}</p>
                    <p className="text-[10px]">{t.bantuan[staf]}</p>
                  </div>
                  <button
                    type="button"
                    data-staf={staf}
                    disabled={sisa > 0}
                    onClick={() => {
                      const h = hubungiUnit(staf);
                      if (h.ok) setPesan(h.pesan);
                      setJeda(sisaJedaBantuan());
                    }}
                    className="shrink-0 rounded border-2 border-[var(--px-ink)] bg-[var(--px-mint)] px-2 py-1 text-[11px] font-bold disabled:bg-[var(--px-sterile-shad)] disabled:opacity-70"
                  >
                    {sisa > 0 ? formatTeks(t.jeda, { detik: sisa }) : t.panggil}
                  </button>
                </div>
              </Kartu>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function AplCatatan() {
  const d = useTeks();
  const t = d.ponsel.catatan;
  const [isi, setIsi] = useState(bacaCatatan);
  const simpan = (v: string) => {
    const bersih = v.slice(0, PONSEL_BALANCE.catatanMaks);
    setIsi(bersih);
    try {
      if (bersih) window.localStorage.setItem(KUNCI_CATATAN, bersih);
      else window.localStorage.removeItem(KUNCI_CATATAN);
    } catch {
      // Penyimpanan penuh/diblokir: catatan tetap ada selama HP terbuka.
    }
  };
  return (
    <>
      <h3 className="text-sm font-bold">{t.judul}</h3>
      <textarea
        value={isi}
        maxLength={PONSEL_BALANCE.catatanMaks}
        onChange={(e) => simpan(e.target.value)}
        placeholder={t.placeholder}
        aria-label={t.judul}
        rows={8}
        className="w-full resize-none rounded-lg border-2 border-[var(--px-ink)] bg-[var(--px-paper)] p-2 text-xs"
      />
      <div className="flex items-center justify-between text-[10px] text-[var(--px-ink-muted)]">
        <span>{t.tersimpan}</span>
        <span>{formatTeks(t.sisa, { n: PONSEL_BALANCE.catatanMaks - isi.length })}</span>
      </div>
      {isi ? (
        <button
          type="button"
          onClick={() => simpan("")}
          className="self-start rounded border-2 border-[var(--px-ink)] bg-[var(--px-red-tint)] px-2 py-1 text-[11px] font-bold"
        >
          {t.hapus}
        </button>
      ) : null}
    </>
  );
}

function AplResep({ onBukaBuku }: { onBukaBuku: () => void }) {
  const d = useTeks();
  const t = d.ponsel.resep;
  const hud = useGameStore((s) => s.hud);
  const chip = hud.activeOrderChip;
  return (
    <>
      <h3 className="text-sm font-bold">{t.judul}</h3>
      <Kartu>
        <p className="text-[10px] font-bold text-[var(--px-ink-muted)]">{t.tugas}</p>
        <p>{hud.currentTaskText}</p>
      </Kartu>
      <Kartu>
        <p className="text-[10px] font-bold text-[var(--px-ink-muted)]">{t.tiket}</p>
        {chip ? (
          <p>
            <strong>{chip.title}</strong>
            {chip.subtitle ? <span className="block text-[11px]">{chip.subtitle}</span> : null}
          </p>
        ) : (
          <p>{t.tidakAda}</p>
        )}
      </Kartu>
      {hud.carriedItemLabel ? (
        <Kartu>
          <p className="text-[10px] font-bold text-[var(--px-ink-muted)]">{t.dibawa}</p>
          <p>{hud.carriedItemLabel}</p>
        </Kartu>
      ) : null}
      {hud.adaLabRacik ? (
        <button
          type="button"
          onClick={onBukaBuku}
          className="self-start rounded border-2 border-[var(--px-ink)] bg-[var(--px-pink-hi)] px-2 py-1 text-[11px] font-bold"
        >
          {t.bukaBuku}
        </button>
      ) : (
        <p className="text-[10px] text-[var(--px-ink-muted)]">{t.tanpaLab}</p>
      )}
    </>
  );
}

function AplAgenda({ dasarCadangan }: { dasarCadangan: DifficultyId }) {
  const d = useTeks();
  const k = d.kampanye;
  const kampanye = useKampanyeStore((s) => s.kampanye);
  const dasar = kampanye?.tingkatDasar ?? dasarCadangan;
  const berjalan = kampanye ? hariBerjalan(kampanye) : null;
  const hari = useMemo(
    () => Array.from({ length: KAMPANYE_BALANCE.jumlahHari }, (_, i) => aturanHari(dasar, (i + 1) as NomorHari)),
    [dasar],
  );
  return (
    <>
      <h3 className="text-sm font-bold">{d.ponsel.apl.agenda}</h3>
      {kampanye && berjalan === null ? (
        <Kartu>
          <p className="font-bold">{k.tamatJudul}</p>
          <p>{formatTeks(k.tamatTeks, { skor: totalSkor(kampanye), bintang: totalBintang(kampanye) })}</p>
        </Kartu>
      ) : null}
      <ol className="flex flex-col gap-1">
        {hari.map((a, i) => {
          const selesai = kampanye?.riwayat[i];
          const kini = berjalan === a.hari;
          return (
            <li
              key={a.hari}
              data-hari={a.hari}
              className={`rounded-lg border-2 p-2 text-xs ${kini ? "border-[var(--px-blue)] bg-[var(--px-gold-hi)]" : "border-[var(--px-ink)] bg-[var(--px-paper)]"} ${!selesai && !kini && kampanye ? "opacity-75" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold">
                  {formatTeks(k.hariKe, { n: a.hari })} · {k.hari[i]!.nama}
                </p>
                <span className="shrink-0 text-[10px] font-bold">{d.difficulties[a.tingkat].name}</span>
              </div>
              <p className="text-[10px]">{k.hari[i]!.ringkas}</p>
              <p className="text-[10px] text-[var(--px-ink-muted)]">
                {k.eventHariIni}: {formatTeks(k.sekitarJam, { jam: formatJam(a.jamEventKhusus) })}
              </p>
              {selesai ? (
                <p className="text-[10px] font-bold text-[var(--px-mint-shad)]">
                  {"★".repeat(selesai.bintang)}
                  {"☆".repeat(3 - selesai.bintang)} · {selesai.skor}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function AplSimpan({ onMasuk }: { onMasuk: () => void }) {
  const d = useTeks();
  const t = d.ponsel.simpan;
  const r = d.kampanye.rekap;
  const statusAkun = useGameStore((s) => s.statusAkun);
  const kampanye = useKampanyeStore((s) => s.kampanye);
  const autoSimpan = useKampanyeStore((s) => s.autoSimpan);
  const statusSimpan = useKampanyeStore((s) => s.statusSimpan);
  const terakhir = useKampanyeStore((s) => s.terakhirDisimpan);
  const simpanSekarang = useKampanyeStore((s) => s.simpanSekarang);
  const setAutoSimpan = useKampanyeStore((s) => s.setAutoSimpan);

  if (statusAkun !== "masuk") {
    return (
      <>
        <h3 className="text-sm font-bold">{t.judul}</h3>
        <Kartu>{t.perluMasuk}</Kartu>
        <button
          type="button"
          onClick={onMasuk}
          className="self-start rounded border-2 border-[var(--px-ink)] bg-[var(--px-mint)] px-2 py-1 text-[11px] font-bold"
        >
          {t.masuk}
        </button>
      </>
    );
  }

  const waktu = terakhir ? new Date(terakhir).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : null;
  return (
    <>
      <h3 className="text-sm font-bold">{t.judul}</h3>
      {!kampanye ? <Kartu>{t.bukanKampanye}</Kartu> : <p className="text-[10px]">{t.catatanHariBerjalan}</p>}
      <button
        type="button"
        data-ui="ponsel-simpan-manual"
        disabled={!kampanye || statusSimpan === "menyimpan"}
        onClick={() => void simpanSekarang()}
        className="self-start rounded border-2 border-[var(--px-ink)] bg-[var(--px-mint)] px-2 py-1 text-[11px] font-bold disabled:opacity-60"
      >
        {statusSimpan === "menyimpan" ? r.menyimpan : t.manual}
      </button>
      <Kartu>
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold">{t.auto}</span>
          <button
            type="button"
            role="switch"
            aria-checked={autoSimpan}
            data-ui="ponsel-simpan-otomatis"
            disabled={statusSimpan === "menyimpan"}
            onClick={() => void setAutoSimpan(!autoSimpan)}
            className={`shrink-0 rounded-full border-2 border-[var(--px-ink)] px-2 py-1 text-[11px] font-bold ${autoSimpan ? "bg-[var(--px-mint)]" : "bg-[var(--px-sterile-shad)]"}`}
          >
            {autoSimpan ? t.autoNyala : t.autoMati}
          </button>
        </div>
      </Kartu>
      <p role="status" className="text-[10px] text-[var(--px-ink-muted)]">
        {statusSimpan === "gagal"
          ? r.gagalSimpan
          : statusSimpan === "tersimpan"
            ? r.tersimpan
            : waktu
              ? formatTeks(t.terakhir, { waktu })
              : t.belum}
      </p>
    </>
  );
}

function AplStatus({ role, labelMode }: { role: keyof ReturnType<typeof ambilTeks>["roles"]; labelMode: string }) {
  const d = useTeks();
  const t = d.ponsel.status;
  const hud = useGameStore((s) => s.hud);
  const tingkat = useGameStore((s) => s.hud.recap?.difficulty);
  // Selector harus mengembalikan nilai stabil: objek baru tiap render membuat React render ulang tanpa henti.
  const tingkatHariIni = useKampanyeStore((s) => s.aturanHariIni()?.tingkat ?? null);
  const dasar = useGameStore((s) => s.selectedDifficulty);
  const baris: readonly [string, string | number][] = [
    [t.mode, labelMode],
    [t.unit, d.roles[role].name],
    [t.kesulitan, d.difficulties[tingkat ?? tingkatHariIni ?? dasar].name],
    [t.dilayani, hud.served],
    [t.kesalahan, hud.mistakes],
    [t.antrean, hud.queuedCount],
  ];
  return (
    <>
      <h3 className="text-sm font-bold">{t.judul}</h3>
      <Kartu>
        <dl className="grid grid-cols-2 gap-x-2 gap-y-1">
          {baris.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-[var(--px-ink-muted)]">{k}</dt>
              <dd className="text-right font-bold">{v}</dd>
            </div>
          ))}
        </dl>
      </Kartu>
    </>
  );
}

function Konfirmasi({ teks, onYa, onBatal }: { teks: string; onYa: () => void; onBatal: () => void }) {
  const d = useTeks();
  return (
    <Kartu>
      <p className="mb-2">{teks}</p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onYa}
          className="rounded border-2 border-[var(--px-ink)] bg-[var(--px-red-hi)] px-2 py-1 text-[11px] font-bold"
        >
          {d.ponsel.ya}
        </button>
        <button
          type="button"
          onClick={onBatal}
          className="rounded border-2 border-[var(--px-ink)] bg-[var(--px-paper)] px-2 py-1 text-[11px] font-bold"
        >
          {d.ponsel.batal}
        </button>
      </div>
    </Kartu>
  );
}
