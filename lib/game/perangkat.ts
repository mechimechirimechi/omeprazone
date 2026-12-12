/**
 * Utilitas perangkat untuk sesi bermain: Wake Lock layar & kunci orientasi landscape.
 * Semua gagal diam-diam bila tidak didukung browser.
 */

interface WakeLockSentinelLike {
  release: () => Promise<void>;
  released?: boolean;
}

let sentinel: WakeLockSentinelLike | null = null;

export async function mintaWakeLock(): Promise<void> {
  if (typeof navigator === "undefined" || document.visibilityState !== "visible") return;
  const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLockSentinelLike> } }).wakeLock;
  if (!wl || (sentinel && !sentinel.released)) return;
  try {
    sentinel = await wl.request("screen");
  } catch {
    sentinel = null;
  }
}

export async function lepasWakeLock(): Promise<void> {
  const s = sentinel;
  sentinel = null;
  if (s) {
    try {
      await s.release();
    } catch {
      // noop
    }
  }
}

/** Upaya mengunci landscape — hanya setelah gestur dan biasanya hanya dalam layar penuh. */
export function cobaKunciLandscape(): void {
  if (typeof screen === "undefined") return;
  const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  if (!o || typeof o.lock !== "function") return;
  void o.lock("landscape").catch(() => {});
}
