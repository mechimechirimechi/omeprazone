// Pembuat docs/TEST_REPORT.md dari hasil Vitest, Playwright, cakupan, perf, dan pemindaian rahasia.
import fs from "node:fs";
import path from "node:path";

const baca = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch { return null; } };
const baris = [];
const tulis = (s = "") => baris.push(s);
const dtk = (ms) => `${(ms / 1000).toFixed(1)} dtk`;

tulis("# TEST_REPORT — OmepraZone");
tulis("");
tulis(`Dibuat: ${new Date().toISOString()}`);
tulis("");
tulis("## Ringkasan suite");
tulis("");
tulis("| Suite | Lulus | Gagal | Dilewati | Durasi |");
tulis("|---|---|---|---|---|");

const vit = baca("reports/unit/results.json");
if (vit) {
  const dur = (vit.testResults ?? []).reduce((a, f) => a + ((f.endTime ?? 0) - (f.startTime ?? 0)), 0);
  tulis(`| Unit + properti (Vitest) | ${vit.numPassedTests} | ${vit.numFailedTests} | ${vit.numPendingTests + (vit.numTodoTests ?? 0)} | ${dtk(dur)} |`);
}
const vitSec = baca("reports/security/unit-results.json");
if (vitSec) tulis(`| Keamanan unit (Vitest) | ${vitSec.numPassedTests} | ${vitSec.numFailedTests} | ${vitSec.numPendingTests} | – |`);

const perSuite = new Map();
const pw = baca("reports/playwright/results.json");
const skipAlasan = [];
const kumpul = (suite, file) => {
  for (const s of suite.suites ?? []) kumpul(s, file ?? s.file);
  for (const spec of suite.specs ?? []) {
    const kunci = (file ?? spec.file ?? "").split(/[\\/]/)[0] || "lain";
    const e = perSuite.get(kunci) ?? { lulus: 0, gagal: 0, lewat: 0, ms: 0 };
    for (const t of spec.tests ?? []) {
      const r = t.results?.at(-1);
      e.ms += r?.duration ?? 0;
      if (t.status === "skipped") {
        e.lewat += 1;
        const a = t.annotations?.find((x) => x.type === "skip")?.description;
        if (a) skipAlasan.push(`${t.projectName}: ${spec.title} — ${a}`);
      } else if (t.status === "expected" || t.status === "flaky") e.lulus += 1;
      else e.gagal += 1;
    }
    perSuite.set(kunci, e);
  }
};
if (pw) for (const s of pw.suites ?? []) kumpul(s, s.file);
const nama = { e2e: "E2E (Playwright)", layout: "Layout & aksesibilitas", perf: "Performa (Playwright)", security: "Keamanan (Playwright)" };
for (const [k, e] of perSuite) tulis(`| ${nama[k] ?? k} | ${e.lulus} | ${e.gagal} | ${e.lewat} | ${dtk(e.ms)} |`);
const sec = baca("reports/security/secrets.json");
if (sec) tulis(`| Pemindaian rahasia | ${sec.findings.length === 0 ? 1 : 0} | ${sec.findings.length ? 1 : 0} | 0 | – |`);

tulis("");
if (skipAlasan.length) {
  tulis("### Tes dilewati (dengan alasan)");
  tulis("");
  const unik = [...new Set(skipAlasan.map((s) => s.replace(/^[^:]+: /, "")))];
  for (const s of unik) tulis(`- ${s}`);
  tulis("");
}

const cov = baca("reports/coverage/coverage-summary.json");
if (cov) {
  tulis("## Cakupan unit (modul logika inti)");
  tulis("");
  tulis("| Metrik | % |");
  tulis("|---|---|");
  for (const k of ["statements", "branches", "functions", "lines"]) tulis(`| ${k} | ${cov.total[k].pct} |`);
  tulis("");
}

const perf = baca("reports/perf/summary.json");
const base = baca("reports/baseline/perf-summary.json") ?? baca("reports/baseline/bundle.json");
if (perf) {
  tulis("## Metrik performa (sebelum → sesudah)");
  tulis("");
  tulis("| Metrik | Sebelum | Sesudah | Target |");
  tulis("|---|---|---|---|");
  for (const m of perf.metrics ?? []) tulis(`| ${m.nama} | ${base?.[m.id] ?? m.sebelum ?? "–"} | ${m.nilai} | ${m.target ?? "–"} |`);
  tulis("");
}

const shots = [];
const walk = (d) => { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else if (p.endsWith(".png")) shots.push(p.replaceAll("\\", "/")); } };
walk("reports/screens");
tulis("## Screenshot");
tulis("");
tulis(`${shots.length} berkas di \`reports/screens/\`.`);
for (const s of shots.slice(0, 40)) tulis(`- \`${s}\``);
if (shots.length > 40) tulis(`- … (${shots.length - 40} lagi)`);
tulis("");
tulis("## Lokasi laporan");
tulis("");
tulis("- Playwright HTML: `reports/playwright/html/index.html`");
tulis("- Vitest HTML: `reports/unit/index.html`; cakupan: `reports/coverage/index.html`");
tulis("- Lighthouse: `reports/perf/lighthouse-menu.html` (JSON di sebelahnya)");
tulis("- Pemindaian rahasia: `reports/security/secrets.json`");

fs.mkdirSync("docs", { recursive: true });
fs.writeFileSync("docs/TEST_REPORT.md", baris.join("\n") + "\n");
console.log("docs/TEST_REPORT.md diperbarui");
