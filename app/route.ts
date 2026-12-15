// Layar pembuka OmepraZone sebagai HTML biasa tanpa React, supaya halaman pertama siap dipakai
// di bawah 1 detik. Diorama lobi tetap bergerak lewat skrip kecil `public/pembuka/pembuka.js`
// (dibangun dari `lib/pembuka/pembuka.ts`). Tombol SAYA SUDAH SIAP membuka game di /main.
import { GAME_TITLE } from "@/lib/config";
import { pembukaLoading, pembukaMenuControl } from "@/lib/i18n/id-pembuka";

const esc = (t: string) =>
  t
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const GAYA = `
:root{--ink:#1c2a6b;--ink-d:#22337d;--paper:#fffbea;--white:#fff;--gold:#ffd54a;--gold-hi:#fff0a0;--pink:#ff9fd2;--mint:#8ad889;--mint-hi:#c6f3b8;--steril-shad:#b7d4f4}
*{box-sizing:border-box}
html,body{margin:0;height:100%;overflow:hidden;background:#D5C9B1;color:var(--paper);font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Helvetica Neue",Arial,sans-serif;-webkit-tap-highlight-color:transparent}
canvas{position:absolute;inset:0;display:block;width:100%;height:100%;image-rendering:pixelated;pointer-events:none}
.lapis{position:relative;z-index:1;display:flex;flex-direction:column;justify-content:space-between;width:100%;height:100dvh;padding:8px max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));overflow-y:auto}
.panel{border:3px solid var(--ink);background:var(--ink-d);color:var(--paper);box-shadow:inset 0 3px 0 var(--pink),4px 4px 0 rgb(28 42 107/.3)}
.plakat{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;animation:turun .35s steps(4,end) both}
.ikon{display:flex;border:2px solid var(--ink);background:#1a275f;padding:4px 4px 0;box-shadow:inset 0 0 0 2px var(--gold)}
.ikon img{width:40px;height:40px;image-rendering:pixelated}
h1{margin:0;font:700 24px/1.1 ui-monospace,"Courier New",monospace;letter-spacing:.1em;text-shadow:3px 3px 0 var(--ink)}
.bawah{display:flex;flex-direction:column;gap:8px;width:100%;max-width:896px;margin:0 auto;padding:12px;text-align:left;animation:naik .35s steps(4,end) both}
.tip{display:flex;flex:1;min-width:0;align-items:center;gap:8px;min-height:44px;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.potret{flex-shrink:0;border:2px solid var(--ink);background:var(--mint);padding:4px;box-shadow:inset 0 0 0 2px var(--gold)}
.potret span{display:block;width:56px;height:56px;background:url(/assets/portraits/susi-talk.webp) 0 0/448px 56px no-repeat;image-rendering:pixelated}
.isi-tip{min-width:0;flex:1}
.judul-tip{display:flex;align-items:center;gap:8px;margin-bottom:4px;font-size:12px;font-weight:700;letter-spacing:.05em;color:var(--gold-hi)}
.nomor{border:1px solid var(--ink);background:#1a275f;padding:2px 4px;color:var(--mint-hi)}
.isi-tip p{margin:0;font-size:14px;line-height:1.35}
.kanan{flex-shrink:0;border-top:2px solid var(--ink);padding-top:8px}
.siap{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:48px;padding:4px 12px;border:3px solid var(--ink);background:var(--mint);color:var(--ink);font-size:16px;font-weight:700;line-height:1.2;text-decoration:none;box-shadow:inset -3px -3px 0 #58b65c,inset 3px 3px 0 var(--mint-hi),3px 3px 0 var(--ink)}
.siap:hover{background:#a3e5a0}.siap:focus-visible{outline:3px solid var(--gold);outline-offset:3px}
.siap:active{transform:translate(2px,2px);box-shadow:inset 3px 3px 0 #58b65c,1px 1px 0 var(--ink)}
.petunjuk{margin-top:4px;font-size:12px;font-weight:700;color:var(--steril-shad)}
.memuat{font-size:12px;font-weight:700;color:var(--mint-hi)}
.bar{height:10px;margin-top:4px;border:2px solid var(--ink);background:#1a275f;overflow:hidden}
.bar span{display:block;width:40%;height:100%;background:repeating-linear-gradient(90deg,var(--mint) 0 12px,var(--mint-hi) 12px 14px);animation:jalan 1.1s steps(11,end) infinite}
[hidden]{display:none!important}
@keyframes turun{from{transform:translateY(-12px);opacity:0}}
@keyframes naik{from{transform:translateY(12px);opacity:0}}
@keyframes jalan{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
@media (min-width:640px){
.lapis{padding:12px}
h1{font-size:36px}
.bawah{flex-direction:row;align-items:center;justify-content:space-between;gap:16px;padding:12px 16px}
.kanan{width:256px;border-top:0;border-left:2px solid var(--ink);padding:0 0 0 16px}
}
@media (prefers-reduced-motion:reduce){.plakat,.bawah,.bar span{animation:none}}
`;

export function GET(request: Request) {
  const nonce = request.headers.get("x-nonce") ?? "";
  const query = new URL(request.url).search;
  const tips = pembukaLoading.tips;
  const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#3250bb">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="${esc(GAME_TITLE)}">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<title>${esc(GAME_TITLE)}</title>
<link rel="icon" href="/favicon.ico?v=2" sizes="64x64" type="image/x-icon">
<link rel="apple-touch-icon" href="/assets/ui/icon-192.png?v=2">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" as="image" href="/assets/tiles/hospital-tileset.webp">
<style>${GAYA}</style>
</head><body>
<canvas id="diorama-alas" aria-hidden="true"></canvas><canvas id="diorama-anim" aria-hidden="true"></canvas>
<div class="lapis">
<div><header class="panel plakat"><div class="ikon"><img src="/assets/ui/icon-64.png?v=2" alt="" width="40" height="40"></div><h1>${esc(GAME_TITLE)}</h1></header></div>
<div style="flex:1;min-height:32px"></div>
<section class="panel bawah">
<button type="button" id="tombol-tip" class="tip" data-tips="${esc(JSON.stringify(tips))}">
<span class="potret"><span></span></span>
<span class="isi-tip"><span class="judul-tip"><span>${esc(pembukaMenuControl.susiName)} · ${esc(pembukaLoading.tipsLabel)}</span><span class="nomor" id="nomor-tip">1/${tips.length}</span></span>
<p id="teks-tip">${esc(tips[0] ?? "")}</p></span>
</button>
<div class="kanan">
<a id="tombol-siap" class="siap" href="/main${esc(query)}"><span><span aria-hidden="true">▶ </span>${esc(pembukaLoading.readyButton)}</span><span aria-hidden="true">→</span></a>
<div id="panel-memuat" class="memuat" role="status" hidden>${esc(pembukaLoading.memuatGame)}<div class="bar"><span></span></div></div>
<div class="petunjuk">${esc(pembukaLoading.pressEnterHint)}</div>
</div>
</section>
</div>
<script nonce="${esc(nonce)}" src="/pembuka/pembuka.js" defer></script>
</body></html>`;
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
    },
  });
}
