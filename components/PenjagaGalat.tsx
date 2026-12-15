"use client";

import { Component, type ReactNode } from "react";

/**
 * Penjaga galat tampilan. Tanpa ini, satu galat render membuat seluruh halaman kosong
 * (putih/hitam) atau diganti pesan "This page couldn't load".
 *
 * - Kode halaman yang hilang setelah rilis baru (ChunkLoadError) dimuat ulang otomatis sekali.
 * - Galat lain menampilkan panel dengan pilihan kembali ke menu atau memuat ulang.
 */
const KUNCI_MUAT_ULANG = "omz_muat_ulang_chunk";

export function galatKodeHilang(e: unknown): boolean {
  const nama = (e as { name?: unknown } | null)?.name;
  const pesan = String((e as { message?: unknown } | null)?.message ?? e ?? "");
  return (
    nama === "ChunkLoadError" ||
    /Loading (CSS )?chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(
      pesan,
    )
  );
}

function bolehMuatUlangOtomatis(): boolean {
  try {
    const lalu = Number(sessionStorage.getItem(KUNCI_MUAT_ULANG) ?? 0);
    if (Date.now() - lalu < 60_000) return false;
    sessionStorage.setItem(KUNCI_MUAT_ULANG, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

interface Props {
  children: ReactNode;
  /** Dipanggil saat pemain memilih "Kembali ke menu", sebelum penjaga dipulihkan. */
  onPulihkan?: () => void;
}

interface State {
  galat: unknown;
}

export class PenjagaGalat extends Component<Props, State> {
  state: State = { galat: null };

  static getDerivedStateFromError(galat: unknown): State {
    return { galat: galat ?? new Error("galat tidak dikenal") };
  }

  componentDidCatch(galat: unknown) {
    console.error("[OmepraZone] galat tampilan:", galat);
    if (galatKodeHilang(galat) && bolehMuatUlangOtomatis()) window.location.reload();
  }

  private pulihkan = () => {
    this.props.onPulihkan?.();
    this.setState({ galat: null });
  };

  render() {
    if (!this.state.galat) return this.props.children;
    const kodeHilang = galatKodeHilang(this.state.galat);
    return (
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="penjaga-galat-judul"
        data-ui="penjaga-galat"
        className="fixed inset-0 z-[200] flex items-center justify-center bg-[#1c2a6b]/70 p-4"
      >
        <div className="w-full max-w-sm border-[3px] border-[#1c2a6b] bg-[#fff8e7] p-4 text-[#1c2a6b] shadow-[6px_6px_0_#1c2a6b]">
          <h2 id="penjaga-galat-judul" className="mb-2 text-lg font-bold">
            {kodeHilang ? "Versi game baru tersedia" : "Ada yang macet"}
          </h2>
          <p className="mb-4 text-sm">
            {kodeHilang
              ? "Muat ulang untuk memakai versi terbaru."
              : "Layar ini gagal ditampilkan. Kembali ke menu atau muat ulang game."}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            {!kodeHilang && (
              <button
                type="button"
                onClick={this.pulihkan}
                className="min-h-11 flex-1 border-2 border-[#1c2a6b] bg-[#ffd35c] px-3 py-2 text-sm font-bold"
              >
                Kembali ke menu
              </button>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-11 flex-1 border-2 border-[#1c2a6b] bg-white px-3 py-2 text-sm font-bold"
            >
              Muat ulang
            </button>
          </div>
        </div>
      </div>
    );
  }
}

/** Tanda kecil selagi kode layar berikutnya masih diunduh, supaya layar tidak tampak kosong. */
export function TandaMemuat() {
  return (
    <div
      role="status"
      aria-live="polite"
      data-ui="tanda-memuat"
      className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center"
    >
      <span className="border-2 border-[#1c2a6b] bg-[#fff8e7] px-3 py-1.5 text-sm font-bold text-[#1c2a6b] shadow-[3px_3px_0_#1c2a6b]">
        Memuat…
      </span>
    </div>
  );
}
