"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { m } from "framer-motion";
import { playUiSfx } from "@/lib/game/audio";
import { LAB_BALANCE } from "@/lib/game/balance";
import type {
  ActiveGameplayModal,
  GameplayModalAction,
} from "@/lib/game/gameplay-types";
import { isConfirmCode, parseDigitCode } from "@/lib/game/input";
import {
  bahanSedangDitakar,
  batasTakar,
  buatRingkasan,
  buatStateRacik,
  nilaiRacik,
  reduksiRacik,
  type StateRacik,
  type TahapRacik,
  targetBahan,
} from "@/lib/game/racik";
import {
  ambilResep,
  namaBahan,
  type Resep,
  WADAH_BENTUK,
  type WadahSediaan,
} from "@/lib/game/recipes";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { PanelBukuSaku } from "./BukuResep";
import type { ModalKeyCodeHandler } from "./GameStage";
import { ikonBahanKimia, ikonBentukSediaan, ikonWadahSediaan } from "./HpModal";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  type PixelIconName,
  PixelSegmentedBar,
} from "./ui/PixelUI";

type ModalLab = Extract<ActiveGameplayModal, { kind: "lab_racik" }>;

interface LabRacikModalProps {
  modal: ModalLab;
  onAction: (action: GameplayModalAction) => void;
  kunciRef: { current: ModalKeyCodeHandler | null };
}

const URUTAN_TAHAP: readonly Exclude<TahapRacik, "selesai">[] = [
  "ambil",
  "takar",
  "campur",
  "kemas",
];

const IKON_TAHAP: Record<Exclude<TahapRacik, "selesai">, PixelIconName> = {
  ambil: "box",
  takar: "pill",
  campur: "rotate",
  kemas: "check",
};

const SEMUA_WADAH: readonly WadahSediaan[] = ["botol", "pot", "sachet"];
const JEDA_ADUK_MS = 100;

function teksPesan(state: StateRacik): string | null {
  const p = state.pesan;
  if (!p) return null;
  const t = ambilTeks().lab.pesan;
  switch (p.jenis) {
    case "salah_ambil":
      return formatTeks(t.salahAmbil, { bahan: namaBahan(p.bahan) });
    case "sudah_diambil":
      return formatTeks(t.sudahDiambil, { bahan: namaBahan(p.bahan) });
    case "takaran_kosong":
      return t.takaranKosong;
    case "salah_wadah":
      return t.salahWadah;
    case "salah_etiket":
      return t.salahEtiket;
  }
}

/**
 * Mini-game Lab Racik yang disederhanakan & berbasis ikon visual:
 * 1) Ambil bahan (slot resep berurutan + highlight bahan wajib di rak)
 * 2) Takar (zona hijau target + status PAS/Kurang/Lebih + tombol isi cepat)
 * 3) Campur (indikator aduk visual + bar berubah hijau saat homogen)
 * 4) Kemas & etiket (ikon wadah + lencana COCOK)
 * Dilengkapi akses langsung ke Buku Resep (Perpustakaan Online) di HP karakter.
 */
