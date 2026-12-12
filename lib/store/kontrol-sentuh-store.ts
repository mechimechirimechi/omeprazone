"use client";

import { create } from "zustand";
import { JOYSTICK_BALANCE } from "@/lib/game/balance";

export type ModeKontrolSentuh = "otomatis" | "aktif" | "mati";
export type UkuranJoystick = keyof typeof JOYSTICK_BALANCE.radiusPx;
export type SisiJoystick = "kiri" | "kanan";

interface PengaturanKontrolSentuh {
  mode: ModeKontrolSentuh;
  ukuran: UkuranJoystick;
  opasitas: number;
  sisi: SisiJoystick;
  getar: boolean;
}

interface KontrolSentuhState extends PengaturanKontrolSentuh {
  /** Terdeteksi sentuhan pertama / pointer kasar (tidak disimpan). */
  sentuhTerdeteksi: boolean;
  muat: () => void;
  atur: (sebagian: Partial<PengaturanKontrolSentuh>) => void;
  tandaiSentuh: () => void;
}

const KUNCI = "fc_touch_controls_v1";

const BAWAAN: PengaturanKontrolSentuh = {
  mode: "otomatis",
  ukuran: JOYSTICK_BALANCE.defaultSize,
  opasitas: JOYSTICK_BALANCE.defaultOpacity,
  sisi: "kiri",
  getar: true,
};

function bersihkan(raw: unknown): PengaturanKontrolSentuh {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const mode = o.mode === "aktif" || o.mode === "mati" ? o.mode : "otomatis";
  const ukuran =
    o.ukuran === "kecil" || o.ukuran === "besar" ? o.ukuran : "sedang";
  const op = typeof o.opasitas === "number" && Number.isFinite(o.opasitas) ? o.opasitas : BAWAAN.opasitas;
  return {
    mode,
    ukuran,
    opasitas: Math.min(JOYSTICK_BALANCE.maxOpacity, Math.max(JOYSTICK_BALANCE.minOpacity, op)),
    sisi: o.sisi === "kanan" ? "kanan" : "kiri",
    getar: o.getar !== false,
  };
}

export const useKontrolSentuh = create<KontrolSentuhState>((set, get) => ({
  ...BAWAAN,
  sentuhTerdeteksi: false,
  muat: () => {
    if (typeof window === "undefined") return;
    let tersimpan: PengaturanKontrolSentuh = BAWAAN;
    try {
      tersimpan = bersihkan(JSON.parse(window.localStorage.getItem(KUNCI) ?? "{}"));
    } catch {
      // noop
    }
    const kasar = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    set({ ...tersimpan, sentuhTerdeteksi: kasar });
  },
  atur: (sebagian) => {
    const s = get();
    const baru = bersihkan({ mode: s.mode, ukuran: s.ukuran, opasitas: s.opasitas, sisi: s.sisi, getar: s.getar, ...sebagian });
    set(baru);
    try {
      window.localStorage.setItem(KUNCI, JSON.stringify(baru));
    } catch {
      // noop
    }
  },
  tandaiSentuh: () => {
    if (!get().sentuhTerdeteksi) set({ sentuhTerdeteksi: true });
  },
}));

export function kontrolSentuhTampil(s: Pick<KontrolSentuhState, "mode" | "sentuhTerdeteksi">): boolean {
  if (s.mode === "mati") return false;
  if (s.mode === "aktif") return true;
  return s.sentuhTerdeteksi;
}
