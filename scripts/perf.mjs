// test:perf — ukuran bundle, Lighthouse mobile (halaman menu), FPS & long task saat bermain
// (normal dan CPU throttling 4×), serta memori pada tes soak shift dipercepat.
// Prasyarat: `npm run build` sudah dijalankan. Hasil: reports/perf/ (JSON, HTML, summary.md).
// Bila Chrome/Chromium tidak tersedia di luar CI, bagian browser dicatat "dilewati" beserta alasannya;
// di CI (env CI=true) ketiadaan browser dianggap gagal.
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.PERF_PORT ?? 3200);
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = "reports/perf";
fs.mkdirSync(OUT, { recursive: true });

const TARGET = {
  lhPerformance: 90,
  lcpMs: 2500,
  tbtMs: 200,
  cls: 0.05,
  initialJsKB: 200,
  transferKB: 1024,
  fpsDesktop: 55,
  fpsThrottled: 30,
  longTaskMs: 100,
  ttiMs: 1000,
};

const hasil = { measuredAt: new Date().toISOString(), skipped: [], metrics: [] };
const catat = (id, nama, nilai, target, lulus, satuan = "") =>
  hasil.metrics.push({ id, nama, nilai: `${nilai}${satuan}`, angka: nilai, target, lulus });

// 1) Ukuran bundle (tanpa browser)
execFileSync(process.execPath, ["scripts/bundle-size.mjs", "sesudah"], { stdio: "inherit" });
const bundle = JSON.parse(fs.readFileSync(`${OUT}/bundle-sesudah.json`, "utf8"));
// Sampai menu = skrip layar pembuka (/) + JS awal halaman game (/main).
const jsSampaiMenu = +((bundle.pembukaJsGzipKB ?? 0) + bundle.initialJsGzipKB).toFixed(1);
catat("initialJsKB", "JS awal sampai menu (gzip, pembuka + game)", jsSampaiMenu, `≤ ${TARGET.initialJsKB} KB`, jsSampaiMenu <= TARGET.initialJsKB, " KB");

// 2) Cari browser
async function cariChrome() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  try {
    const { chromium } = await import("@playwright/test");
    const p = chromium.executablePath();
    if (p && fs.existsSync(p)) return p;
  } catch {}
  try {
    const { Launcher } = await import("chrome-launcher");
    const ada = Launcher.getInstallations();
    if (ada.length) return ada[0];
  } catch {}
  return null;
}

const chromePath = await cariChrome();
if (!chromePath) {
  const alasan = "Chrome/Chromium tidak ditemukan di mesin ini (set CHROME_PATH atau jalankan `npx playwright install chromium`).";
  hasil.skipped.push(`Lighthouse, FPS, long task, dan memori: ${alasan}`);
  tulisRingkasan();
  if (process.env.CI) {
    console.error(`test:perf GAGAL di CI: ${alasan}`);
    process.exit(1);
  }
  console.warn(`test:perf: bagian browser dilewati — ${alasan}`);
  process.exit(0);
}

// 3) Jalankan server produksi
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
  env: { ...process.env, E2E_ALLOW: "1" },
  stdio: "ignore",
});
const berhenti = () => { try { server.kill("SIGTERM"); } catch {} };
process.on("exit", berhenti);
for (let i = 0; i < 120; i += 1) {
  try { if ((await fetch(BASE)).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 500));
}

