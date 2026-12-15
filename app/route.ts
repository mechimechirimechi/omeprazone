// EKSPERIMEN: layar pembuka HTML biasa tanpa React dengan diorama bergerak; game ada di /main.
import { pembukaLoading } from "@/lib/i18n/id-pembuka";

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET(request: Request) {
  const q = new URL(request.url).search;
  const nonce = request.headers.get("x-nonce") ?? "";
  const tip = esc(pembukaLoading.tips[0] ?? "");
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>OmepraZone</title><link rel="icon" href="/favicon.ico?v=2"><link rel="preload" as="image" href="/assets/tiles/hospital-tileset.webp"><style>
:root{--ink:#1c2a6b;--ink-d:#22337d;--paper:#fffbea;--gold:#ffd54a;--gold-hi:#fff0a0;--pink:#f7a8c4;--mint:#8ad889}
*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden;background:#D5C9B1;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--paper)}
canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;pointer-events:none}
.lapis{position:relative;z-index:1;height:100dvh;display:flex;flex-direction:column;justify-content:space-between;padding:8px}
.panel{border:3px solid var(--ink);background:var(--ink-d);box-shadow:inset 0 3px 0 var(--pink),4px 4px 0 rgb(28 42 107/.3)}
header{display:inline-flex;align-items:center;gap:8px;padding:8px 12px}h1{margin:0;font-size:28px;letter-spacing:2px;text-shadow:3px 3px 0 var(--ink)}
.bawah{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;max-width:896px;width:100%;margin:0 auto;padding:12px}
.tip{flex:1;min-width:0}.tip b{display:block;font-size:12px;color:var(--gold-hi);margin-bottom:4px}.tip p{margin:0;font-size:14px;line-height:1.35}
a.siap{display:inline-block;padding:12px 18px;border:3px solid var(--ink);background:var(--gold);color:var(--ink);font-weight:700;text-decoration:none;box-shadow:4px 4px 0 var(--ink)}
</style></head><body><canvas id="diorama-alas" aria-hidden="true"></canvas><canvas id="diorama-anim" aria-hidden="true"></canvas><div class="lapis"><div><header class="panel"><h1>OmepraZone</h1></header></div><section class="panel bawah"><div class="tip"><b>Doc Susi · ${esc(pembukaLoading.tipsLabel)}</b><p>${tip}</p></div><a class="siap" href="/main${esc(q)}">${esc(pembukaLoading.readyButton)}</a></section></div><script nonce="${nonce}" src="/pembuka/diorama.js" defer></script></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
