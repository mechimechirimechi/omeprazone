"use client";

import { m } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { percepatAsetTertunda } from "@/lib/game/assets";
import {
  CHARACTER_IDS,
  DIFFICULTY_IDS,
  DIFFICULTY_SCORE_MULTIPLIER,
  getEstimatedShiftRealMinutes,
  JENIS_KELAMIN_KARAKTER,
  ROLE_IDS,
  SHIFT_LENGTH_IDS,
  SKIN_PER_PERAN,
  spritePemain,
} from "@/lib/game/balance";
import {
  normalisasiUsername,
  validasiPassword,
  validasiUsername,
  kekuatanPassword,
} from "@/lib/auth/aturan";
import { daftarAkun } from "@/lib/auth/klien";
import { isE2eMode } from "@/lib/game/e2e";
import {
  getSavedPlayerName,
  saveLastPlayerName,
  sanitizeClientPlayerName,
} from "@/lib/game/leaderboard-client";
import { enterGameFullscreen } from "@/lib/game/fullscreen";
import { aturanHari, hariBerjalan, totalBintang, totalSkor } from "@/lib/game/kampanye";
import { useGameStore } from "@/lib/store/game-store";
import { useKampanyeStore } from "@/lib/store/kampanye-store";
import { ambilTeks, formatTeks } from "@/lib/teks";
import { Kolom, MeterKekuatan, pesanPassword, pesanServer, pesanUsername } from "./AkunPanel";
import { CharacterSpritePreview } from "./CharacterSpritePreview";
import { TalkingBust } from "./TalkingBust";
import {
  PIXEL_STEP_TRANSITION,
  PixelButton,
  PixelIcon,
  PixelSegmentedBar,
  RoleAssetSprite,
} from "./ui/PixelUI";

type LangkahSetup = 0 | 1 | 2 | 3;
const JUMLAH_LANGKAH = 4;
/** Lama minimum layar "Bersiap" (ms) agar daftar tugas sempat terbaca; dipersingkat saat uji e2e. */
const DURASI_BERSIAP_MS = { normal: 1600, e2e: 150 } as const;

/**
 * Alur sebelum shift: (1) isi nama (opsional buat akun dengan password) → (2) pilih karakter
 * perempuan/laki-laki → (3) pilih tempat bekerja → (4) pilih kesulitan & durasi (serta mode
 * 7 hari) → layar "Bersiap" dengan daftar tugas & bilah muat → stage.
 */
