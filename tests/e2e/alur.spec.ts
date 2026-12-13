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

test("kamera: peta diperbesar dan karakter selalu di dalam pandangan", async ({ page, isMobile }) => {
  await bukaMenu(page);
  await mulaiShift(page);
  await page.waitForTimeout(800);
  const cek = async () => {
    const s = await state(page);
    const k = s.kamera;
    expect(k.tinggi).toBeLessThanOrEqual(433);
    expect(k.lebar).toBeLessThan(960);
    const px = s.x * 48 + 24 - k.x;
    const py = 6 + s.y * 48 + 24 - k.y;
    expect(px, JSON.stringify(s.kamera)).toBeGreaterThan(0);
    expect(px).toBeLessThan(k.lebar);
    expect(py).toBeGreaterThan(0);
    expect(py).toBeLessThan(k.tinggi);
    expect(s.pemandu).toBeGreaterThanOrEqual(0);
    return s;
  };
  await cek();
  if (!isMobile) {
    await page.keyboard.down("KeyD");
    await page.waitForTimeout(900);
    await page.keyboard.up("KeyD");
    await page.waitForTimeout(900);
    await cek();
  }
});

test("peta gabungan: lewat pintu ke ruangan unit lain, kamera ikut, dan ada notifikasi", async ({ page, isMobile }) => {
  test.skip(isMobile, "Keyboard hanya diuji di desktop");
  await bukaMenu(page);
  await mulaiShift(page);
  const a = await state(page);
  expect(a.ruang).toBe("kasir");
  await page.keyboard.down("KeyD");
  await expect
    .poll(async () => (await state(page)).ruang, { timeout: 8000 })
    .toBe("rawat_inap");
  await page.keyboard.up("KeyD");
  await expect(page.getByText(/Kamu masuk area Rawat Inap/)).toBeVisible();
  const s = await state(page);
  const px = s.x * 48 + 24 - s.kamera.x;
  expect(s.x).toBeGreaterThan(19);
  expect(px).toBeGreaterThan(0);
  expect(px).toBeLessThan(s.kamera.lebar);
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
