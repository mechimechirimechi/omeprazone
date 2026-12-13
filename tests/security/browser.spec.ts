/**
 * Tes keamanan di browser (Playwright): CSP tidak merusak game, tidak ada pelanggaran CSP,
 * login lewat UI menghasilkan cookie HttpOnly yang tidak terbaca JavaScript, XSS di input ditampilkan sebagai teks.
 */
import { expect, test } from "@playwright/test";
import { bukaMenu, mulaiShift, siapkanPenyimpanan } from "../helpers";

test("CSP aktif, game bisa dimulai tanpa pelanggaran CSP", async ({ page }) => {
  const pelanggaran: string[] = [];
  page.on("console", (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) pelanggaran.push(m.text());
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => {
      (window as unknown as { __csp?: string[] }).__csp ??= [];
      (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  await siapkanPenyimpanan(page);
  const res = await page.request.get("/?e2e=1");
  expect(res.headers()["content-security-policy"]).toContain("nonce-");
  await bukaMenu(page);
  await mulaiShift(page);
  await page.waitForTimeout(1500);
  const dariHalaman = await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? []);
  expect([...pelanggaran, ...dariHalaman]).toEqual([]);
});

test("daftar lewat UI: cookie HttpOnly tidak terbaca document.cookie; XSS di username ditolak & tampil sebagai teks", async ({ page, context }) => {
  await siapkanPenyimpanan(page);
  await bukaMenu(page, "e2e=1");
  await page.locator('[data-ui="tombol-akun"]').click();
  await page.locator('[data-ui="tab-daftar"]').click();
  await page.locator('[data-ui="input-username"]').fill("<img src=x onerror=alert(1)>");
  await page.locator('[data-ui="input-password"]').fill("frasa panjang sekali 42");
  await page.locator('[data-ui="input-password-ulang"]').fill("frasa panjang sekali 42");
  await page.locator('[data-ui="tombol-kirim-akun"]').click();
  await expect(page.locator('[data-ui="galat-akun"]')).toBeVisible();
  expect(await page.locator("img[src=x]").count()).toBe(0);

  const nama = `ui_${Date.now() % 1_000_000}`;
  await page.locator('[data-ui="input-username"]').fill(nama);
  await page.locator('[data-ui="tombol-kirim-akun"]').click();
  await expect(page.locator('[data-ui="username-aktif"]')).toContainText(nama);
  const cookies = await context.cookies();
  const sesi = cookies.filter((c) => c.name.startsWith("__Host-omz_"));
  expect(sesi).toHaveLength(2);
  for (const c of sesi) {
    expect(c.httpOnly).toBe(true);
    expect(c.secure).toBe(true);
    expect(c.sameSite).toBe("Lax");
  }
  expect(await page.evaluate(() => document.cookie)).not.toContain("omz_");
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toMatch(/omz_akses|omz_segar|frasa panjang/);
});