export function ShiftSetup() {
  const locale = useGameStore((s) => s.locale);
  const setScreen = useGameStore((s) => s.setScreen);

  const selectedCharacter = useGameStore((s) => s.selectedCharacter);
  const selectedRole = useGameStore((s) => s.selectedRole);
  const selectedDifficulty = useGameStore((s) => s.selectedDifficulty);
  const selectedShiftLength = useGameStore((s) => s.selectedShiftLength);

  const setSelectedCharacter = useGameStore((s) => s.setSelectedCharacter);
  const setSelectedRole = useGameStore((s) => s.setSelectedRole);
  const setSelectedDifficulty = useGameStore((s) => s.setSelectedDifficulty);
  const setSelectedShiftLength = useGameStore((s) => s.setSelectedShiftLength);
  const startShiftSession = useGameStore((s) => s.startShiftSession);
  const [langkah, setLangkah] = useState<LangkahSetup>(0);
  const [bersiap, setBersiap] = useState(false);
  const [konfirmasiBaru, setKonfirmasiBaru] = useState(false);
  const statusAkun = useGameStore((s) => s.statusAkun);
  const username = useGameStore((s) => s.username);
  const setAkunMasuk = useGameStore((s) => s.setAkunMasuk);
  const [namaPemain, setNamaPemain] = useState(() => getSavedPlayerName());
  const [buatAkun, setBuatAkun] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [galatNama, setGalatNama] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const modeMain = useKampanyeStore((s) => s.modeMain);
  const kampanye = useKampanyeStore((s) => s.kampanye);
  const setModeMain = useKampanyeStore((s) => s.setModeMain);
  const mulaiKampanyeBaru = useKampanyeStore((s) => s.mulaiKampanyeBaru);
  const modeKampanye = modeMain === "kampanye";
  const hariKini = kampanye ? hariBerjalan(kampanye) : 1;
  const tamat = modeKampanye && kampanye !== null && hariKini === null;
  // Tingkat awal dikunci begitu kampanye punya hari yang selesai.
  const tingkatTerkunci = modeKampanye && kampanye !== null && kampanye.riwayat.length > 0;
  const tingkatDasar = tingkatTerkunci && kampanye ? kampanye.tingkatDasar : selectedDifficulty;
  const aturanKini = modeKampanye && hariKini !== null ? aturanHari(tingkatDasar, hariKini) : null;
  const tingkatShift = aturanKini?.tingkat ?? selectedDifficulty;

  useEffect(() => {
    if (tingkatTerkunci && kampanye && selectedDifficulty !== kampanye.tingkatDasar) {
      setSelectedDifficulty(kampanye.tingkatDasar);
    }
  }, [tingkatTerkunci, kampanye, selectedDifficulty, setSelectedDifficulty]);

  const mulaiShift = () => {
    if (bersiap || tamat) return;
    if (modeKampanye && (!kampanye || (kampanye.riwayat.length === 0 && kampanye.tingkatDasar !== selectedDifficulty))) {
      mulaiKampanyeBaru(selectedDifficulty);
    }
    // Layar penuh wajib diminta langsung di gestur klik (sebelum menunggu sprite)
    enterGameFullscreen();
    setBersiap(true);
  };

  const dict = ambilTeks(locale);
  const ds = dict.setup;
  const activeRoleInfo = dict.roles[selectedRole];
  const infoKarakter = dict.characters[selectedCharacter];
  const k = dict.kampanye;
  const activeMult = DIFFICULTY_SCORE_MULTIPLIER[tingkatShift];
  const activeEstMin = getEstimatedShiftRealMinutes(
    tingkatShift,
    selectedShiftLength,
  );

  if (bersiap) {
    return (
      <LayarBersiap
        namaPemain={sanitizeClientPlayerName(namaPemain) || infoKarakter.name}
        spriteId={spritePemain(selectedCharacter, selectedRole)}
        unit={activeRoleInfo.name}
        tugas={ds.tugasPeran[selectedRole]}
        teks={ds}
        onSelesai={startShiftSession}
      />
    );
  }

  const kembali = () => {
    if (langkah === 0) setScreen("menu");
    else setLangkah((langkah - 1) as LangkahSetup);
  };
  const majuLangkah = () => setLangkah(Math.min(JUMLAH_LANGKAH - 1, langkah + 1) as LangkahSetup);
  const lanjut = async () => {
    if (langkah !== 0) return majuLangkah();
    if (sibuk) return;
    setGalatNama(null);
    if (statusAkun === "masuk" && username) {
      setNamaPemain(username);
      saveLastPlayerName(username);
      return majuLangkah();
    }
    const nama = sanitizeClientPlayerName(namaPemain);
    if (nama.length < 1) return setGalatNama(ds.namaKosong);
    if (buatAkun) {
      const g = dict.akun.galat;
      const vu = validasiUsername(normalisasiUsername(nama));
      if (!vu.ok) return setGalatNama(pesanUsername(vu.alasan, g));
      const vp = validasiPassword(pw, vu.username);
      if (!vp.ok) return setGalatNama(pesanPassword(vp.alasan, g));
      if (pw !== pw2) return setGalatNama(g.passwordTidakSama);
      setSibuk(true);
      try {
        const h = await daftarAkun(vu.username, pw);
        if (!h.ok) {
          setPw("");
          setPw2("");
          return setGalatNama(pesanServer(h, g));
        }
        const akhir = h.username ?? vu.username;
        setPw("");
        setPw2("");
        setBuatAkun(false);
        setNamaPemain(akhir);
        saveLastPlayerName(akhir);
        // Sinkron simpanan akun tidak boleh menahan langkah berikutnya bila jaringan lambat.
        void setAkunMasuk(akhir);
        return majuLangkah();
      } finally {
        setSibuk(false);
      }
    }
    setNamaPemain(nama);
    saveLastPlayerName(nama);
    majuLangkah();
  };

  return (
    <div className="px-safe-pad relative z-10 flex h-full w-full items-center justify-center overflow-y-auto p-2 sm:p-3">
      <m.div
        key={langkah}
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={PIXEL_STEP_TRANSITION}
        data-ui="setup-langkah"
        data-langkah={langkah + 1}
        className="px-panel-rx flex max-h-[94vh] w-full max-w-5xl flex-col gap-2 overflow-y-auto p-2 text-left sm:p-3"
      >
        {/* Kepala: kembali, penanda langkah, jam shift */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--px-ink)] pb-2">
          <PixelButton
            variant="slate"
            sfxCue="cancel"
            align="left"
            onClick={kembali}
            className="text-xs"
          >
            <PixelIcon name="arrow-left" size={16} />
            <span>{langkah === 0 ? dict.common.back : ds.kembali}</span>
          </PixelButton>
          <ol className="flex items-center gap-1 text-xs font-bold" aria-label={formatTeks(ds.langkahLabel, { n: langkah + 1, total: JUMLAH_LANGKAH })}>
            {ds.langkah.map((nama, i) => (
              <li
                key={nama}
                aria-current={i === langkah ? "step" : undefined}
                className={`flex items-center gap-1 border-2 border-[var(--px-ink)] px-1 py-1 ${
                  i === langkah
                    ? "bg-[var(--px-gold)] text-[var(--px-ink)]"
                    : i < langkah
                      ? "bg-[var(--px-mint)] text-[var(--px-ink)]"
                      : "bg-[var(--px-slate)] text-[var(--px-paper)]"
                }`}
              >
                <span className="font-pixel-num">{i + 1}</span>
                <span className="max-sm:hidden">{nama}</span>
              </li>
            ))}
          </ol>
          <span className="font-pixel-num text-xs font-bold text-[var(--px-ink)]">08:00–17:00</span>
        </header>

        {langkah === 0 ? (
          <LangkahNama
            teks={ds}
            nama={namaPemain}
            setNama={setNamaPemain}
            buatAkun={buatAkun}
            setBuatAkun={setBuatAkun}
            pw={pw}
            setPw={setPw}
            pw2={pw2}
            setPw2={setPw2}
            galat={galatNama}
            username={statusAkun === "masuk" ? username : null}
          />
        ) : null}

        {langkah === 1 ? (
          <section data-ui="langkah-karakter" className="flex flex-col gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--px-ink)] sm:text-lg">
                <PixelIcon name="star-full" size={20} />
                <span>{ds.pilihKarakterJudul}</span>
              </h2>
              <p className="text-sm text-[var(--px-ink-muted)]">{ds.pilihKarakterHint}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {CHARACTER_IDS.map((charId) => {
                const info = dict.characters[charId];
                const jk = JENIS_KELAMIN_KARAKTER[charId];
                return (
                  <PixelButton
                    key={charId}
                    variant="secondary"
                    selected={selectedCharacter === charId}
                    onClick={() => setSelectedCharacter(charId)}
                    data-karakter={charId}
                    className="h-full"
                  >
                    <span className="flex w-full flex-col items-center gap-1 py-1">
                      <span className="border-2 border-[var(--px-ink)] bg-[var(--px-paper)] px-1 text-xs font-bold text-[var(--px-ink)]">
                        {ds.jenisKelamin[jk]}
                      </span>
                      <CharacterSpritePreview spriteId={charId} sizePx={104} />
                      <span className="text-sm font-bold sm:text-base">{info.name}</span>
                      <span className="text-xs font-bold text-[var(--px-wood)]">{info.title}</span>
                      <span className="text-xs leading-snug font-normal text-[var(--px-ink-muted)] max-sm:hidden">
                        {info.bio}
                      </span>
                    </span>
                  </PixelButton>
                );
              })}
            </div>
          </section>
        ) : null}

        {langkah === 2 ? (
          <section data-ui="langkah-tempat" className="flex flex-col gap-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-base font-bold text-[var(--px-ink)] sm:text-lg">
                  <PixelIcon name="rx" size={20} />
                  <span>{ds.pilihTempatJudul}</span>
                </h2>
                <p className="text-sm text-[var(--px-ink-muted)]">{ds.pilihTempatHint}</p>
              </div>
              <span className="border-2 border-[var(--px-ink)] bg-[var(--px-slate)] px-2 py-1 text-xs font-bold text-[var(--px-paper)]">
                {selectedRole === "kasir" ? ds.phaseNoticeKasir : ds.phaseNoticeSimple}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {ROLE_IDS.map((roleId) => {
                const info = dict.roles[roleId];
                return (
                  <PixelButton
                    key={roleId}
                    variant="secondary"
                    selected={selectedRole === roleId}
                    onClick={() => setSelectedRole(roleId)}
                    data-peran={roleId}
                    className="h-full"
                  >
                    <span className="flex w-full flex-col items-center gap-1 py-1">
                      <CharacterSpritePreview
                        spriteId={spritePemain(selectedCharacter, roleId)}
                        sizePx={72}
                        motion={selectedRole === roleId ? "walk-down" : "idle"}
                      />
                      <span className="flex items-center gap-1 text-sm font-bold">
                        <RoleAssetSprite role={roleId} />
                        <span className="break-words whitespace-normal">{info.name}</span>
                      </span>
                      <span className="text-xs font-bold text-[var(--px-wood)]">
                        {ds.seragam[SKIN_PER_PERAN[roleId]]}
                      </span>
                    </span>
                  </PixelButton>
                );
              })}
            </div>
            <div className="px-inset flex items-start gap-2 p-2">
              <RoleAssetSprite role={selectedRole} className="mt-1" />
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--px-ink)]">{activeRoleInfo.name}</span>
                  <span className="border border-[var(--px-ink)] bg-[var(--px-mint)] px-2 py-1 text-xs font-bold text-[var(--px-ink)]">
                    {activeRoleInfo.badge}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[var(--px-ink-muted)]">{activeRoleInfo.desc}</p>
              </div>
            </div>
          </section>
        ) : null}

        {langkah === 3 ? (
          <section data-ui="langkah-kesulitan" className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-[var(--px-ink)] sm:text-lg">
              <PixelIcon name="kacau" size={20} />
              <span>{ds.pilihKesulitanJudul}</span>
            </h2>
            {/* Mode main: Shift Bebas atau 7 Hari di Apotek */}
            <div className="border-t-2 border-[var(--px-sterile-shad)] pt-3" data-ui="pilih-mode">
              <h3 className="mb-1 flex items-center gap-1 text-xs font-bold tracking-wider text-[var(--px-slate-shad)]">
                <PixelIcon name="star-full" size={16} />
                <span>{k.pilihMode}</span>
              </h3>
              <div className="grid grid-cols-2 gap-1">
                <PixelButton
                  variant="secondary"
                  selected={!modeKampanye}
                  data-mode="bebas"
                  onClick={() => setModeMain("bebas")}
                  className="text-xs"
                >
                  {k.modeBebas}
                </PixelButton>
                <PixelButton
                  variant="secondary"
                  selected={modeKampanye}
                  data-mode="kampanye"
                  onClick={() => setModeMain("kampanye")}
                  className="text-xs"
                >
                  {k.modeKampanye}
                </PixelButton>
              </div>

              {modeKampanye ? (
                <div className="mt-2 space-y-1 border-2 border-[var(--px-ink)] bg-[var(--px-paper)] p-2 text-sm text-[var(--px-ink)]" data-ui="panel-kampanye">
                  {tamat && kampanye ? (
                    <>
                      <p className="font-bold">{k.tamatJudul}</p>
                      <p>{formatTeks(k.tamatTeks, { skor: totalSkor(kampanye), bintang: totalBintang(kampanye) })}</p>
                    </>
                  ) : aturanKini && hariKini ? (
                    <>
                      <p className="font-bold">
                        {formatTeks(k.hariDari, { n: hariKini })} · {k.hari[hariKini - 1]!.nama}
                      </p>
                      <p className="text-xs">{k.hari[hariKini - 1]!.ringkas}</p>
                      <p className="text-xs">
                        <strong>{k.tingkatHariIni}:</strong> {dict.difficulties[aturanKini.tingkat].name} ·{" "}
                        <strong>{k.eventHariIni}:</strong>{" "}
                        {formatTeks(k.sekitarJam, {
                          jam: `${String(Math.floor(aturanKini.jamEventKhusus / 60)).padStart(2, "0")}:${String(aturanKini.jamEventKhusus % 60).padStart(2, "0")}`,
                        })}
                      </p>
                    </>
                  ) : null}
                  <p className="text-xs text-[var(--px-ink-muted)]">
                    {tingkatDasar === "sulit" ? k.sulitMakinBerat : k.naikTingkat}
                  </p>
                  {tingkatTerkunci ? <p className="text-xs text-[var(--px-ink-muted)]">{k.tingkatTerkunci}</p> : null}
                  {statusAkun !== "masuk" ? <p className="text-xs font-bold text-[var(--px-red)]">{k.tamuCatatan}</p> : null}
                  {kampanye && kampanye.riwayat.length > 0 ? (
                    konfirmasiBaru ? (
                      <div className="flex flex-wrap items-center gap-1 text-xs">
                        <span>{k.konfirmasiBaru}</span>
                        <PixelButton
                          variant="danger"
                          onClick={() => {
                            mulaiKampanyeBaru(selectedDifficulty);
                            setKonfirmasiBaru(false);
                          }}
                          className="text-xs"
                        >
                          {k.ya}
                        </PixelButton>
                        <PixelButton variant="secondary" onClick={() => setKonfirmasiBaru(false)} className="text-xs">
                          {k.batal}
                        </PixelButton>
                      </div>
                    ) : (
                      <PixelButton variant="warn" onClick={() => setKonfirmasiBaru(true)} className="text-xs">
                        {k.mulaiBaru}
                      </PixelButton>
                    )
                  ) : null}
                </div>
              ) : null}
            </div>
            {/* 2. Baris Asimetris 7:5 — Tingkat Kesulitan & Durasi Shift */}
            <div className="grid gap-2 border-t-2 border-[var(--px-sterile-shad)] pt-3 sm:grid-cols-12">
              <div className="sm:col-span-7">
                <h3 className="mb-1 flex items-center gap-1 text-xs font-bold tracking-wider text-[var(--px-slate-shad)]">
                  <PixelIcon name="kacau" size={16} />
                  <span>{modeKampanye ? k.tingkatAwal : dict.setup.difficultyLabel}</span>
                </h3>
                <div className="grid grid-cols-3 gap-1">
                  {DIFFICULTY_IDS.map((diffId) => {
                    const info = dict.difficulties[diffId];
                    const selected = selectedDifficulty === diffId;
                    const mult = DIFFICULTY_SCORE_MULTIPLIER[diffId];
                    return (
                      <PixelButton
                        key={diffId}
                        variant="secondary"
                        selected={selected}
                        disabled={tingkatTerkunci && !selected}
                        onClick={() => setSelectedDifficulty(diffId)}
                        className="text-xs"
                      >
                        <span className="flex flex-col items-start leading-tight">
                          <span>{info.name}</span>
                          <span className="font-pixel-num text-xs text-[var(--px-wood)]">
                            ×{mult}
                          </span>
                        </span>
                      </PixelButton>
                    );
                  })}
                </div>
                <p className="mt-1 text-sm text-[var(--px-ink-muted)]">
                  {dict.difficulties[selectedDifficulty].desc}
                </p>
              </div>

              <div className="sm:col-span-5">
                <h3 className="mb-1 flex items-center gap-1 text-xs font-bold tracking-wider text-[var(--px-slate-shad)]">
                  <PixelIcon name="clock" size={16} />
                  <span>{dict.setup.durationLabel}</span>
                </h3>
                <div className="grid grid-cols-3 gap-1">
                  {SHIFT_LENGTH_IDS.map((lenId) => {
                    const info = dict.shiftLengths[lenId];
                    const selected = selectedShiftLength === lenId;
                    const estMin = getEstimatedShiftRealMinutes(
                      tingkatShift,
                      lenId,
                    );
                    return (
                      <PixelButton
                        key={lenId}
                        variant="secondary"
                        selected={selected}
                        onClick={() => setSelectedShiftLength(lenId)}
                        className="text-xs"
                      >
                        <span className="flex flex-col items-start leading-tight">
                          <span>{info.name}</span>
                          <span className="font-pixel-num text-xs text-[var(--px-slate)]">
                            ~{estMin}m
                          </span>
                        </span>
                      </PixelButton>
                    );
                  })}
                </div>
                <p className="mt-1 text-sm text-[var(--px-ink-muted)]">
                  {dict.shiftLengths[selectedShiftLength].desc}
                </p>
              </div>
            </div>
            {/* Ringkasan pilihan */}
            <div className="px-inset-dark grid grid-cols-2 gap-x-3 gap-y-1 p-2 text-xs sm:grid-cols-4">
              <span className="flex items-center justify-between gap-1">
                <span className="text-[var(--px-sterile-shad)]">{ds.ringkasanKarakter}:</span>
                <span className="font-bold text-[var(--px-paper)]">{infoKarakter.name}</span>
              </span>
              <span className="flex items-center justify-between gap-1">
                <span className="text-[var(--px-sterile-shad)]">{ds.ringkasanUnit}:</span>
                <span className="font-bold text-[var(--px-mint)]">{activeRoleInfo.name}</span>
              </span>
              <span className="flex items-center justify-between gap-1">
                <span className="text-[var(--px-sterile-shad)]">{ds.difficultyLabel}:</span>
                <span className="font-pixel-num font-bold text-[var(--px-gold)]">
                  {dict.difficulties[tingkatShift].name} (×{activeMult})
                </span>
              </span>
              <span className="flex items-center justify-between gap-1">
                <span className="text-[var(--px-sterile-shad)]">{ds.ringkasanEstimasi}:</span>
                <span className="font-pixel-num font-bold text-[var(--px-paper)]">
                  {modeKampanye && hariKini
                    ? formatTeks(k.hariDari, { n: hariKini })
                    : formatTeks(ds.estimatedRealTime, { minutes: activeEstMin })}
                </span>
              </span>
            </div>
          </section>
        ) : null}

        {/* Aksi utama tiap langkah */}
        <div className="flex justify-end border-t-2 border-[var(--px-sterile-shad)] pt-2">
          {langkah < JUMLAH_LANGKAH - 1 ? (
            <PixelButton
              variant="primary"
              sfxCue="confirm"
              align="between"
              onClick={() => void lanjut()}
              disabled={sibuk}
              data-ui="tombol-lanjut-setup"
              className="min-h-12 w-full text-base sm:w-72"
            >
              <span>{sibuk ? dict.akun.memproses : ds.lanjut}</span>
              <PixelIcon name="arrow-right" size={20} />
            </PixelButton>
          ) : (
            <PixelButton
              variant="primary"
              sfxCue="confirm"
              align="between"
              onClick={mulaiShift}
              disabled={tamat}
              data-ui="tombol-mulai-shift"
              className="min-h-14 w-full text-base sm:w-80"
            >
              <span className="flex items-center gap-2">
                <PixelIcon name="play" size={20} />
                <span>
                  {modeKampanye && hariKini
                    ? formatTeks(k.lanjutkanHari, { n: hariKini })
                    : modeKampanye
                      ? k.tamatJudul
                      : ds.startShiftButton}
                </span>
              </span>
              <PixelIcon name="arrow-right" size={20} />
            </PixelButton>
          )}
        </div>
      </m.div>
    </div>
  );
}

