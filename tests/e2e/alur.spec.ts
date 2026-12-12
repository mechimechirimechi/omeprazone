import { expect, test } from "@playwright/test";
import { bukaMenu, mulaiShift, siapkanPenyimpanan, state } from "../helpers";

test.beforeEach(async ({ page }) => {
  await siapkanPenyimpanan(page);
});

test("loading → menu → shift berjalan tanpa error console", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource|favicon/.test(m.text())) errors.push(m.text());
  });
  await bukaMenu(page);
  await expect(page).toHaveTitle("OmepraZone");
  await mulaiShift(page);
  const s0 = await state(page);
  await page.waitForTimeout(1500);
  const s1 = await state(page);
  expect(s1.clock).toBeGreaterThan(s0.clock);
  expect(errors).toEqual([]);
});

test("PC: WASD menggerakkan karakter", async ({ page, isMobile }) => {
  test.skip(isMobile, "Keyboard hanya diuji di desktop");
  await bukaMenu(page);
  await mulaiShift(page);
  const a = await state(page);
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(500);
  await page.keyboard.up("KeyD");
  await page.keyboard.down("KeyS");
  await page.waitForTimeout(400);
  await page.keyboard.up("KeyS");
  const b = await state(page);
  expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(0.5);
});

test("jeda otomatis saat tab tersembunyi", async ({ page }) => {
  await bukaMenu(page);
  await mulaiShift(page);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    Object.defineProperty(document, "hidden", { value: true, configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(async () => (await state(page)).paused).toBe(true);
});

test("rotasi/resize tidak merusak state", async ({ page }) => {
  await bukaMenu(page);
  await mulaiShift(page);
  const a = await state(page);
  const vp = page.viewportSize()!;
  // Mulai Shift meminta layar penuh; jendela layar penuh tidak bisa diubah ukurannya oleh Playwright
  await page.evaluate(() => (document.fullscreenElement ? document.exitFullscreen() : undefined));
  await page.setViewportSize({ width: vp.height + 200, height: vp.width > 500 ? 420 : vp.width });
  await page.setViewportSize(vp);
  const b = await state(page);
  expect(b.ended).toBe(false);
  expect(b.served).toBe(a.served);
  expect(Number.isNaN(b.x)).toBe(false);
});
