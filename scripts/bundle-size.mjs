// Mengukur JS/CSS awal halaman menu dari hasil `next build` tanpa browser:
// membaca <script src>/<link rel=stylesheet|preload> di .next/server/app/index.html
// lalu menghitung ukuran mentah dan gzip. Hasil: reports/perf/bundle-<label>.json
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const label = process.argv[2] ?? "sesudah";
const html = fs.readFileSync(".next/server/app/index.html", "utf8");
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
const out = {
  label,
  measuredAt: new Date().toISOString(),
  initialJsGzipKB: +(sum("gzip", "js") / 1024).toFixed(1),
  initialJsRawKB: +(sum("raw", "js") / 1024).toFixed(1),
  initialCssGzipKB: +(sum("gzip", "css") / 1024).toFixed(1),
  fontKB: +(sum("raw", "woff2") / 1024).toFixed(1),
  htmlGzipKB: +(htmlGz / 1024).toFixed(1),
  allJsChunksGzipKB: +(totalJsGz / 1024).toFixed(1),
  files: rows,
};
fs.mkdirSync("reports/perf", { recursive: true });
fs.writeFileSync(`reports/perf/bundle-${label}.json`, JSON.stringify(out, null, 2));
console.log(`bundle (${label}): JS awal ${out.initialJsGzipKB} KB gzip, CSS ${out.initialCssGzipKB} KB gzip, font ${out.fontKB} KB, semua chunk JS ${out.allJsChunksGzipKB} KB gzip`);
