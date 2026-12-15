// EKSPERIMEN: layar pembuka HTML biasa tanpa React; game ada di /main.
export function GET(request: Request) {
  const q = new URL(request.url).search;
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>OmepraZone</title><link rel="icon" href="/favicon.ico?v=2"><style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#D5C9B1;font-family:system-ui,sans-serif;color:#1c2a6b}main{text-align:center;padding:16px}h1{font-size:40px;margin:0 0 24px;letter-spacing:2px}a{display:inline-block;padding:14px 22px;border:3px solid #1c2a6b;background:#ffd35c;color:#1c2a6b;font-weight:700;text-decoration:none;box-shadow:4px 4px 0 #1c2a6b}</style></head><body><main><h1>OmepraZone</h1><a href="/main${q}">SAYA SUDAH SIAP</a></main></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