type TeksSetup = ReturnType<typeof ambilTeks>["setup"];

/** Langkah 1: nama pemain wajib; password opsional untuk sekalian membuat akun. */
function LangkahNama({
  teks,
  nama,
  setNama,
  buatAkun,
  setBuatAkun,
  pw,
  setPw,
  pw2,
  setPw2,
  galat,
  username,
}: {
  teks: TeksSetup;
  nama: string;
  setNama: (v: string) => void;
  buatAkun: boolean;
  setBuatAkun: (v: boolean) => void;
  pw: string;
  setPw: (v: string) => void;
  pw2: string;
  setPw2: (v: string) => void;
  galat: string | null;
  username: string | null;
}) {
  const ta = ambilTeks().akun;
  return (
    <section data-ui="langkah-nama" className="flex flex-col gap-2">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-[var(--px-ink)] sm:text-lg">
          <PixelIcon name="star-full" size={20} />
          <span>{teks.isiNamaJudul}</span>
        </h2>
        <p className="text-sm text-[var(--px-ink-muted)]">{teks.isiNamaHint}</p>
      </div>
      {username ? (
        <p data-ui="nama-akun" className="px-inset p-2 text-sm font-bold text-[var(--px-ink)]">
          {formatTeks(teks.namaMasuk, { username })}
        </p>
      ) : (
        <form
          className="px-inset flex flex-col gap-2 bg-[var(--px-sterile)] p-2"
          onSubmit={(e) => e.preventDefault()}
          noValidate
        >
          <Kolom
            label={teks.namaLabel}
            ui="input-nama-pemain"
            type="text"
            autoComplete={buatAkun ? "username" : "nickname"}
            placeholder={teks.namaPlaceholder}
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            maxLength={20}
            required
          />
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold text-[var(--px-ink)]">
            {/* Kotak centang tampil 20 px, area sentuh tetap 44 px */}
            <span className="relative grid size-11 shrink-0 place-items-center">
              <input
                type="checkbox"
                data-ui="centang-buat-akun"
                checked={buatAkun}
                onChange={(e) => setBuatAkun(e.target.checked)}
                className="peer absolute inset-0 size-full cursor-pointer opacity-0"
              />
              <span
                aria-hidden="true"
                className="grid size-5 place-items-center border-2 border-[var(--px-ink)] bg-white text-xs leading-none font-black text-[var(--px-ink)] peer-checked:bg-[var(--px-mint)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--px-ink)]"
              >
                {buatAkun ? "✓" : ""}
              </span>
            </span>
            <span>{teks.buatAkunLabel}</span>
          </label>
          <p className="text-xs leading-snug text-[var(--px-ink-muted)]">
            {buatAkun ? teks.buatAkunCatatan : teks.buatAkunHint}
          </p>
          {buatAkun ? (
            <>
              <div className="grid gap-2 sm:grid-cols-2">
                <Kolom
                  label={ta.password}
                  ui="input-password-setup"
                  type="password"
                  autoComplete="new-password"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  maxLength={200}
                />
                <Kolom
                  label={ta.passwordUlang}
                  ui="input-password-ulang-setup"
                  type="password"
                  autoComplete="new-password"
                  value={pw2}
                  onChange={(e) => setPw2(e.target.value)}
                  maxLength={200}
                />
              </div>
              <p className="text-xs leading-snug text-[var(--px-ink-muted)]">{ta.petunjukPassword}</p>
              {pw ? <MeterKekuatan nilai={kekuatanPassword(pw, normalisasiUsername(nama))} /> : null}
              <p className="text-xs leading-snug text-[#8E2620]">{ta.peringatanLupa}</p>
            </>
          ) : null}
        </form>
      )}
      {galat ? (
        <p role="alert" data-ui="galat-nama" className="text-sm font-bold text-[#8E2620]">
          {galat}
        </p>
      ) : null}
    </section>
  );
}

