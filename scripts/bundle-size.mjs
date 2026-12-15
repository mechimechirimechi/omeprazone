// Mengukur JS/CSS awal halaman menu dari hasil `next build` tanpa browser:
// membaca <script src>/<link rel=stylesheet|preload> di HTML halaman game (/main, tempat menu berada)
// lalu menghitung ukuran mentah dan gzip. Skrip layar pembuka (/) dicatat terpisah.
// Halaman dirender dinamis (nonce CSP, Fase F), jadi HTML diambil dari `next start` sementara;
// bila build lama masih punya .next/server/app/index.html, berkas itu dipakai. Hasil: reports/perf/bundle-<label>.json
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const label = process.argv[2] ?? "sesudah";
async function ambilHtml() {
  if (fs.existsSync(".next/server/app/main.html")) return fs.readFileSync(".next/server/app/main.html", "utf8");
  const port = 3400 + Math.floor(Math.random() * 200);
  const srv = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
    env: { ...process.env, NODE_ENV: "production" },
    stdio: "ignore",
  });
  try {
    for (let i = 0; i < 160; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${port}/main`);
        if (r.ok) return await r.text();
      } catch {
        // belum siap
      }
      await new Promise((ok) => setTimeout(ok, 250));
    }
    throw new Error("next start tidak menjawab");
  } finally {
    srv.kill();
  }
}

const html = await ambilHtml();
const refs = new Set();
for (const m of html.matchAll(/<script([^>]+)src="([^"]+)"([^>]*)>/g)) if (!/noModule/i.test(m[1] + m[3])) refs.add(m[2]); // skrip noModule (polyfill) tidak dimuat browser modern
for (const m of html.matchAll(/<link[^>]+href="([^"]+\.(?:css|js|woff2))"/g)) refs.add(m[1]);

const rows = [];
for (const ref of refs) {
  const rel = ref.replace(/^\/_next\//, "").split("?")[0];
  const p = path.join(".next", rel);
  if (!fs.existsSync(p)) continue;
  const buf = fs.readFileSync(p);
  rows.push({ file: rel, kind: path.extname(rel).slice(1), raw: buf.length, gzip: zlib.gzipSync(buf, { level: 9 }).length });
}
const sum = (k, kind) => rows.filter((r) => !kind || r.kind === kind).reduce((a, r) => a + r[k], 0);
const htmlGz = zlib.gzipSync(Buffer.from(html)).length;
const allChunks = fs.readdirSync(".next/static/chunks").filter((f) => f.endsWith(".js"));
const totalJsGz = allChunks.reduce((a, f) => a + zlib.gzipSync(fs.readFileSync(path.join(".next/static/chunks", f))).length, 0);
const pembuka = "public/pembuka/pembuka.js";
const pembukaJsGzipKB = fs.existsSync(pembuka) ? +(zlib.gzipSync(fs.readFileSync(pembuka), { level: 9 }).length / 1024).toFixed(1) : 0;
const out = {
  label,
  measuredAt: new Date().toISOString(),
  initialJsGzipKB: +(sum("gzip", "js") / 1024).toFixed(1),
  initialJsRawKB: +(sum("raw", "js") / 1024).toFixed(1),
  initialCssGzipKB: +(sum("gzip", "css") / 1024).toFixed(1),
  fontKB: +(sum("raw", "woff2") / 1024).toFixed(1),
  pembukaJsGzipKB,
  htmlGzipKB: +(htmlGz / 1024).toFixed(1),
  allJsChunksGzipKB: +(totalJsGz / 1024).toFixed(1),
  files: rows,
};
fs.mkdirSync("reports/perf", { recursive: true });
fs.writeFileSync(`reports/perf/bundle-${label}.json`, JSON.stringify(out, null, 2));
console.log(`bundle (${label}): JS layar pembuka ${out.pembukaJsGzipKB} KB gzip, JS awal game ${out.initialJsGzipKB} KB gzip, CSS ${out.initialCssGzipKB} KB gzip, font ${out.fontKB} KB, semua chunk JS ${out.allJsChunksGzipKB} KB gzip`);
