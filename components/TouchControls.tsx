"use client";

import { useEffect, useRef, useState } from "react";
import { JOYSTICK_BALANCE } from "@/lib/game/balance";
import { hitungVektorJoystick } from "@/lib/game/input-terpadu";
import {
  kontrolSentuhTampil,
  useKontrolSentuh,
} from "@/lib/store/kontrol-sentuh-store";
import { ambilTeks } from "@/lib/teks";
import { PixelIcon } from "./ui/PixelUI";

export interface TouchControlsProps {
  onAnalog: (x: number, y: number) => void;
  onRelease: () => void;
  onAction: () => void;
  /** Ketukan singkat di zona joystick diteruskan sebagai klik-jalan. */
  onTap: (clientX: number, clientY: number) => void;
  onPause: () => void;
  onHowToPlay: () => void;
  onOpenHp?: () => void;
  onRecipeBook?: () => void;
  /** Kilau pada tombol Buku saku saat resep baru terbuka. */
  recipeGlow?: boolean;
  /** Sembunyikan kontrol saat modal/jeda/rekap aktif. */
  hidden: boolean;
}

const TAP_MAX_MS = 220;
const TAP_MAX_MOVE_PX = 10;

interface Sentuhan {
  id: number;
  ox: number;
  oy: number;
  t0: number;
  maksGeser: number;
}

/**
 * Joystick virtual "floating": muncul di titik sentuh pada separuh layar (kiri/kanan sesuai pengaturan),
 * mengirim vektor analog ternormalisasi (dead zone ±15%, kecepatan ∝ jarak, radius dijepit).
 * Tombol aksi besar + tombol kecil Jeda/Cara main/Resep di sisi berlawanan.
 * Memakai Pointer Events sehingga joystick dan tombol dapat ditekan bersamaan (multitouch).
 * Posisi kenop diperbarui langsung ke DOM (tanpa setState per gerakan).
 */
