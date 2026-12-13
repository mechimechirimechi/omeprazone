import { cobaKunciLandscape } from "./perangkat";

/**
 * Layar penuh browser (Fullscreen API) untuk sesi bermain.
 * Harus dipanggil dari gestur pemain (klik/tombol); gagal diam-diam bila browser menolak (mis. iOS Safari).
 */
export function isGameFullscreen(): boolean {
  return typeof document !== "undefined" && document.fullscreenElement !== null;
}

export function enterGameFullscreen(): void {
  if (typeof document === "undefined" || isGameFullscreen()) return;
  const el = document.documentElement;
  if (typeof el.requestFullscreen !== "function") return;
  void el
    .requestFullscreen({ navigationUI: "hide" })
    .then(() => cobaKunciLandscape())
    .catch(() => {});
}

export function exitGameFullscreen(): void {
  if (!isGameFullscreen() || typeof document.exitFullscreen !== "function") {
    return;
  }
  void document.exitFullscreen().catch(() => {});
}

export function toggleGameFullscreen(): void {
  if (isGameFullscreen()) exitGameFullscreen();
  else enterGameFullscreen();
}

export function subscribeFullscreen(onChange: () => void): () => void {
  document.addEventListener("fullscreenchange", onChange);
  return () => document.removeEventListener("fullscreenchange", onChange);
}
