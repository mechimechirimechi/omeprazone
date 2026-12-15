import { afterEach, describe, expect, it, vi } from "vitest";
import { galatKodeHilang } from "@/components/PenjagaGalat";
import { fetchBatas } from "@/lib/jaringan/fetch-batas";

describe("fetchBatas", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("membatalkan permintaan yang menggantung, jadi tombol tidak tertahan selamanya", async () => {
    vi.stubGlobal(
      "fetch",
      (_url: string, init: RequestInit) =>
        new Promise((_ok, gagal) => init.signal?.addEventListener("abort", () => gagal(new Error("aborted")))),
    );
    await expect(fetchBatas("/api/auth/me", {}, 20)).rejects.toThrow("aborted");
  });

  it("meneruskan jawaban yang datang tepat waktu", async () => {
    vi.stubGlobal("fetch", async () => new Response("{}", { status: 200 }));
    const r = await fetchBatas("/api/auth/me", {}, 1000);
    expect(r.status).toBe(200);
  });
});

describe("galatKodeHilang", () => {
  it("mengenali kode halaman yang hilang setelah rilis baru", () => {
    expect(galatKodeHilang({ name: "ChunkLoadError", message: "Loading chunk 12 failed." })).toBe(true);
    expect(galatKodeHilang(new TypeError("Failed to fetch dynamically imported module: /_next/x.js"))).toBe(true);
    expect(galatKodeHilang(new Error("Maximum update depth exceeded"))).toBe(false);
  });
});