/** Layar "Bersiap" sebelum masuk stage: karakter berseragam, daftar tugas, dan bilah muat. */
function LayarBersiap({
  namaPemain,
  spriteId,
  unit,
  tugas,
  teks,
  onSelesai,
}: {
  namaPemain: string;
  spriteId: ReturnType<typeof spritePemain>;
  unit: string;
  tugas: readonly string[];
  teks: TeksSetup;
  onSelesai: () => void;
}) {
  const [progres, setProgres] = useState(0);
  const [siap, setSiap] = useState(false);
  const selesaiRef = useRef(onSelesai);

  useEffect(() => {
    const durasi = isE2eMode() ? DURASI_BERSIAP_MS.e2e : DURASI_BERSIAP_MS.normal;
    const mulai = performance.now();
    let asetSiap = false;
    let batal = false;
    let rafId = 0;
    // Tunggu aset DAN kode layar permainan, supaya sesudah bilah penuh tidak ada layar kosong
    // selagi kode GameStage masih diunduh. Keduanya dibatasi waktu agar tidak pernah macet.
    void Promise.all([
      percepatAsetTertunda(),
      Promise.race([
        import("./GameStage").catch(() => undefined),
        new Promise((r) => window.setTimeout(r, 10_000)),
      ]),
    ]).then(() => {
      asetSiap = true;
    });
    const langkah = () => {
      if (batal) return;
      const t = performance.now() - mulai;
      // Bilah berjalan sampai 90% selama durasi minimum, lalu penuh begitu aset siap
      const target = asetSiap && t >= durasi ? 100 : Math.min(90, (t / durasi) * 90);
      setProgres(Math.round(target));
      if (target >= 100) {
        setSiap(true);
        window.setTimeout(() => {
          if (!batal) selesaiRef.current();
        }, isE2eMode() ? 0 : 250);
        return;
      }
      rafId = window.requestAnimationFrame(langkah);
    };
    rafId = window.requestAnimationFrame(langkah);
    return () => {
      batal = true;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="px-safe-pad relative z-10 flex h-full w-full items-center justify-center p-3">
      <m.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={PIXEL_STEP_TRANSITION}
        data-ui="layar-bersiap"
        role="status"
        aria-live="polite"
        className="px-panel-slate flex w-full max-w-2xl flex-col items-center gap-3 p-4 text-center"
      >
        <div className="flex items-end justify-center gap-3">
          <TalkingBust id={spriteId} size={96} talking={!siap} className="max-sm:hidden" />
          <CharacterSpritePreview spriteId={spriteId} sizePx={96} motion="walk-down" />
        </div>
        <h2 className="text-lg font-bold text-[var(--px-gold)] sm:text-xl">
          {formatTeks(teks.bersiapJudul, { nama: namaPemain })}
        </h2>
        <p className="text-sm text-[var(--px-paper)]">{formatTeks(teks.bersiapSub, { unit })}</p>
        <div className="px-inset w-full p-2 text-left">
          <div className="mb-1 text-xs font-bold tracking-wider text-[var(--px-ink)]">{teks.bersiapTugasJudul}</div>
          <ol className="space-y-1 text-sm text-[var(--px-ink)]">
            {tugas.map((t, i) => (
              <li key={t} className="flex items-start gap-2">
                <span className="font-pixel-num shrink-0 border-2 border-[var(--px-ink)] bg-[var(--px-mint)] px-1 text-xs font-bold">
                  {i + 1}
                </span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="w-full">
          <PixelSegmentedBar value={progres} max={100} segments={20} fillHex="var(--px-mint)" hiHex="var(--px-mint-hi)" heightPx={12} />
          <div className="mt-1 flex justify-between text-xs font-bold text-[var(--px-paper)]">
            <span>{siap ? teks.bersiapSiap : teks.bersiapMemuat}</span>
            <span className="font-pixel-num">{progres}%</span>
          </div>
        </div>
      </m.div>
    </div>
  );
}
