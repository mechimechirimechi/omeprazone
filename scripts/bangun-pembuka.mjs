// Membundel diorama lobi menjadi satu skrip biasa (tanpa React) untuk halaman pembuka statis.
import { build } from "rolldown";
import path from "node:path";

await build({
  input: "lib/pembuka/diorama-entri.ts",
  platform: "browser",
  resolve: { alias: { "@": path.resolve(".") } },
  output: { file: "public/pembuka/diorama.js", format: "iife", minify: true },
});