export function LabRacikModal({
  modal,
  onAction,
  kunciRef,
}: LabRacikModalProps) {
  const t = ambilTeks().lab;
  const sfxVolume = useGameStore((s) => (s.isMuted ? 0 : s.sfxVolume));
  const difficulty = useGameStore((s) => s.selectedDifficulty);
  const toggleHpOpen = useGameStore((s) => s.toggleHpOpen);
  const [state, kirim] = useReducer(reduksiRacik, modal.resepId, (id) =>
    buatStateRacik(id, Math.random, modal.kali),
  );
  const [sakuTerbuka, setSakuTerbuka] = useState(false);
  const resep = ambilResep(state.resepId);
  const resepDibuka = modal.resepTerbuka.includes(state.resepId);
  const ditakar = bahanSedangDitakar(state);
  const targetDitakar = ditakar ? targetBahan(ditakar, state.kali) : 0;

  const intervalAduk = useRef<number | null>(null);
  const hentikanAduk = useCallback(() => {
    if (intervalAduk.current !== null) {
      window.clearInterval(intervalAduk.current);
      intervalAduk.current = null;
    }
  }, []);
  const mulaiAduk = useCallback(() => {
    if (intervalAduk.current !== null) return;
    const tambah = (LAB_BALANCE.campur.perDetikTahan * JEDA_ADUK_MS) / 1000;
    intervalAduk.current = window.setInterval(() => {
      kirim({ type: "aduk", tambah });
    }, JEDA_ADUK_MS);
  }, []);
  useEffect(() => hentikanAduk, [hentikanAduk]);
  useEffect(() => {
    if (state.tahap !== "campur") hentikanAduk();
  }, [state.tahap, hentikanAduk]);

  const prevPesan = useRef(state.pesan);
  useEffect(() => {
    if (state.pesan && state.pesan !== prevPesan.current) {
      playUiSfx("error", sfxVolume);
    }
    prevPesan.current = state.pesan;
  }, [state.pesan, sfxVolume]);

  const hasil =
    state.tahap === "selesai"
      ? nilaiRacik(buatRingkasan(state, 0), difficulty)
      : null;

  const selesai = () => {
    playUiSfx("confirm", sfxVolume);
    onAction({ type: "selesai_racik", ringkasan: buatRingkasan(state, 0) });
  };
  const tinggalkan = () => {
    hentikanAduk();
    onAction({ type: "tinggalkan_racik" });
  };
  const ketukAduk = () => {
    playUiSfx("hover", sfxVolume);
    kirim({ type: "aduk", tambah: LAB_BALANCE.campur.perKetuk });
  };

  useEffect(() => {
    kunciRef.current = (code) => {
      const digit = parseDigitCode(code);
      if (code === "KeyR") {
        setSakuTerbuka((v) => !v);
        return true;
      }
      if (code === "KeyB") {
        toggleHpOpen();
        return true;
      }
      switch (state.tahap) {
        case "ambil": {
          if (digit !== null && digit >= 1 && digit <= state.rak.length) {
            const bahan = state.rak[digit - 1];
            if (bahan) kirim({ type: "ambil", bahan });
            return true;
          }
          return false;
        }
        case "takar": {
          if (
            code === "ArrowLeft" ||
            code === "ArrowDown" ||
            code === "Minus" ||
            code === "NumpadSubtract"
          ) {
            kirim({ type: "takar_ubah", delta: -LAB_BALANCE.takar.langkah });
            return true;
          }
          if (
            code === "ArrowRight" ||
            code === "ArrowUp" ||
            code === "Equal" ||
            code === "NumpadAdd"
          ) {
            kirim({ type: "takar_ubah", delta: LAB_BALANCE.takar.langkah });
            return true;
          }
          if (isConfirmCode(code)) {
            kirim({ type: "takar_konfirmasi" });
            return true;
          }
          return false;
        }
        case "campur": {
          if (code === "Space" || isConfirmCode(code)) {
            ketukAduk();
            return true;
          }
          return false;
        }
        case "kemas": {
          if (
            digit !== null &&
            digit >= 1 &&
            digit <= SEMUA_WADAH.length &&
            state.wadah === null
          ) {
            const wadah = SEMUA_WADAH[digit - 1];
            if (wadah) kirim({ type: "kemas_wadah", wadah });
            return true;
          }
          if (
            digit !== null &&
            digit >= 1 &&
            digit <= state.opsiEtiket.length &&
            state.wadah !== null
          ) {
            const resepId = state.opsiEtiket[digit - 1];
            if (resepId) kirim({ type: "kemas_etiket", resepId });
            return true;
          }
          return false;
        }
        case "selesai": {
          if (isConfirmCode(code)) {
            selesai();
            return true;
          }
          return false;
        }
      }
    };
    return () => {
      kunciRef.current = null;
    };
  });

  if (!resep) return null;
  const pesan = teksPesan(state);
  const indeksTahap =
    state.tahap === "selesai" ? 4 : URUTAN_TAHAP.indexOf(state.tahap);

  const nilaiSekarang = ditakar ? (state.takaran[ditakar.id] ?? 0) : 0;
  const maksSlider = ditakar ? batasTakar(targetDitakar) : 1;
  const selisihTakar = ditakar ? nilaiSekarang - targetDitakar : 0;
  const takarPas =
    ditakar !== null &&
    nilaiSekarang > 0 &&
    Math.abs(selisihTakar) <= ditakar.toleransi;
  const jumlahBahan = resep.bahan.length;
  const progresTahap =
    state.tahap === "ambil"
      ? formatTeks(t.visual.progresAmbil, {
          n: state.diambil.length,
          total: jumlahBahan,
        })
      : state.tahap === "takar"
        ? formatTeks(t.visual.progresTakar, {
            n: Math.min(jumlahBahan, state.indeksTakar + 1),
            total: jumlahBahan,
          })
        : state.tahap === "campur"
          ? formatTeks(t.visual.progresCampur, {
              persen: Math.round(state.homogen * 100),
            })
          : state.tahap === "kemas"
            ? formatTeks(t.visual.progresKemas, {
                n: (state.wadah ? 1 : 0) + (state.etiket ? 1 : 0),
              })
            : null;
  const zonaKiriPersen = ditakar
    ? Math.max(0, ((targetDitakar - ditakar.toleransi) / maksSlider) * 100)
    : 0;
  const zonaLebarPersen = ditakar
    ? Math.min(
        100 - zonaKiriPersen,
        ((ditakar.toleransi * 2) / maksSlider) * 100,
      )
    : 0;
  const wadahBenar = WADAH_BENTUK[resep.bentuk];

  return (
    <m.div
      key={`lab-racik-${modal.sesi}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={PIXEL_STEP_TRANSITION}
      data-ui-modal="true"
      data-ui="lab-racik"
      data-tahap={state.tahap}
      className="px-safe-pad fixed inset-0 z-(--z-modal) flex items-center justify-center bg-[var(--px-ink)]/85 p-2 sm:p-3"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.judulLab}
        className="px-panel-clinical flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden text-left"
      >
        {/* Header: Nama Sediaan + Ikon Bentuk + Tombol HP Resep, Buku Saku, & Tinggalkan */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] bg-[#4E3A6E] px-3 py-2 text-[var(--px-paper)]">
          <div className="flex min-w-0 items-center gap-2">
            <PixelIcon name={ikonBentukSediaan(resep.bentuk)} size={24} />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold">
                {t.judulLab}: {resep.nama}
                {state.kali > 1 ? (
                  <span
                    data-ui="label-grosir"
                    className="ml-1 border border-[var(--px-ink)] bg-[var(--px-gold-hi)] px-1 text-xs text-[var(--px-ink)]"
                  >
                    {formatTeks(t.grosirLabel, { kali: state.kali })}
                  </span>
                ) : null}
              </h2>
              <p className="truncate text-xs text-[#DDD3EC]">
                {formatTeks(t.untuk, {
                  pemesan: modal.pemesan,
                  kode: modal.kode,
                })}{" "}
                · {t.bentuk[resep.bentuk]}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <PixelButton
              variant="secondary"
              sfxCue="panel_open"
              data-ui="tombol-hp-lab"
              onClick={toggleHpOpen}
              className="min-h-11"
            >
              <PixelIcon name="phone" size={16} />
              <span className="ml-1 text-xs">{t.visual.tombolHpResep}</span>
            </PixelButton>
            <PixelButton
              variant={sakuTerbuka ? "primary" : "secondary"}
              selected={sakuTerbuka}
              data-ui="tombol-buku-saku-lab"
              aria-pressed={sakuTerbuka}
              onClick={() => setSakuTerbuka((v) => !v)}
              className="min-h-11"
            >
              <PixelIcon name="book" size={16} />
              <span className="ml-1 hidden text-xs sm:inline">
                {t.buku.tombolBuka}
              </span>
            </PixelButton>
            <PixelButton
              variant="slate"
              sfxCue="panel_close"
              data-ui="tombol-tinggalkan-racik"
              onClick={tinggalkan}
              className="min-h-11"
            >
              <span className="text-xs">{t.tombolTinggalkan}</span>
            </PixelButton>
          </div>
        </div>

        {/* Indikator 4 Langkah Visual Berikon */}
        <ol className="flex shrink-0 gap-1 border-b-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-2 py-1">
          {URUTAN_TAHAP.map((tahap, i) => (
            <li
              key={tahap}
              aria-current={i === indeksTahap ? "step" : undefined}
              className={`flex min-w-0 flex-1 items-center justify-center gap-1 border border-[var(--px-ink)] px-1 py-1 text-center text-xs font-bold leading-tight ${
                i < indeksTahap
                  ? "bg-[var(--px-mint)] text-[var(--px-ink)]"
                  : i === indeksTahap
                    ? "bg-[var(--px-gold-hi)] text-[var(--px-ink)]"
                    : "bg-[var(--px-ink-muted)] text-[var(--px-sterile-shad)]"
              }`}
            >
              <PixelIcon
                name={i < indeksTahap ? "check" : IKON_TAHAP[tahap]}
                size={16}
              />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {i + 1}. {t.tahap[tahap]}
              </span>
            </li>
          ))}
        </ol>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2 sm:flex-row">
          <div className="min-w-0 flex-1 space-y-2">
            {/* Pita Petunjuk: nomor langkah + satu kalimat aksi + progres langkah ini */}
            <div
              data-ui="petunjuk-racik"
              className="px-inset flex items-center gap-2 p-2 text-[var(--px-ink)]"
            >
              <PixelIcon
                name={
                  state.tahap === "selesai"
                    ? "star-full"
                    : IKON_TAHAP[state.tahap]
                }
                size={24}
              />
              <div className="min-w-0 flex-1">
                {state.tahap !== "selesai" ? (
                  <p className="text-xs font-bold text-[var(--px-slate)]">
                    {formatTeks(t.visual.langkahKe, {
                      n: indeksTahap + 1,
                      total: URUTAN_TAHAP.length,
                    })}
                  </p>
                ) : null}
                <p className="text-sm font-bold leading-tight [overflow-wrap:anywhere]">
                  {state.tahap === "takar" && ditakar
                    ? formatTeks(t.petunjuk.takar, {
                        bahan: namaBahan(ditakar.id),
                      })
                    : t.petunjuk[state.tahap]}
                </p>
              </div>
              {progresTahap ? (
                <span
                  data-ui="progres-tahap"
                  className="font-pixel-num shrink-0 border-2 border-[var(--px-ink)] bg-[var(--px-gold-hi)] px-2 py-1 text-xs font-bold text-[var(--px-ink)]"
                >
                  {progresTahap}
                </span>
              ) : null}
            </div>

            {state.kali > 1 && state.tahap === "takar" && ditakar ? (
              <p
                data-ui="petunjuk-grosir"
                className="border-2 border-[var(--px-ink)] bg-[var(--px-gold-hi)] px-2 py-1 text-xs font-bold text-[var(--px-ink)]"
              >
                {formatTeks(t.grosirPetunjuk, {
                  kali: state.kali,
                  toleransi: ditakar.toleransi,
                })}
              </p>
            ) : null}

            {pesan ? (
              <p
                role="alert"
                data-ui="pesan-racik"
                className="flex items-center gap-1 border-2 border-[var(--px-ink)] bg-[#F2B8B0] px-2 py-1 text-xs font-bold text-[#5C1712] sm:text-sm"
              >
                <PixelIcon name="alert" size={16} />
                <span>{pesan}</span>
              </p>
            ) : null}

            {state.tahap === "ambil" ? (
              <TahapAmbil
                state={state}
                resep={resep}
                onAmbil={(bahan) => {
                  const benar = resep.bahan.some((b) => b.id === bahan);
                  if (benar) playUiSfx("confirm", sfxVolume);
                  kirim({ type: "ambil", bahan });
                }}
              />
            ) : null}

            {state.tahap === "takar" && ditakar ? (
              <div
                className="px-inset space-y-2 p-2 text-[var(--px-ink)]"
                data-ui="takar"
              >
                {/* Header bahan yang sedang ditakar + Target jelas + Lencana Status PAS */}
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="flex items-center gap-1 text-sm font-bold">
                    <PixelIcon name={ikonBahanKimia(ditakar.id)} size={20} />
                    <span>{namaBahan(ditakar.id)}</span>
                    <span className="border border-[var(--px-ink)] bg-[var(--px-gold-hi)] px-1 py-1 text-xs font-bold text-[var(--px-ink)]">
                      {formatTeks(t.visual.targetTakar, {
                        nilai: targetDitakar,
                        toleransi: ditakar.toleransi,
                      })}
                    </span>
                  </span>

                  <div className="flex items-center gap-1">
                    <span
                      className={`border border-[var(--px-ink)] px-1 py-1 text-xs font-bold ${
                        takarPas
                          ? "bg-[var(--px-mint)] text-[var(--px-ink)]"
                          : selisihTakar > ditakar.toleransi
                            ? "bg-[#F2B8B0] text-[#5C1712]"
                            : "bg-[var(--px-sterile)] text-[var(--px-ink)]"
                      }`}
                    >
                      {takarPas
                        ? t.visual.statusPas
                        : selisihTakar > ditakar.toleransi
                          ? t.visual.statusLebih
                          : t.visual.statusKurang}
                    </span>
                    <span
                      data-ui="takaran-terkini"
                      className="font-pixel-num text-base font-bold text-[var(--px-slate)]"
                    >
                      {formatTeks(t.takaranTerkini, {
                        nilai: nilaiSekarang,
                      })}
                    </span>
                  </div>
                </div>

                {/* Penggeser dengan Zona Hijau Target Visual */}
                <div className="relative py-1">
                  <div
                    aria-hidden="true"
                    data-ui="zona-target-visual"
                    className="pointer-events-none absolute top-1 h-9 border-x-2 border-[#2A6F4E] bg-[var(--px-mint)]/45"
                    style={{
                      left: `${zonaKiriPersen}%`,
                      width: `${Math.max(4, zonaLebarPersen)}%`,
                    }}
                  />
                  <input
                    type="range"
                    min={0}
                    max={maksSlider}
                    step={LAB_BALANCE.takar.langkah}
                    value={nilaiSekarang}
                    aria-label={formatTeks(t.takarPenggeser, {
                      bahan: namaBahan(ditakar.id),
                    })}
                    onChange={(e) =>
                      kirim({
                        type: "takar_set",
                        nilai: Number(e.currentTarget.value),
                      })
                    }
                    className="relative z-10 h-11 w-full accent-[#4E3A6E]"
                  />
                  {resepDibuka ? (
                    <span
                      data-ui="garis-target"
                      title={t.garisTarget}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 z-20 h-11 w-1 -translate-x-1/2 bg-[#E05A47]"
                      style={{
                        left: `${(targetDitakar / maksSlider) * 100}%`,
                      }}
                    />
                  ) : null}
                </div>

                {/* Kontrol Takar: - / Isi Cepat / Konfirmasi / + */}
                <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                  <PixelButton
                    variant="secondary"
                    aria-label={t.takarKurang}
                    data-ui="takar-kurang"
                    onClick={() =>
                      kirim({
                        type: "takar_ubah",
                        delta: -LAB_BALANCE.takar.langkah,
                      })
                    }
                    className="min-h-11"
                  >
                    −
                  </PixelButton>
                  <PixelButton
                    variant="secondary"
                    data-ui="takar-isi-cepat"
                    onClick={() => {
                      playUiSfx("click", sfxVolume);
                      kirim({ type: "takar_set", nilai: targetDitakar });
                    }}
                    className="min-h-11 text-xs"
                  >
                    {formatTeks(t.visual.isiTargetCepat, {
                      nilai: targetDitakar,
                    })}
                  </PixelButton>
                  <PixelButton
                    variant="secondary"
                    aria-label={t.takarTambah}
                    data-ui="takar-tambah"
                    onClick={() =>
                      kirim({
                        type: "takar_ubah",
                        delta: LAB_BALANCE.takar.langkah,
                      })
                    }
                    className="min-h-11"
                  >
                    +
                  </PixelButton>
                  <PixelButton
                    variant="primary"
                    selected={takarPas}
                    data-ui="takar-pas"
                    onClick={() => {
                      playUiSfx("confirm", sfxVolume);
                      kirim({ type: "takar_konfirmasi" });
                    }}
                    className={`min-h-11 text-xs ${
                      takarPas
                        ? "shadow-[0_0_0_2px_var(--px-gold)] motion-safe:animate-pulse"
                        : ""
                    }`}
                  >
                    <PixelIcon name="check" size={16} />
                    <span>{t.takarPas}</span>
                  </PixelButton>
                </div>
              </div>
            ) : null}

            {state.tahap === "campur" ? (
              <div
                className="px-inset space-y-2 p-2 text-[var(--px-ink)]"
                data-ui="campur"
              >
                <div className="flex items-center justify-between">
                  <p className="flex items-center gap-1 text-sm font-bold" data-ui="homogen">
                    <PixelIcon name="rotate" size={20} />
                    <span>
                      {formatTeks(t.homogen, {
                        persen: Math.round(state.homogen * 100),
                      })}
                    </span>
                  </p>
                  <span className="font-pixel-num border border-[var(--px-ink)] bg-[var(--px-paper)] px-2 py-1 text-xs font-bold">
                    {Math.round(state.homogen * 100)}% / 100%
                  </span>
                </div>
                <PixelSegmentedBar
                  value={Math.round(state.homogen * 100)}
                  max={100}
                  fillHex={state.homogen >= 0.75 ? "#5BB393" : "#7A5BA0"}
                  hiHex={state.homogen >= 0.75 ? "#9BE3C6" : "#B9A2DA"}
                />
                <div className="grid grid-cols-2 gap-1">
                  <PixelButton
                    variant="primary"
                    data-ui="tombol-aduk"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      mulaiAduk();
                    }}
                    onPointerUp={hentikanAduk}
                    onPointerCancel={hentikanAduk}
                    onPointerLeave={hentikanAduk}
                    className="min-h-14 touch-none select-none"
                  >
                    <PixelIcon name="rotate" size={20} />
                    <span className="ml-1">{t.aduk}</span>
                  </PixelButton>
                  <PixelButton
                    variant="secondary"
                    data-ui="tombol-ketuk"
                    onClick={ketukAduk}
                    className="min-h-14"
                  >
                    <PixelIcon name="play" size={16} />
                    <span>{t.ketuk}</span>
                  </PixelButton>
                </div>
              </div>
            ) : null}

            {state.tahap === "kemas" ? (
              <div
                className="px-inset space-y-2 p-2 text-[var(--px-ink)]"
                data-ui="kemas"
              >
                <h3 className="text-xs font-bold">{t.wadahJudul}</h3>
                <div className="grid grid-cols-3 gap-1">
                  {SEMUA_WADAH.map((w, i) => {
                    const cocok = w === wadahBenar;
                    return (
                      <PixelButton
                        key={w}
                        variant={state.wadah === w ? "primary" : "secondary"}
                        selected={state.wadah === w}
                        disabled={state.wadah !== null}
                        data-ui="pilih-wadah"
                        data-wadah={w}
                        onClick={() => kirim({ type: "kemas_wadah", wadah: w })}
                        className={`min-h-11 text-xs ${
                          cocok && state.wadah === null
                            ? "shadow-[0_0_0_2px_var(--px-gold)]"
                            : ""
                        }`}
                      >
                        <PixelIcon name={ikonWadahSediaan(w)} size={16} />
                        <span>
                          {state.wadah === null ? `${i + 1}. ` : ""}
                          {t.wadah[w]}
                        </span>
                        {cocok && state.wadah === null ? (
                          <span className="ml-auto border border-[var(--px-ink)] bg-[var(--px-gold-hi)] px-1 text-xs font-bold text-[var(--px-ink)]">
                            ✓
                          </span>
                        ) : null}
                      </PixelButton>
                    );
                  })}
                </div>
                <h3 className="text-xs font-bold">{t.etiketJudul}</h3>
                <div className="grid gap-1 sm:grid-cols-3">
                  {state.opsiEtiket.map((id, i) => {
                    const cocokEtiket = id === resep.id;
                    return (
                      <PixelButton
                        key={id}
                        variant={state.etiket === id ? "primary" : "secondary"}
                        selected={state.etiket === id}
                        disabled={state.wadah === null || state.etiket !== null}
                        data-ui="pilih-etiket"
                        data-resep={id}
                        onClick={() =>
                          kirim({ type: "kemas_etiket", resepId: id })
                        }
                        className={`min-h-11 text-xs ${
                          cocokEtiket &&
                          state.wadah !== null &&
                          state.etiket === null
                            ? "shadow-[0_0_0_2px_var(--px-gold)]"
                            : ""
                        }`}
                      >
                        <PixelIcon name="rx" size={16} />
                        <span className="min-w-0 leading-tight [overflow-wrap:anywhere]">
                          {state.wadah !== null && state.etiket === null
                            ? `${i + 1}. `
                            : ""}
                          {ambilResep(id)?.nama ?? id}
                        </span>
                      </PixelButton>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {state.tahap === "selesai" && hasil ? (
              <div
                className="px-inset space-y-2 p-2 text-center text-[var(--px-ink)]"
                data-ui="hasil-racik"
                data-bintang={hasil.bintang}
              >
                <h3 className="text-base font-bold">{t.hasilJudul}</h3>
                <div
                  className="flex justify-center gap-1"
                  role="img"
                  aria-label={formatTeks(t.hasilBintang, {
                    bintang: hasil.bintang,
                  })}
                >
                  {[1, 2, 3].map((n) => (
                    <PixelIcon
                      key={n}
                      name={n <= hasil.bintang ? "star-full" : "star-empty"}
                      size={32}
                    />
                  ))}
                </div>
                <p className="text-sm font-bold">
                  {formatTeks(t.hasilAkurasi, {
                    persen: Math.round(hasil.akurasi * 100),
                  })}
                </p>
                <PixelButton
                  variant="primary"
                  data-ui="tombol-bawa-racikan"
                  onClick={selesai}
                  className="min-h-11 w-full"
                >
                  <PixelIcon name="check" size={16} />
                  <span>{t.tombolSelesai}</span>
                </PixelButton>
              </div>
            ) : null}

            <p className="text-xs text-[var(--px-ink-muted)]">{t.disclaimer}</p>
          </div>

          {sakuTerbuka ? (
            <aside className="w-full shrink-0 bg-[var(--px-ink-dark)] p-2 sm:w-64">
              <PanelBukuSaku
                resepId={state.resepId}
                resepTerbuka={modal.resepTerbuka}
                diambil={state.diambil}
              />
            </aside>
          ) : null}
        </div>
      </div>
    </m.div>
  );
}

function TahapAmbil({
  state,
  resep,
  onAmbil,
}: {
  state: StateRacik;
  resep: Resep;
  onAmbil: (bahan: StateRacik["rak"][number]) => void;
}) {
  const t = ambilTeks().lab;
  const berikutnyaId = resep.bahan.find(
    (b) => !state.diambil.includes(b.id),
  )?.id;

  return (
    <div className="px-inset space-y-2 p-2 text-[var(--px-ink)]" data-ui="rak-lab">
      {/* Strip Slot Bahan Berurutan (Umpan Balik Visual Langsung) */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[var(--px-sterile-shad)] pb-2">
        <span className="mr-1 text-xs font-bold text-[var(--px-ink-muted)]">
          {t.visual.slotBahan}:
        </span>
        {resep.bahan.map((b, idx) => {
          const terisi = state.diambil.includes(b.id);
          const giliran = b.id === berikutnyaId;
          return (
            <span key={b.id} className="flex items-center gap-1">
              {idx > 0 ? <PixelIcon name="arrow-right" size={16} /> : null}
              <span
                className={`inline-flex items-center gap-1 border border-[var(--px-ink)] px-1 py-1 text-xs font-bold ${
                  terisi
                    ? "bg-[var(--px-mint)] text-[var(--px-ink)]"
                    : giliran
                      ? "bg-[var(--px-gold-hi)] text-[var(--px-ink)]"
                      : "bg-[var(--px-paper)] text-[var(--px-ink-muted)]"
                }`}
              >
                <PixelIcon
                  name={terisi ? "check" : ikonBahanKimia(b.id)}
                  size={16}
                />
                <span>
                  #{idx + 1} {namaBahan(b.id)}
                </span>
              </span>
            </span>
          );
        })}
      </div>

      <h3 className="text-xs font-bold">{t.rakJudul}</h3>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
        {state.rak.map((bahan, i) => {
          const sudah = state.diambil.includes(bahan);
          const ditolak = state.ditolak.includes(bahan);
          const urutanResep = resep.bahan.findIndex((b) => b.id === bahan);
          const dibutuhkan = urutanResep >= 0;
          const giliranSekarang = bahan === berikutnyaId;

          return (
            <PixelButton
              key={bahan}
              variant={sudah ? "primary" : ditolak ? "danger" : "secondary"}
              selected={sudah || giliranSekarang}
              disabled={sudah || ditolak}
              data-ui="bahan-rak"
              data-bahan={bahan}
              data-dibutuhkan={dibutuhkan ? "true" : "false"}
              onClick={() => onAmbil(bahan)}
              className={`min-h-11 text-left ${
                giliranSekarang
                  ? "shadow-[0_0_0_2px_var(--px-gold)]"
                  : ""
              }`}
            >
              <PixelIcon
                name={
                  sudah
                    ? "check"
                    : ditolak
                      ? "alert"
                      : ikonBahanKimia(bahan)
                }
                size={16}
              />
              <span className="font-pixel-num text-xs">{i + 1}.</span>
              <span className="min-w-0 flex-1 text-xs leading-tight [overflow-wrap:anywhere]">
                {namaBahan(bahan)}
              </span>
              {dibutuhkan && !sudah ? (
                <span
                  className={`font-pixel-num shrink-0 border border-[var(--px-ink)] px-1 text-xs font-bold ${
                    giliranSekarang
                      ? "bg-[var(--px-gold-hi)] text-[var(--px-ink)] motion-safe:animate-pulse"
                      : "bg-[var(--px-sterile)] text-[var(--px-ink)]"
                  }`}
                >
                  #{urutanResep + 1}
                </span>
              ) : null}
            </PixelButton>
          );
        })}
      </div>
    </div>
  );
}
