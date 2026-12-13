/** Pemeriksaan statis kode: tanpa HTML mentah, tanpa kunci server di kode klien, .env diabaikan git. */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { susunCsp } from "@/lib/keamanan/csp";

const berkas = execSync("git ls-files app components lib proxy.ts", { encoding: "utf8" }).split("\n").filter((f) => /\.(ts|tsx)$/.test(f));

describe("statis", () => {
  it("tidak ada dangerouslySetInnerHTML / eval / new Function di kode aplikasi", () => {
    for (const f of berkas) {
      const t = readFileSync(f, "utf8");
      expect(t, f).not.toMatch(/dangerouslySetInnerHTML|\beval\(|new Function\(/);
    }
  });

  it("kode klien ('use client') tidak menyentuh kunci server atau modul server", () => {
    for (const f of berkas) {
      const t = readFileSync(f, "utf8");
      if (!/^["']use client["']/m.test(t)) continue;
      expect(t, f).not.toMatch(/SUPABASE_SERVICE_ROLE_KEY|lib\/supabase\/server|penyedia-(supabase|memori)|node:crypto/);
    }
  });

  it("berkas .env* (kecuali .env.example) diabaikan git", () => {
    const abaikan = execSync("git check-ignore .env .env.local .env.production || true", { encoding: "utf8" });
    expect(abaikan.split("\n").filter(Boolean)).toEqual([".env", ".env.local", ".env.production"]);
    const env = readFileSync(".env.example", "utf8");
    expect(env).not.toMatch(/eyJ|sb_secret_[A-Za-z0-9]{8}/);
  });

  it("CSP produksi tanpa unsafe-eval; dev hanya menambah unsafe-eval & websocket HMR", () => {
    const prod = susunCsp("abc");
    expect(prod).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(prod).not.toContain("unsafe-eval");
    expect(prod).toContain("frame-ancestors 'none'");
    expect(susunCsp("abc", true)).toContain("'unsafe-eval'");
  });
});