let gagal = false;
try {
  // 3a) Lighthouse mobile (profil bawaan: Moto G Power, 4G lambat simulasi, CPU 4×)
  const { default: lighthouse } = await import("lighthouse");
  const chromeLauncher = await import("chrome-launcher");
  const chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ["--headless=new", "--no-sandbox"] });
  try {
    // Angka Lighthouse di CI naik-turun ±500 ms antar-run, jadi diukur beberapa kali dan
    // yang dilaporkan adalah run dengan TTI median (profil uji tidak diubah).
    const jumlahRun = Math.max(1, Number(process.env.LH_RUNS ?? 3));
    const semua = [];
    for (let i = 0; i < jumlahRun; i += 1) {
      const run = await lighthouse(`${BASE}/`, { port: chrome.port, output: ["json", "html"], onlyCategories: ["performance"], logLevel: "error" });
      semua.push(run);
      console.log(`[perf] Lighthouse run ${i + 1}/${jumlahRun}: TTI ${Math.round(run.lhr.audits.interactive.numericValue)} ms, skor ${Math.round((run.lhr.categories.performance.score ?? 0) * 100)}`);
    }
    const urut = [...semua].sort((x, y) => x.lhr.audits.interactive.numericValue - y.lhr.audits.interactive.numericValue);
    const r = urut[Math.floor((urut.length - 1) / 2)];
    const ttiSemua = semua.map((x) => Math.round(x.lhr.audits.interactive.numericValue));
    const [json, html] = r.report;
    fs.writeFileSync(`${OUT}/lighthouse-menu.json`, json);
    fs.writeFileSync(`${OUT}/lighthouse-menu.html`, html);
    const a = r.lhr.audits;
    const skor = Math.round((r.lhr.categories.performance.score ?? 0) * 100);
    const lcp = Math.round(a["largest-contentful-paint"].numericValue);
    const tbt = Math.round(a["total-blocking-time"].numericValue);
    const cls = +a["cumulative-layout-shift"].numericValue.toFixed(3);
    const transfer = Math.round(a["total-byte-weight"].numericValue / 1024);
    const tti = Math.round(a["interactive"].numericValue);
    catat("lhPerformance", "Lighthouse Performance (mobile, menu)", skor, `≥ ${TARGET.lhPerformance}`, skor >= TARGET.lhPerformance);
    catat("lcpMs", "LCP", lcp, `≤ ${TARGET.lcpMs} ms`, lcp <= TARGET.lcpMs, " ms");
    catat("tbtMs", "TBT", tbt, `≤ ${TARGET.tbtMs} ms`, tbt <= TARGET.tbtMs, " ms");
    catat("cls", "CLS", cls, `≤ ${TARGET.cls}`, cls <= TARGET.cls);
    catat("transferKB", "Transfer awal (Lighthouse total byte weight)", transfer, `≤ ${TARGET.transferKB} KB`, transfer <= TARGET.transferKB, " KB");
    catat("ttiMs", `Waktu sampai interaktif (4G simulasi, median ${ttiSemua.length} run: ${ttiSemua.join(" / ")} ms)`, tti, `≤ ${TARGET.ttiMs} ms`, tti <= TARGET.ttiMs, " ms");
    // Rincian untuk log CI: apa yang paling besar diunduh & apa yang paling lama memakai CPU
    const daftar = (id) => a[id]?.details?.items ?? [];
    const pendek = (u) => String(u ?? "").replace(BASE, "").slice(0, 90);
    console.log("[perf] unduhan terbesar:");
    for (const it of [...daftar("network-requests")].sort((x, y) => (y.transferSize ?? 0) - (x.transferSize ?? 0)).slice(0, 15))
      console.log(`  ${Math.round((it.transferSize ?? 0) / 1024)} KB  ${pendek(it.url)}`);
    console.log("[perf] waktu CPU per skrip (bootup-time):");
    for (const it of daftar("bootup-time").slice(0, 8))
      console.log(`  total ${Math.round(it.total)} ms, eval ${Math.round(it.scripting)} ms  ${pendek(it.url)}`);
    console.log("[perf] rincian kerja main thread:");
    for (const it of daftar("mainthread-work-breakdown").slice(0, 8))
      console.log(`  ${Math.round(it.duration)} ms  ${it.groupLabel ?? it.group}`);
    console.log("[perf] long task:");
    for (const it of daftar("long-tasks").slice(0, 10))
      console.log(`  ${Math.round(it.duration)} ms @${Math.round(it.startTime)} ms  ${pendek(it.url)}`);
  } finally {
    await chrome.kill();
  }

  // 3b) FPS, long task, memori — Playwright + CDP
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ executablePath: chromePath, args: ["--no-sandbox", "--enable-precise-memory-info"] });
  const ukurFps = async (throttle) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript(() => {
      localStorage.setItem("fc_tutorial_status_v1", "dilewati");
      localStorage.setItem("fc_muted_v1", "1");
    });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(`${BASE}/?e2e=1&events=0`);
    // Layar pembuka (/) adalah HTML statis; SIAP membuka /main dan menu terbuka sendiri.
    await page.getByRole("link", { name: /SAYA SUDAH SIAP/i }).click({ timeout: 90_000 });
    await page.getByRole("button", { name: /MULAI MAIN/i }).click({ timeout: 90_000 });
    // Alur setup bertahap: nama → karakter → tempat bekerja → kesulitan
    await page.locator('[data-ui="input-nama-pemain"]').fill("Perf");
    await page.locator('[data-ui="tombol-lanjut-setup"]').click();
    await page.locator('[data-ui="tombol-lanjut-setup"]').click();
    await page.locator('[data-ui="tombol-lanjut-setup"]').click();
    await page.getByRole("button", { name: /Mulai Shift/i }).click();
    await page.waitForFunction(() => Boolean(window.__omz));
    if (throttle > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    const r = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const lama = [];
          const obs = new PerformanceObserver((l) => { for (const e of l.getEntries()) lama.push(e.duration); });
          try { obs.observe({ type: "longtask", buffered: false }); } catch {}
          let n = 0;
          const t0 = performance.now();
          const tick = () => {
            n += 1;
            if (performance.now() - t0 < 8000) requestAnimationFrame(tick);
            else {
              obs.disconnect();
              const dur = (performance.now() - t0) / 1000;
              resolve({ fps: n / dur, longTasks: lama.length, longTaskAvg: lama.length ? lama.reduce((a, b) => a + b, 0) / lama.length : 0 });
            }
          };
          requestAnimationFrame(tick);
        }),
    );
    // Soak: shift penuh dipercepat, ukur heap sebelum/sesudah
    let mem = null;
    if (throttle === 1) {
      await cdp.send("HeapProfiler.collectGarbage");
      const h0 = (await cdp.send("Runtime.getHeapUsage")).usedSize;
      await page.evaluate(() => window.__omz.setTimeScale(60));
      await page.waitForFunction(() => window.__omz.state().ended, null, { timeout: 180_000 }).catch(() => {});
      await cdp.send("HeapProfiler.collectGarbage");
      const h1 = (await cdp.send("Runtime.getHeapUsage")).usedSize;
      mem = { awalMB: +(h0 / 1048576).toFixed(1), akhirMB: +(h1 / 1048576).toFixed(1) };
    }
    await ctx.close();
    return { ...r, mem };
  };
  const normal = await ukurFps(1);
  const lambat = await ukurFps(4);
  await browser.close();
  catat("fpsDesktop", "FPS bermain (desktop)", Math.round(normal.fps), `≥ ${TARGET.fpsDesktop}`, normal.fps >= TARGET.fpsDesktop);
  catat("fpsThrottled", "FPS bermain (CPU 4×)", Math.round(lambat.fps), `≥ ${TARGET.fpsThrottled}`, lambat.fps >= TARGET.fpsThrottled);
  catat("longTaskAvgMs", "Rata-rata long task saat bermain (CPU 4×)", Math.round(lambat.longTaskAvg), `≤ ${TARGET.longTaskMs} ms`, lambat.longTaskAvg <= TARGET.longTaskMs, " ms");
  if (normal.mem) {
    const naik = normal.mem.akhirMB - normal.mem.awalMB;
    catat("heapGrowthMB", "Pertumbuhan heap setelah shift penuh dipercepat", +naik.toFixed(1), "≤ 15 MB", naik <= 15, " MB");
  }
} catch (e) {
  gagal = true;
  hasil.error = String(e?.stack ?? e);
  console.error(e);
} finally {
  berhenti();
}

