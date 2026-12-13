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
  targetBahan,
  reduksiRacik,
  type StateRacik,
  type TahapRacik,
} from "@/lib/game/racik";
import { ambilResep, namaBahan, type WadahSediaan } from "@/lib/game/recipes";
import { useGameStore } from "@/lib/store/game-store";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { PanelBukuSaku } from "./BukuResep";
import type { ModalKeyCodeHandler } from "./GameStage";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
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
const SEMUA_WADAH: readonly WadahSediaan[] = ["botol", "pot", "sachet"];
/** Jeda kirim aduk saat tombol ditahan (≈10 Hz, bukan setState per frame). */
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
 * Mini-game Lab Racik (±30–45 detik): ambil bahan → takar → campur → kemas & etiket.
 * Logika murni ada di `lib/game/racik.ts`; komponen ini hanya tampilan + input.
 * Lama meracik diukur oleh engine (jam shift), bukan oleh UI.
 */
export function LabRacikModal({
  modal,
  onAction,
  kunciRef,
}: LabRacikModalProps) {
  const t = ambilTeks().lab;
  const sfxVolume = useGameStore((s) => (s.isMuted ? 0 : s.sfxVolume));
  const difficulty = useGameStore((s) => s.selectedDifficulty);
  const [state, kirim] = useReducer(reduksiRacik, modal.resepId, (id) =>
    buatStateRacik(id, Math.random, modal.kali),
  );
  const [sakuTerbuka, setSakuTerbuka] = useState(false);
  const resep = ambilResep(state.resepId);
  const resepDibuka = modal.resepTerbuka.includes(state.resepId);
  const ditakar = bahanSedangDitakar(state);
  const targetDitakar = ditakar ? targetBahan(ditakar, state.kali) : 0;

  // Aduk tahan: interval pendek selama tombol ditekan, dihentikan saat dilepas/unmount.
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

  // Keyboard (dipanggil oleh pusat input tunggal lewat GameplayModals)
  useEffect(() => {
    kunciRef.current = (code) => {
      const digit = parseDigitCode(code);
      if (code === "KeyR") {
        setSakuTerbuka((v) => !v);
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
        {/* Kepala: resep, pemesan, langkah */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] bg-[#4E3A6E] px-3 py-2 text-[var(--px-paper)]">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold">
              {t.judulLab}: {resep.nama}
              {state.kali > 1 ? (
                <span
                  data-ui="label-grosir"
                  className="ml-1.5 border border-[var(--px-ink)] bg-[var(--px-gold-hi)] px-1 text-xs text-[var(--px-ink)]"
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
          <div className="flex items-center gap-1.5">
            <PixelButton
              variant={sakuTerbuka ? "primary" : "secondary"}
              selected={sakuTerbuka}
              data-ui="tombol-buku-saku-lab"
              aria-pressed={sakuTerbuka}
              onClick={() => setSakuTerbuka((v) => !v)}
              className="min-h-11"
            >
              <PixelIcon name="book" size={16} />
              <span className="ml-1 text-xs">{t.buku.tombolBuka}</span>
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

        <ol className="flex shrink-0 gap-1 border-b-2 border-[var(--px-ink)] bg-[var(--px-ink-dark)] px-2 py-1.5">
          {URUTAN_TAHAP.map((tahap, i) => (
            <li
              key={tahap}
              aria-current={i === indeksTahap ? "step" : undefined}
              className={`flex-1 truncate border border-[var(--px-ink)] px-1 py-0.5 text-center text-xs font-bold ${
                i < indeksTahap
                  ? "bg-[var(--px-mint)] text-[var(--px-ink)]"
                  : i === indeksTahap
                    ? "bg-[var(--px-gold-hi)] text-[var(--px-ink)]"
                    : "bg-[var(--px-ink-muted)] text-[var(--px-sterile-shad)]"
              }`}
            >
              {i + 1}. {t.tahap[tahap]}
            </li>
          ))}
        </ol>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2.5 sm:flex-row">
          <div className="min-w-0 flex-1 space-y-2">
            <p className="px-inset p-2 text-sm font-bold text-[var(--px-ink)]">
              {state.tahap === "takar" && ditakar
                ? formatTeks(t.petunjuk.takar, { bahan: namaBahan(ditakar.id) })
                : t.petunjuk[state.tahap]}
            </p>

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
                className="border-2 border-[var(--px-ink)] bg-[#F2B8B0] px-2 py-1 text-sm font-bold text-[#5C1712]"
              >
                {pesan}
              </p>
            ) : null}

            {state.tahap === "ambil" ? (
              <TahapAmbil
                state={state}
                onAmbil={(bahan) => kirim({ type: "ambil", bahan })}
              />
            ) : null}

            {state.tahap === "takar" && ditakar ? (
              <div
                className="px-inset space-y-2 p-2.5 text-[var(--px-ink)]"
                data-ui="takar"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">
                    {namaBahan(ditakar.id)}
                  </span>
                  <span
                    data-ui="takaran-terkini"
                    className="font-pixel-num text-base font-bold text-[var(--px-slate)]"
                  >
                    {formatTeks(t.takaranTerkini, {
                      nilai: state.takaran[ditakar.id] ?? 0,
                    })}
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="range"
                    min={0}
                    max={batasTakar(targetDitakar)}
                    step={LAB_BALANCE.takar.langkah}
                    value={state.takaran[ditakar.id] ?? 0}
                    aria-label={formatTeks(t.takarPenggeser, {
                      bahan: namaBahan(ditakar.id),
                    })}
                    onChange={(e) =>
                      kirim({
                        type: "takar_set",
                        nilai: Number(e.currentTarget.value),
                      })
                    }
                    className="h-11 w-full accent-[#7A5BA0]"
                  />
                  {resepDibuka ? (
                    <span
                      data-ui="garis-target"
                      title={t.garisTarget}
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 h-11 w-1 -translate-x-1/2 bg-[#E05A47]"
                      style={{
                        left: `${(targetDitakar / batasTakar(targetDitakar)) * 100}%`,
                      }}
                    />
                  ) : null}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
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
                    variant="primary"
                    data-ui="takar-pas"
                    onClick={() => kirim({ type: "takar_konfirmasi" })}
                    className="min-h-11"
                  >
                    {t.takarPas}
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
                </div>
              </div>
            ) : null}

            {state.tahap === "campur" ? (
              <div
                className="px-inset space-y-2 p-2.5 text-[var(--px-ink)]"
                data-ui="campur"
              >
                <p className="text-sm font-bold" data-ui="homogen">
                  {formatTeks(t.homogen, {
                    persen: Math.round(state.homogen * 100),
                  })}
                </p>
                <PixelSegmentedBar
                  value={Math.round(state.homogen * 100)}
                  max={100}
                  fillHex="#7A5BA0"
                  hiHex="#B9A2DA"
                />
                <div className="grid grid-cols-2 gap-1.5">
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
                    {t.ketuk}
                  </PixelButton>
                </div>
              </div>
            ) : null}

            {state.tahap === "kemas" ? (
              <div
                className="px-inset space-y-2 p-2.5 text-[var(--px-ink)]"
                data-ui="kemas"
              >
                <h3 className="text-xs font-bold">{t.wadahJudul}</h3>
                <div className="grid grid-cols-3 gap-1.5">
                  {SEMUA_WADAH.map((w, i) => (
                    <PixelButton
                      key={w}
                      variant={state.wadah === w ? "primary" : "secondary"}
                      selected={state.wadah === w}
                      disabled={state.wadah !== null}
                      data-ui="pilih-wadah"
                      data-wadah={w}
                      onClick={() => kirim({ type: "kemas_wadah", wadah: w })}
                      className="min-h-11"
                    >
                      {state.wadah === null ? `${i + 1}. ` : ""}
                      {t.wadah[w]}
                    </PixelButton>
                  ))}
                </div>
                <h3 className="text-xs font-bold">{t.etiketJudul}</h3>
                <div className="grid gap-1.5 sm:grid-cols-3">
                  {state.opsiEtiket.map((id, i) => (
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
                      className="min-h-11"
                    >
                      {state.wadah !== null && state.etiket === null
                        ? `${i + 1}. `
                        : ""}
                      {ambilResep(id)?.nama ?? id}
                    </PixelButton>
                  ))}
                </div>
              </div>
            ) : null}

            {state.tahap === "selesai" && hasil ? (
              <div
                className="px-inset space-y-2 p-2.5 text-center text-[var(--px-ink)]"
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
                  {t.tombolSelesai}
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
  onAmbil,
}: {
  state: StateRacik;
  onAmbil: (bahan: StateRacik["rak"][number]) => void;
}) {
  const t = ambilTeks().lab;
  return (
    <div className="px-inset space-y-2 p-2.5 text-[var(--px-ink)]" data-ui="rak-lab">
      <h3 className="text-xs font-bold">{t.rakJudul}</h3>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {state.rak.map((bahan, i) => {
          const sudah = state.diambil.includes(bahan);
          const ditolak = state.ditolak.includes(bahan);
          return (
            <PixelButton
              key={bahan}
              variant={sudah ? "primary" : ditolak ? "danger" : "secondary"}
              selected={sudah}
              disabled={sudah || ditolak}
              data-ui="bahan-rak"
              data-bahan={bahan}
              onClick={() => onAmbil(bahan)}
              className="min-h-11 text-left"
            >
              <span className="font-pixel-num mr-1 text-xs">{i + 1}.</span>
              <span className="text-xs">{namaBahan(bahan)}</span>
            </PixelButton>
          );
        })}
      </div>
      {state.diambil.length > 0 ? (
        <p className="text-xs">
          <span className="font-bold">{t.diambilJudul}: </span>
          {state.diambil.map((b) => namaBahan(b)).join(" → ")}
        </p>
      ) : null}
    </div>
  );
}
