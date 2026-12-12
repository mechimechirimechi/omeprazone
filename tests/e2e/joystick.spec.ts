import { expect, test } from "@playwright/test";
import { bukaMenu, mulaiShift, siapkanPenyimpanan, state } from "../helpers";

test.beforeEach(async ({ page, isMobile }) => {
  test.skip(!isMobile, "Joystick diuji di proyek mobile/tablet (hasTouch)");
  await siapkanPenyimpanan(page);
});

type TP = { x: number; y: number; id: number };
type Sentuh = (type: "touchStart" | "touchMove" | "touchEnd", points: TP[]) => Promise<void>;
async function buatSentuh(page: import("@playwright/test").Page): Promise<Sentuh> {
  const cdp = await page.context().newCDPSession(page);
  return async (type, points) => {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: points.map((p) => ({ x: p.x, y: p.y, id: p.id, radiusX: 4, radiusY: 4, force: 1 })),
    });
  };
}

test("joystick floating menggerakkan karakter sesuai vektor", async ({ page }) => {
  await bukaMenu(page);
  await mulaiShift(page);
  const sentuh = await buatSentuh(page);
  const zona = page.locator('[data-ui="zona-joystick"]');
  await expect(zona).toBeVisible();
  const box = (await zona.boundingBox())!;
  const ox = box.x + box.width * 0.45;
  const oy = box.y + box.height * 0.5;
  const a = await state(page);
  await sentuh("touchStart", [{ x: ox, y: oy, id: 1 }]);
  await expect(page.locator(".px-joystick-alas")).toBeVisible();
  // Geser ke kanan penuh → karakter bergerak ke kanan (x naik)
  for (let i = 1; i <= 6; i += 1) {
    await sentuh("touchMove", [{ x: ox + i * 15, y: oy, id: 1 }]);
  }
  await page.waitForTimeout(600);
  const b = await state(page);
  await sentuh("touchEnd", []);
  expect(b.x - a.x).toBeGreaterThan(0.4);
  expect(Math.abs(b.y - a.y)).toBeLessThan(Math.abs(b.x - a.x));
  await page.waitForTimeout(200);
  const c = await state(page);
  await page.waitForTimeout(300);
  const d = await state(page);
  expect(Math.hypot(d.x - c.x, d.y - c.y)).toBeLessThan(0.05);
});

test("dead zone: geseran kecil tidak menggerakkan karakter", async ({ page }) => {
  await bukaMenu(page);
  await mulaiShift(page);
  const sentuh = await buatSentuh(page);
  const box = (await page.locator('[data-ui="zona-joystick"]').boundingBox())!;
  const ox = box.x + box.width * 0.45, oy = box.y + box.height * 0.5;
  const a = await state(page);
  await sentuh("touchStart", [{ x: ox, y: oy, id: 1 }]);
  await sentuh("touchMove", [{ x: ox + 5, y: oy + 3, id: 1 }]);
  await page.waitForTimeout(500);
  const b = await state(page);
  await sentuh("touchEnd", []);
  expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(0.05);
});

test("multitouch: joystick + tombol Jeda bersamaan", async ({ page }) => {
  await bukaMenu(page);
  await mulaiShift(page);
  const sentuh = await buatSentuh(page);
  const zona = (await page.locator('[data-ui="zona-joystick"]').boundingBox())!;
  const jeda = (await page.locator('[data-ui="tombol-jeda-sentuh"]').boundingBox())!;
  const ox = zona.x + zona.width * 0.45, oy = zona.y + zona.height * 0.5;
  await sentuh("touchStart", [{ x: ox, y: oy, id: 1 }]);
  await sentuh("touchMove", [{ x: ox + 60, y: oy, id: 1 }]);
  await page.waitForTimeout(250);
  expect((await state(page)).moving).toBe(true);
  await sentuh("touchStart", [{ x: ox + 60, y: oy, id: 1 }, { x: jeda.x + jeda.width / 2, y: jeda.y + jeda.height / 2, id: 2 }]);
  await expect.poll(async () => (await state(page)).paused).toBe(true);
  await sentuh("touchEnd", []);
});

test("multitouch: tombol aksi bekerja sambil joystick ditahan", async ({ page }) => {
  await bukaMenu(page);
  await mulaiShift(page);
  const sentuh = await buatSentuh(page);
  const aksi = page.locator('[data-ui="tombol-aksi"]');
  await expect(aksi).toBeVisible();
  const ab = (await aksi.boundingBox())!;
  expect(ab.width).toBeGreaterThanOrEqual(44);
  const zona = (await page.locator('[data-ui="zona-joystick"]').boundingBox())!;
  const ox = zona.x + zona.width * 0.45, oy = zona.y + zona.height * 0.5;
  // Pasang penangkap aksi: hitung pemicu lewat spy di window.__omz.action
  await page.evaluate(() => {
    const o = (window as unknown as { __omz: { action: () => void; __n?: number } }).__omz;
    const asli = o.action; o.__n = 0;
    document.querySelector('[data-ui="tombol-aksi"]')!.addEventListener("pointerdown", () => { o.__n = (o.__n ?? 0) + 1; asli(); });
  });
  await sentuh("touchStart", [{ x: ox, y: oy, id: 1 }]);
  await sentuh("touchMove", [{ x: ox, y: oy - 50, id: 1 }]);
  const sebelum = await state(page);
  expect(sebelum.analog, `joystick belum aktif sebelum aksi: ${JSON.stringify(sebelum)}`).toBe(true);
  await sentuh("touchStart", [{ x: ox, y: oy - 50, id: 1 }, { x: ab.x + ab.width / 2, y: ab.y + ab.height / 2, id: 2 }]);
  // CDP: "touchEnd" melepas semua jari; untuk melepas jari ke-2 saja kirim "touchMove" berisi jari yang masih menempel.
  await sentuh("touchMove", [{ x: ox, y: oy - 50, id: 1 }]);
  const n = await page.evaluate(() => (window as unknown as { __omz: { __n?: number } }).__omz.__n);
  expect(n).toBe(1);
  // Joystick tetap aktif setelah tombol aksi, kecuali aksi membuka modal (kontrol disembunyikan & joystick dilepas).
  // Karakter bisa saja tertahan dinding (moving=false), jadi yang diperiksa adalah vektor joystick-nya.
  // Bila aksi membuka sesuatu (modal, telepon), kontrol sentuh disembunyikan dan joystick memang dilepas.
  const kontrolTampil = await page
    .locator('[data-ui="kontrol-sentuh"]')
    .evaluate((el) => getComputedStyle(el).visibility !== "hidden");
  const s = await state(page);
  expect(
    s.analog || s.moving || s.modal !== "none" || !kontrolTampil,
    `joystick terlepas setelah aksi: ${JSON.stringify({ ...s, kontrolTampil })}`,
  ).toBe(true);
  await sentuh("touchEnd", []);
});