export function TouchControls(props: TouchControlsProps) {
  const dict = ambilTeks();
  const t = dict.sentuh;
  const muat = useKontrolSentuh((s) => s.muat);
  const tandaiSentuh = useKontrolSentuh((s) => s.tandaiSentuh);
  const mode = useKontrolSentuh((s) => s.mode);
  const sentuhTerdeteksi = useKontrolSentuh((s) => s.sentuhTerdeteksi);
  const ukuran = useKontrolSentuh((s) => s.ukuran);
  const opasitas = useKontrolSentuh((s) => s.opasitas);
  const sisi = useKontrolSentuh((s) => s.sisi);
  const getar = useKontrolSentuh((s) => s.getar);

  const radius = JOYSTICK_BALANCE.radiusPx[ukuran];
  const sentuhRef = useRef<Sentuhan | null>(null);
  const alasRef = useRef<HTMLDivElement | null>(null);
  const kenopRef = useRef<HTMLDivElement | null>(null);
  const [aktif, setAktif] = useState(false);
  const propsRef = useRef(props);
  useEffect(() => {
    propsRef.current = props;
  });

  useEffect(() => {
    muat();
    const tandai = (e: PointerEvent) => {
      if (e.pointerType === "touch") tandaiSentuh();
    };
    window.addEventListener("pointerdown", tandai, { passive: true });
    return () => window.removeEventListener("pointerdown", tandai);
  }, [muat, tandaiSentuh]);

  // Lepas joystick bila kontrol disembunyikan (mis. modal terbuka)
  useEffect(() => {
    if (props.hidden && sentuhRef.current) {
      sentuhRef.current = null;
      setAktif(false);
      propsRef.current.onRelease();
    }
  }, [props.hidden]);

  const tampil = kontrolSentuhTampil({ mode, sentuhTerdeteksi });
  if (!tampil) return null;

  const getarkan = () => {
    if (getar && typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(JOYSTICK_BALANCE.vibrateMs);
      } catch {
        // noop
      }
    }
  };

  const posisikanAlas = (x: number, y: number) => {
    const el = alasRef.current;
    if (el) el.style.transform = `translate(${x - radius}px, ${y - radius}px)`;
  };
  const posisikanKenop = (x: number, y: number) => {
    const el = kenopRef.current;
    if (el) el.style.transform = `translate(${x}px, ${y}px)`;
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (sentuhRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const ox = e.clientX - rect.left;
    const oy = e.clientY - rect.top;
    sentuhRef.current = { id: e.pointerId, ox, oy, t0: performance.now(), maksGeser: 0 };
    setAktif(true);
    posisikanAlas(ox, oy);
    posisikanKenop(0, 0);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = sentuhRef.current;
    if (!s || s.id !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - rect.left - s.ox;
    const dy = e.clientY - rect.top - s.oy;
    s.maksGeser = Math.max(s.maksGeser, Math.hypot(dx, dy));
    const v = hitungVektorJoystick(dx, dy, radius);
    posisikanKenop(v.kenopX, v.kenopY);
    if (v.besar > 0) propsRef.current.onAnalog(v.x, v.y);
    else propsRef.current.onRelease();
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = sentuhRef.current;
    if (!s || s.id !== e.pointerId) return;
    sentuhRef.current = null;
    setAktif(false);
    propsRef.current.onRelease();
    const singkat = performance.now() - s.t0 <= TAP_MAX_MS;
    if (e.type === "pointerup" && singkat && s.maksGeser <= TAP_MAX_MOVE_PX) {
      propsRef.current.onTap(e.clientX, e.clientY);
    }
  };

  const tombolKecil = JOYSTICK_BALANCE.smallButtonPx;
  const tombolAksi = JOYSTICK_BALANCE.actionButtonPx;
  const joystickKiri = sisi === "kiri";

  return (
    <div
      className="pointer-events-none absolute inset-0 z-(--z-kontrol)"
      style={{
        visibility: props.hidden ? "hidden" : "visible",
        ["--kontrol-alpha" as string]: String(opasitas),
      }}
      data-ui="kontrol-sentuh"
    >
      {/* Zona joystick: separuh layar, di antara HUD atas & baris tugas bawah */}
      <div
        role="application"
        aria-label={t.joystickAria}
        data-ui="zona-joystick"
        data-ui-allow-overlap="true"
        className="pointer-events-auto absolute touch-none select-none"
        style={{
          top: "calc(var(--hud-atas, 64px) + env(safe-area-inset-top))",
          bottom: "calc(var(--hud-bawah, 44px) + env(safe-area-inset-bottom))",
          left: joystickKiri ? "env(safe-area-inset-left)" : "50%",
          right: joystickKiri ? "50%" : "env(safe-area-inset-right)",
        }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        <div
          ref={alasRef}
          aria-hidden="true"
          className="px-joystick-alas absolute top-0 left-0"
          style={{
            width: radius * 2,
            height: radius * 2,
            display: aktif ? "block" : "none",
          }}
        >
          <div
            ref={kenopRef}
            className="px-joystick-kenop absolute"
            style={{
              width: radius,
              height: radius,
              left: radius / 2,
              top: radius / 2,
            }}
          />
        </div>
      </div>

      {/* Klaster tombol di sisi berlawanan */}
      <div
        className="pointer-events-none absolute flex items-end gap-3"
        data-ui="klaster-aksi"
        style={{
          bottom: "calc(var(--hud-bawah, 44px) + 8px + env(safe-area-inset-bottom))",
          ...(joystickKiri
            ? { right: "calc(12px + env(safe-area-inset-right))", flexDirection: "row" }
            : { left: "calc(12px + env(safe-area-inset-left))", flexDirection: "row-reverse" }),
        }}
      >
        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-ui="tombol-jeda-sentuh"
            aria-label={t.jeda}
            className="px-tombol-sentuh pointer-events-auto touch-none select-none"
            style={{ width: tombolKecil, height: tombolKecil }}
            onPointerDown={(e) => {
              e.preventDefault();
              getarkan();
              propsRef.current.onPause();
            }}
          >
            <PixelIcon name="pause" size={20} />
          </button>
          <button
            type="button"
            data-ui="tombol-caramain-sentuh"
            aria-label={t.caraMain}
            className="px-tombol-sentuh pointer-events-auto touch-none select-none"
            style={{ width: tombolKecil, height: tombolKecil }}
            onPointerDown={(e) => {
              e.preventDefault();
              propsRef.current.onHowToPlay();
            }}
          >
            <PixelIcon name="book" size={20} />
          </button>
          {props.onOpenHp ? (
            <button
              type="button"
              data-ui="tombol-hp-sentuh"
              aria-label={dict.hp.tombolSentuhAria}
              className={`px-tombol-sentuh pointer-events-auto touch-none select-none ${props.recipeGlow ? "px-kilau" : ""}`}
              style={{ width: tombolKecil, height: tombolKecil }}
              onPointerDown={(e) => {
                e.preventDefault();
                getarkan();
                propsRef.current.onOpenHp?.();
              }}
            >
              <PixelIcon name="phone" size={20} />
            </button>
          ) : props.onRecipeBook ? (
            <button
              type="button"
              data-ui="tombol-resep-sentuh"
              aria-label={t.resepAria}
              className={`px-tombol-sentuh pointer-events-auto touch-none select-none ${props.recipeGlow ? "px-kilau" : ""}`}
              style={{ width: tombolKecil, height: tombolKecil }}
              onPointerDown={(e) => {
                e.preventDefault();
                propsRef.current.onRecipeBook?.();
              }}
            >
              <PixelIcon name="rx" size={20} />
            </button>
          ) : null}
        </div>
        <button
          type="button"
          data-ui="tombol-aksi"
          aria-label={t.aksiAria}
          className="px-tombol-aksi pointer-events-auto touch-none select-none"
          style={{ width: tombolAksi, height: tombolAksi }}
          onPointerDown={(e) => {
            e.preventDefault();
            getarkan();
            propsRef.current.onAction();
          }}
        >
          <span className="text-sm font-bold">{t.aksi}</span>
        </button>
      </div>
    </div>
  );
}
