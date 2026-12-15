// Membundel skrip layar pembuka statis (diorama + tombol SIAP, tanpa React) menjadi satu berkas
// `public/pembuka/pembuka.js`. Dijalankan otomatis sebelum `next build` dan `next dev`.
import path from "node:path";
import { build } from "vite";

const akar = process.cwd();
await build({
  configFile: false,
  publicDir: false,
  logLevel: "warn",
  resolve: { alias: { "@": akar } },
  build: {
    outDir: path.join(akar, "public/pembuka"),
    emptyOutDir: true,
    copyPublicDir: false,
    minify: true,
    target: "es2020",
    lib: {
      entry: path.join(akar, "lib/pembuka/pembuka.ts"),
      formats: ["iife"],
      name: "omzPembuka",
      fileName: () => "pembuka.js",
    },
  },
});