tulisRingkasan();
const meleset = hasil.metrics.filter((m) => !m.lulus);
console.log(`test:perf: ${hasil.metrics.length} metrik, ${meleset.length} di luar target`);
for (const m of hasil.metrics) console.log(` ${m.lulus ? "✓" : "✗"} ${m.nama}: ${m.nilai} (target ${m.target})`);
// Metrik yang meleset dicatat di ringkasan, tidak menggagalkan suite;
// kegagalan teknis pengukuran tetap menggagalkan.
process.exit(gagal ? 1 : 0);

function tulisRingkasan() {
  const base = (() => { try { return JSON.parse(fs.readFileSync("reports/baseline.json", "utf8")); } catch { return {}; } })();
  for (const m of hasil.metrics) m.sebelum = base[m.id] ?? null;
  fs.writeFileSync(path.join(OUT, "summary.json"), JSON.stringify(hasil, null, 2));
  const md = [
    "# Ringkasan performa",
    "",
    `Diukur: ${hasil.measuredAt}`,
    "",
    "| Metrik | Sebelum | Sesudah | Target | Status |",
    "|---|---|---|---|---|",
    ...hasil.metrics.map((m) => `| ${m.nama} | ${m.sebelum ?? "–"} | ${m.nilai} | ${m.target} | ${m.lulus ? "tercapai" : "belum"} |`),
    "",
    ...(hasil.skipped.length ? ["## Dilewati", "", ...hasil.skipped.map((s) => `- ${s}`), ""] : []),
  ];
  fs.writeFileSync(path.join(OUT, "summary.md"), md.join("\n"));
}
