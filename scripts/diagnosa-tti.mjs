// Sementara: diagnosa TTI Lighthouse (beberapa run) + atribusi long task dari trace.
import { spawn } from "node:child_process";
import fs from "node:fs";
const PORT = 3300, BASE = `http://127.0.0.1:${PORT}`;
const RUNS = Number(process.env.RUNS ?? 3);
const { chromium } = await import("@playwright/test");
const chromePath = chromium.executablePath();
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env: { ...process.env, E2E_ALLOW: "1" }, stdio: "ignore" });
process.on("exit", () => { try { server.kill(); } catch {} });
for (let i = 0; i < 120; i += 1) { try { if ((await fetch(BASE)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
const { default: lighthouse } = await import("lighthouse");
const chromeLauncher = await import("chrome-launcher");
const ttis = [];
for (let run = 0; run < RUNS; run += 1) {
  const chrome = await chromeLauncher.launch({ chromePath, chromeFlags: ["--headless=new", "--no-sandbox"] });
  try {
    const r = await lighthouse(`${BASE}/`, { port: chrome.port, output: "json", onlyCategories: ["performance"], logLevel: "error" });
    const a = r.lhr.audits;
    const tti = Math.round(a.interactive.numericValue);
    ttis.push(tti);
    const m = a.metrics.details.items[0];
    console.log(`\n=== RUN ${run + 1}: TTI ${tti} | FCP ${Math.round(a["first-contentful-paint"].numericValue)} | LCP ${Math.round(a["largest-contentful-paint"].numericValue)} | obsTTI? ${m.observedInteractive ?? "-"} obsFCP ${m.observedFirstContentfulPaint} obsLCP ${m.observedLargestContentfulPaint} obsLoad ${m.observedLoad}`);
    for (const it of (a["long-tasks"]?.details?.items ?? []).slice(0, 12)) console.log(`  LT ${Math.round(it.duration)} ms @${Math.round(it.startTime)} ${String(it.url).replace(BASE, "").slice(0, 60)}`);
    for (const it of (a["user-timings"]?.details?.items ?? []).filter((x) => x.timingType === "Measure").slice(0, 40)) console.log(`  UT ${it.name} @${Math.round(it.startTime)} ${it.duration?.toFixed(1)}ms`);
    console.log("  LCP-EL", JSON.stringify(a["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]?.node ?? a["largest-contentful-paint-element"]?.details?.items?.[0] ?? null).slice(0, 400));
    // Trace: tugas top-level > 6 ms di thread utama renderer (teramati, tanpa throttle) dan isinya
    const ev = r.artifacts?.Trace?.traceEvents ?? [];
    const names = new Map();
    for (const e of ev) if (e.name === "thread_name" && e.args?.name === "CrRendererMain") names.set(`${e.pid}:${e.tid}`, true);
    const fcpEv = ev.find((e) => e.name === "firstContentfulPaint");
    const t0 = fcpEv ? fcpEv.ts - m.observedFirstContentfulPaint * 1000 : 0;
    const diMain = (e) => names.has(`${e.pid}:${e.tid}`);
    const tasks = ev.filter((e) => e.ph === "X" && diMain(e) && e.name === "RunTask" && e.dur > 6000 && e.ts >= t0);
    console.log(`  (trace ${ev.length} event, ${tasks.length} task > 6 ms)`);
    for (const t of tasks.slice(0, 40)) {
      const kids = ev.filter((e) => e.ph === "X" && e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + (e.dur ?? 0) <= t.ts + t.dur && e !== t && (e.dur ?? 0) > 1000);
      const ring = kids.map((k) => {
        const d = k.args?.data ?? {};
        const info = d.functionName || (d.url ? String(d.url).replace(BASE, "").slice(-45) : "") || d.type || "";
        return `${k.name}${info ? `(${info}${d.lineNumber != null ? ":" + d.lineNumber + ":" + d.columnNumber : ""})` : ""} ${(k.dur / 1000).toFixed(1)}`;
      }).slice(0, 12).join(" | ");
      console.log(`  TASK @${((t.ts - t0) / 1000).toFixed(0)} ${(t.dur / 1000).toFixed(1)}ms: ${ring}`);
    }
    // Permintaan jaringan (teramati)
    for (const it of (a["network-requests"]?.details?.items ?? [])) console.log(`  NET ${Math.round(it.networkRequestTime ?? it.startTime ?? 0)}-${Math.round(it.networkEndTime ?? it.endTime ?? 0)} ${Math.round((it.transferSize ?? 0) / 1024)}KB ${it.priority ?? ""} ${String(it.url).replace(BASE, "").slice(0, 70)}`);
  } finally { await chrome.kill(); }
}
ttis.sort((x, y) => x - y);
console.log(`\nTTI per run: ${ttis.join(", ")} | median ${ttis[Math.floor(ttis.length / 2)]}`);
process.exit(0);
