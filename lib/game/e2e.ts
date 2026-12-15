/**
 * Mode tes otomatis: aktif hanya bila URL memuat `?e2e=1`.
 * Mengekspos `window.__omz` (snapshot & kontrol waktu) untuk Playwright/bot.
 * Skor dari sesi e2e TIDAK pernah dikirim ke leaderboard global.
 */
export function isE2eMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("e2e") === "1";
  } catch {
    return false;
  }
}

/** `?e2e=1&events=0` mematikan event acak agar tes deterministik. */
export function e2eEventAcakMati(): boolean {
  if (!isE2eMode()) return false;
  return new URLSearchParams(window.location.search).get("events") === "0";
}

/** `?e2e=1&racik=1` membuat setiap pesanan baru Kasir/Packing berupa racikan (tes alur Lab Racik). */
export function e2ePaksaRacikan(): boolean {
  if (!isE2eMode()) return false;
  return new URLSearchParams(window.location.search).get("racik") === "1";
}

/**
 * Cutscene pengenalan 2 tahap selalu aktif di permainan browser normal & saat `?cutscene=1`.
 * Hanya dimatikan pada harness Node tanpa `document` atau sesi e2e lama yang memakai `?e2e=1&events=0`.
 */
export function e2eCutscenePengenalanAktif(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("cutscene") === "1") return true;
    if (typeof document === "undefined") return false;
    if (sp.get("e2e") === "1" && sp.get("events") === "0") return false;
    return true;
  } catch {
    return false;
  }
}
