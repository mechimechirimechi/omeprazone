/**
 * Tes HTTP terhadap server produksi sungguhan (`next start`, hasil `npm run build`) dengan penyedia memori (E2E_ALLOW=1).
 * Memeriksa header keamanan, CSP ber-nonce pada SEMUA skrip, cookie sesi, dan CSP API.
 * `npm run test:all` selalu membangun dulu; bila belum ada build, tes ini dilewati dengan alasan yang jelas.
 */
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ADA_BUILD = existsSync(".next/BUILD_ID");
const PORT = 3190 + Math.floor(Math.random() * 50);
const BASE = `http://127.0.0.1:${PORT}`;
let proses: ChildProcess | null = null;

async function tungguSiap() {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`${BASE}/api/auth/me`);
      if (r.status < 500) return;
    } catch {
      // belum siap
    }
    await new Promise((s) => setTimeout(s, 250));
  }
  throw new Error("server tidak siap");
}

beforeAll(async () => {
  if (!ADA_BUILD) return;
  proses = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    env: { ...process.env, E2E_ALLOW: "1", NODE_ENV: "production", SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "" },
    stdio: "ignore",
  });
  await tungguSiap();
}, 60_000);

afterAll(() => {
  proses?.kill();
});

const asal = { Origin: BASE, "Content-Type": "application/json" };

describe.skipIf(!ADA_BUILD)("server produksi (butuh `npm run build`)", () => {
  it.each(["/", "/main"])("halaman %s: CSP ketat ber-nonce + header keamanan", async (jalur) => {
    const r = await fetch(`${BASE}${jalur}`);
    expect(r.status).toBe(200);
    const csp = r.headers.get("content-security-policy") ?? "";
    for (const d of [
      "default-src 'self'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ]) {
      expect(csp).toContain(d);
    }
    expect(csp).not.toContain("unsafe-eval");
    const nonce = /'nonce-([A-Za-z0-9+/=]+)'/.exec(csp)?.[1];
    expect(nonce).toBeTruthy();
    expect(r.headers.get("x-content-type-options")).toBe("nosniff");
    expect(r.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    const pp = r.headers.get("permissions-policy") ?? "";
    expect(pp).toContain("camera=()");
    expect(pp).toContain("microphone=()");
    expect(pp).toContain("geolocation=()");
    expect(pp).toContain("fullscreen=(self)");
    expect(r.headers.get("x-frame-options")).toBe("DENY");
    expect(r.headers.get("x-powered-by")).toBeNull();

    const html = await r.text();
    const skrip = html.match(/<script\b[^>]*>/g) ?? [];
    expect(skrip.length).toBeGreaterThan(0);
    for (const tag of skrip) expect(tag).toContain(`nonce="${nonce}"`);
    // Nonce berbeda di setiap permintaan
    const r2 = await fetch(`${BASE}${jalur}`);
    expect(r2.headers.get("content-security-policy")).not.toBe(csp);
  });

  it("API: CSP default-src 'none' dan no-store", async () => {
    const r = await fetch(`${BASE}/api/auth/me`);
    expect(r.headers.get("content-security-policy")).toContain("default-src 'none'");
    expect(r.headers.get("cache-control")).toContain("no-store");
    expect(r.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("daftar → cookie __Host- HttpOnly Secure SameSite=Lax; /me membaca sesi; Origin asing ditolak", async () => {
    const nama = `uji_${Date.now() % 1_000_000}`;
    const r = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: asal,
      body: JSON.stringify({ username: nama, password: "frasa panjang sekali 42" }),
    });
    expect(r.status).toBe(201);
    const cookies = r.headers.getSetCookie();
    expect(cookies.length).toBe(2);
    for (const c of cookies) expect(c).toMatch(/^__Host-omz_/);
    for (const c of cookies) {
      expect(c).toMatch(/HttpOnly/i);
      expect(c).toMatch(/Secure/i);
      expect(c).toMatch(/SameSite=lax/i);
    }
    const kue = cookies.map((c) => c.split(";")[0]).join("; ");
    expect(await (await fetch(`${BASE}/api/auth/me`, { headers: { cookie: kue } })).json()).toEqual({ username: nama });

    const jahat = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { ...asal, Origin: "https://jahat.example" },
      body: JSON.stringify({ username: nama, password: "frasa panjang sekali 42" }),
    });
    expect(jahat.status).toBe(403);
  });

  it("CORS tertutup: preflight dari origin lain tidak diizinkan", async () => {
    const r = await fetch(`${BASE}/api/auth/login`, {
      method: "OPTIONS",
      headers: { Origin: "https://jahat.example", "Access-Control-Request-Method": "POST" },
    });
    expect(r.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("mode admin lewat HTTP: pemain biasa & tamu mendapat 404 di semua API admin; halaman /admin noindex tanpa data", async () => {
    const nama = `ujiadm_${Date.now() % 1_000_000}`;
    const r = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: asal,
      body: JSON.stringify({ username: nama, password: "frasa panjang sekali 42" }),
    });
    const kue = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    for (const jalur of ["status", "ringkasan", "akun", "skor", "audit"]) {
      for (const cookie of [undefined, kue, `${kue}; __Host-omz_admin=palsu.123.abc.def`]) {
        const res = await fetch(`${BASE}/api/admin/${jalur}`, { headers: { ...asal, ...(cookie ? { cookie } : {}) } });
        expect(res.status, `${jalur} ${cookie ? "pemain" : "tamu"}`).toBe(404);
        expect(res.headers.get("cache-control")).toContain("no-store");
      }
    }
    const masuk = await fetch(`${BASE}/api/admin/masuk`, {
      method: "POST",
      headers: { ...asal, cookie: kue },
      body: JSON.stringify({ password: "frasa panjang sekali 42" }),
    });
    expect(masuk.status).toBe(404);
    expect(masuk.headers.getSetCookie().some((c) => c.startsWith("__Host-omz_admin"))).toBe(false);
    const halaman = await fetch(`${BASE}/admin`);
    expect(halaman.status).toBe(200);
    const html = await halaman.text();
    expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/);
    expect(halaman.headers.get("content-security-policy")).toContain("nonce-");
  });
});
