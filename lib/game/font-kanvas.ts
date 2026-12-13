/**
 * Font teks kanvas = font UI yang sama (Pixelify Sans dari next/font).
 * Nama keluarga dibaca sekali dari variabel CSS `--font-pixel-ui`, lalu `document.fonts.load()`
 * ditunggu sebelum teks kanvas digambar (tanpa getComputedStyle per frame).
 */
let keluarga = "monospace";
let siap = false;
let janji: Promise<void> | null = null;

export function fontKanvas(ukuranPx: number, tebal: "bold" | "normal" = "bold"): string {
  return `${tebal} ${ukuranPx}px ${keluarga}`;
}

export function fontKanvasSiap(): boolean {
  return siap;
}

export function siapkanFontKanvas(): Promise<void> {
  if (janji) return janji;
  if (typeof document === "undefined") return Promise.resolve();
  const varCss = getComputedStyle(document.documentElement)
    .getPropertyValue("--font-pixel-ui")
    .trim();
  const fam = varCss || getComputedStyle(document.body).fontFamily || "monospace";
  janji = (async () => {
    try {
      if (document.fonts?.load) {
        await Promise.race([
          document.fonts.load(`700 12px ${fam}`),
          new Promise((r) => setTimeout(r, 3000)),
        ]);
      }
    } catch {
      // gagal → tetap pakai fallback
    }
    keluarga = `${fam}, monospace`;
    siap = true;
  })();
  return janji;
}
