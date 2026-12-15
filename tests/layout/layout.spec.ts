import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { bukaMenu, mulaiShift, siapkanPenyimpanan } from "../helpers";

interface Masalah { jenis: string; detail: string }

/**
 * Pemeriksaan tata letak untuk satu layar:
 * (1) tidak ada elemen interaktif/`data-ui` yang beririsan atau tertutup elemen lain (kecuali `data-ui-allow-overlap`)
 * (2) tidak ada teks terpotong/meluap
 * (3) semua di dalam viewport (dan safe area)
 * (4) target sentuh ≥ 44 px di mobile
 * (5) kontras teks ≥ 4.5:1 (axe-core)
 */
async function periksa(page: Page, layar: string, mobile: boolean): Promise<Masalah[]> {
  await page.waitForTimeout(450); // animasi masuk Framer Motion selesai
  // Runner CI bisa lambat: tunggu sampai tidak ada elemen yang masih memudar (opacity inline < 1)
  await page
    .waitForFunction(
      () =>
        [...document.querySelectorAll<HTMLElement>("[style*='opacity']")].every(
          (el) => el.closest("[aria-hidden=true]") || Number(el.style.opacity || "1") >= 0.999,
        ),
      undefined,
      { timeout: 3000 },
    )
    .catch(() => {});
  // Bekukan animasi (kedip/transisi) agar warna & posisi stabil saat diukur
  const gaya = await page.addStyleTag({ content: "*,*::before,*::after{animation-play-state:paused!important;animation-delay:-0.001s!important;transition:none!important}" });
  const masalah: Masalah[] = await page.evaluate((isMobile) => {
    const out: { jenis: string; detail: string }[] = [];
    const vw = window.innerWidth, vh = window.innerHeight;
    const nama = (el: Element) => {
      const h = el as HTMLElement;
      const label = h.getAttribute("data-ui") ?? h.getAttribute("aria-label") ?? (h.innerText || "").trim().slice(0, 40);
      return `${h.tagName.toLowerCase()}[${label.replace(/\s+/g, " ")}]`;
    };
    const terlihat = (el: Element) => {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      let n: Element | null = el;
      while (n) {
        const cs = getComputedStyle(n);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
        n = n.parentElement;
      }
      return true;
    };
    const bolehTumpang = (el: Element) => Boolean(el.closest("[data-ui-allow-overlap]"));
    // Lapisan modal teratas yang disengaja: elemen di bawahnya diabaikan
    const modals = [...document.querySelectorAll("[data-ui-modal], [role=dialog][aria-modal=true]")].filter((m) => {
      const r = m.getBoundingClientRect();
      return r.width > 2 && r.height > 2 && getComputedStyle(m).visibility !== "hidden";
    });
    const zOf = (el: Element) => { let z = 0; for (let n: Element | null = el; n; n = n.parentElement) { const v = parseInt(getComputedStyle(n).zIndex, 10); if (!Number.isNaN(v)) z = Math.max(z, v); } return z; };
    const modalTeratas = modals.sort((a, b) => zOf(b) - zOf(a))[0] ?? null;
    const diBawahModal = (el: Element) => Boolean(modalTeratas && !modalTeratas.contains(el));
    const target = [...document.querySelectorAll("button, a[href], input, select, textarea, [role=button], [data-ui]")]
      .filter(terlihat)
      .filter((el) => !el.closest("[aria-hidden=true]"))
      .filter((el) => !diBawahModal(el));

    // (3) di dalam viewport
    for (const el of target) {
      const r = el.getBoundingClientRect();
      if (bolehTumpang(el) && el.getAttribute("data-ui") === "zona-joystick") continue;
      if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) {
        // elemen di dalam kontainer gulir boleh berada di luar layar
        let gulir = false;
        for (let n = el.parentElement; n; n = n.parentElement) {
          const cs = getComputedStyle(n);
          if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && n.scrollHeight > n.clientHeight + 1) { gulir = true; break; }
        }
        if (!gulir) out.push({ jenis: "luar-viewport", detail: `${nama(el)} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)} vs ${vw}x${vh}` });
      }
    }

    // Titik tengah terpotong oleh kontainer gulir → konten gulir, bukan tumpang-tindih
    const terpotongGulir = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (let n = el.parentElement; n; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (/(auto|scroll|hidden)/.test(cs.overflowY + cs.overflowX)) {
          const k = n.getBoundingClientRect();
          if (cx < k.left || cx > k.right || cy < k.top || cy > k.bottom) return true;
        }
      }
      return false;
    };

    // (1a) elemen interaktif tidak tertutup elemen lain (hit-test di titik tengah)
    const interaktif = target.filter((el) => el.matches("button, a[href], input, select, textarea, [role=button]"));
    for (const el of interaktif) {
      if (bolehTumpang(el) || (el as HTMLButtonElement).disabled || terpotongGulir(el)) continue;
      const r = el.getBoundingClientRect();
      const cx = Math.min(vw - 1, Math.max(0, r.left + r.width / 2));
      const cy = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
      const atas = document.elementFromPoint(cx, cy);
      if (atas && atas !== el && !el.contains(atas) && !atas.contains(el)) {
        // tertutup lapisan modal yang disengaja (backdrop) → bukan masalah
        if (atas.closest("[role=dialog], [aria-modal=true], [data-ui-modal]") && !el.closest("[role=dialog], [aria-modal=true], [data-ui-modal]")) continue;
        out.push({ jenis: "tertutup", detail: `${nama(el)} tertutup oleh ${nama(atas)}` });
      }
    }

    // (1b) bounding box interaktif tidak saling beririsan (elemen bersarang diabaikan)
    for (let i = 0; i < interaktif.length; i += 1) {
      for (let j = i + 1; j < interaktif.length; j += 1) {
        const a = interaktif[i]!, b = interaktif[j]!;
        if (a.contains(b) || b.contains(a) || bolehTumpang(a) || bolehTumpang(b) || terpotongGulir(a) || terpotongGulir(b)) continue;
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        const ix = Math.min(ra.right, rb.right) - Math.max(ra.left, rb.left);
        const iy = Math.min(ra.bottom, rb.bottom) - Math.max(ra.top, rb.top);
        if (ix > 2 && iy > 2) out.push({ jenis: "beririsan", detail: `${nama(a)} ∩ ${nama(b)} (${Math.round(ix)}x${Math.round(iy)})` });
      }
    }

    // (2) teks terpotong / meluap
    const teks = [...document.querySelectorAll("body *")].filter((el) => {
      const h = el as HTMLElement;
      return terlihat(h) && !diBawahModal(h) && [...h.childNodes].some((c) => c.nodeType === 3 && (c.textContent ?? "").trim().length > 1);
    });
    for (const el of teks) {
      const h = el as HTMLElement;
      const cs = getComputedStyle(h);
      if (h.closest("[data-ui-allow-overflow]")) continue;
      const potongX = h.scrollWidth > h.clientWidth + 1 && cs.overflowX !== "visible";
      const potongY = h.scrollHeight > h.clientHeight + 1 && cs.overflowY === "hidden" && !/(auto|scroll)/.test(cs.overflowY);
      if ((potongX || potongY) && !/(auto|scroll)/.test(cs.overflowX + cs.overflowY)) {
        out.push({ jenis: "teks-terpotong", detail: `${nama(h)} scroll ${h.scrollWidth}x${h.scrollHeight} > ${h.clientWidth}x${h.clientHeight}` });
      }
      // (2b) ukuran font minimum: label ≥ 12 px
      const fs = parseFloat(cs.fontSize);
      if (fs < 12 && !h.closest("[aria-hidden=true]")) out.push({ jenis: "font-kecil", detail: `${nama(h)} ${fs}px` });
    }

    // (4) target sentuh ≥ 44 px di mobile
    if (isMobile) {
      for (const el of interaktif) {
        if ((el as HTMLButtonElement).disabled) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 43.5 || r.height < 43.5) out.push({ jenis: "target-kecil", detail: `${nama(el)} ${Math.round(r.width)}x${Math.round(r.height)}` });
      }
    }
    return out;
  }, mobile);

  // (5) kontras ≥ 4.5:1
  const axe = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
  for (const v of axe.violations) {
    for (const n of v.nodes.slice(0, 8)) masalah.push({ jenis: "kontras", detail: `${n.target.join(" ")}: ${n.any[0]?.message ?? v.id}` });
  }

  await gaya.evaluate((n) => (n as HTMLElement).remove());
  const proj = test.info().project.name;
  await page.screenshot({ path: `reports/screens/${proj}/${layar}.png` });
  test.info().annotations.push({ type: layar, description: `${masalah.length} masalah` });
  return masalah;
}

function laporkan(layar: string, m: Masalah[]) {
  expect(m, `${layar}:\n${m.map((x) => ` - ${x.jenis}: ${x.detail}`).join("\n")}`).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await siapkanPenyimpanan(page);
});

test("layar pembuka & menu", async ({ page, isMobile }) => {
  await page.goto("/?e2e=1&events=0");
  await expect(page.getByRole("link", { name: /SAYA SUDAH SIAP/i })).toBeVisible();
  laporkan("pembuka", await periksa(page, "01-loading", isMobile));
  await page.getByRole("link", { name: /SAYA SUDAH SIAP/i }).click();
  await expect(page.getByRole("button", { name: /MULAI MAIN/i })).toBeVisible({ timeout: 80_000 });
  laporkan("menu", await periksa(page, "02-menu", isMobile));
});

test("layar memuat game bila /main dibuka langsung", async ({ page, isMobile }) => {
  await page.goto("/main?e2e=1&events=0");
  await expect(page.getByRole("button", { name: /SAYA SUDAH SIAP/i })).toBeVisible({ timeout: 80_000 });
  laporkan("memuat-game", await periksa(page, "01b-memuat-game", isMobile));
});

test("pilih peran, papan peringkat, pengaturan, buku cara main", async ({ page, isMobile }) => {
  await bukaMenu(page);
  await page.getByRole("button", { name: /Papan Peringkat/i }).first().click();
  laporkan("papan-peringkat", await periksa(page, "03-papan-peringkat", isMobile));
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Pengaturan/i }).first().click();
  laporkan("pengaturan", await periksa(page, "04-pengaturan", isMobile));
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Cara Main/i }).first().click();
  laporkan("buku-cara-main", await periksa(page, "05-buku-cara-main", isMobile));
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /MULAI MAIN/i }).click();
  await page.locator('[data-ui="centang-buat-akun"]').check();
  laporkan("isi-nama", await periksa(page, "06-isi-nama", isMobile));
  await page.locator('[data-ui="centang-buat-akun"]').uncheck();
  await page.locator('[data-ui="input-nama-pemain"]').fill("Tester");
  await page.locator('[data-ui="tombol-lanjut-setup"]').click();
  laporkan("pilih-karakter", await periksa(page, "06a-pilih-karakter", isMobile));
  await page.locator('[data-karakter="sensei"]').click();
  await page.locator('[data-ui="tombol-lanjut-setup"]').click();
  laporkan("pilih-tempat", await periksa(page, "06b-pilih-tempat", isMobile));
  await page.locator('[data-ui="tombol-lanjut-setup"]').click();
  laporkan("pilih-kesulitan", await periksa(page, "06c-pilih-kesulitan", isMobile));
});

test("HUD, modal pertanyaan, event, telepon, rekap", async ({ page, isMobile }) => {
  await bukaMenu(page);
  await mulaiShift(page);
  laporkan("hud", await periksa(page, "07-hud", isMobile));

  // Modal resep/pertanyaan: buka loket (pasien datang dulu)
  await page.evaluate(() => (window as unknown as { __omz: { advance: (s: number) => void } }).__omz.advance(6));
  const terbuka = await page.evaluate(() => (window as unknown as { __omz: { stasiun: (id: string) => boolean; modal: () => { kind: string } } }).__omz.stasiun("counter1"));
  expect(terbuka).toBe(true);
  const kind = await page.evaluate(() => (window as unknown as { __omz: { modal: () => { kind: string } } }).__omz.modal().kind);
  if (kind !== "none") laporkan(`modal-${kind}`, await periksa(page, `08-modal-${kind}`, isMobile));
  await page.evaluate(() => (window as unknown as { __omz: { modalAction: (a: unknown) => void } }).__omz.modalAction({ type: "close_modal" }));

  await page.evaluate(() => (window as unknown as { __omz: { paksaEvent: (t?: boolean) => void } }).__omz.paksaEvent(false));
  await expect.poll(async () => page.evaluate(() => (window as unknown as { __omz: { modal: () => { kind: string } } }).__omz.modal().kind)).toBe("random_event");
  // Pilihan event baru muncul setelah kalimat selesai diketik (panjangnya beda tiap event),
  // jadi tunggu tombol pilihan pertama tampil sebelum mengukur, agar tidak terukur saat masih memudar.
  const labelPilihan = await page.evaluate(() => (window as unknown as { __omz: { modal: () => { event: { choices: { label: string }[] } } } }).__omz.modal().event.choices[0]!.label);
  await expect(page.getByRole("button", { name: labelPilihan })).toBeVisible({ timeout: 10_000 });
  laporkan("event", await periksa(page, "09-event", isMobile));
  const ev = await page.evaluate(() => (window as unknown as { __omz: { modal: () => { event: { choices: { id: string }[] } } } }).__omz.modal().event.choices[0]!.id);
  await page.evaluate((id) => (window as unknown as { __omz: { modalAction: (a: unknown) => void } }).__omz.modalAction({ type: "choose_random_event", choiceId: id }), ev);

  await page.evaluate(() => (window as unknown as { __omz: { paksaEvent: (t?: boolean) => void } }).__omz.paksaEvent(true));
  laporkan("telepon-berdering", await periksa(page, "10-telepon-berdering", isMobile));
  await page.evaluate(() => (window as unknown as { __omz: { angkatTelepon: () => void; advance: (s: number) => void } }).__omz.angkatTelepon());
  await page.evaluate(() => (window as unknown as { __omz: { advance: (s: number) => void } }).__omz.advance(2));
  laporkan("telepon", await periksa(page, "11-telepon", isMobile));

  // Rekap: selesaikan shift (game over dini dipaksa agar cepat)
  await page.evaluate(() => (window as unknown as { __omz: { stats: (d: unknown) => void } }).__omz.stats({ moral: -200 }));
  await expect(page.getByRole("heading").first()).toBeVisible();
  await page.waitForTimeout(600);
  laporkan("rekap", await periksa(page, "12-rekap", isMobile));
});

test("tutorial", async ({ page, isMobile }) => {
  await bukaMenu(page);
  await page.getByRole("button", { name: /^Tutorial/i }).first().click();
  await page.waitForFunction(() => Boolean((window as unknown as { __omz?: unknown }).__omz));
  laporkan("tutorial", await periksa(page, "13-tutorial", isMobile));
});

test("Lab Racik, buku resep saku & perpustakaan", async ({ page, isMobile }) => {
  type O = { __omz: { advance: (s: number) => void; stasiun: (id: string) => boolean; modal: () => { kind: string }; modalAction: (a: unknown) => void } };
  await bukaMenu(page, "e2e=1&events=0&racik=1");
  await mulaiShift(page);
  await expect
    .poll(async () => page.evaluate(() => {
      const o = (window as unknown as O).__omz;
      o.advance(2);
      o.stasiun("counter1");
      return o.modal().kind;
    }), { timeout: 30_000 })
    .toBe("prescription");
  laporkan("resep-racikan", await periksa(page, "14-resep-racikan", isMobile));
  await page.evaluate(() => (window as unknown as O).__omz.modalAction({ type: "accept_rx" }));
  laporkan("hud-lab", await periksa(page, "15-hud-tombol-buku-saku", isMobile));
  await page.evaluate(() => (window as unknown as O).__omz.stasiun("labRacik"));
  laporkan("lab-racik", await periksa(page, "16-lab-racik", isMobile));
  await page.locator('[data-ui="tombol-buku-saku-lab"]').click();
  laporkan("lab-racik-saku", await periksa(page, "17-lab-racik-saku", isMobile));
  await page.locator('[data-ui="tombol-tinggalkan-racik"]').click();
  await page.evaluate(() => (window as unknown as O).__omz.stasiun("perpustakaan"));
  laporkan("buku-resep-lengkap", await periksa(page, "18-buku-resep-lengkap", isMobile));
});

test("dialog Akun rapat: muat tanpa gulir", async ({ page, isMobile }) => {
  await bukaMenu(page);
  await page.locator('[data-ui="tombol-akun"]').first().click();
  await page.locator('[data-ui="tab-daftar"]').click();
  laporkan("akun-daftar", await periksa(page, "15-akun-daftar", isMobile));
  const tinggi = page.viewportSize()?.height ?? 0;
  // Layar ponsel paling pendek (360 px) boleh menggulir sedikit; layar lain harus muat utuh.
  test.skip(tinggi < 390, "Viewport 360 px terlalu pendek untuk formulir daftar penuh");
  const gulir = await page.locator('[data-ui="panel-akun"]').evaluate((el) => {
    for (let n = el.parentElement; n; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowY)) return { isi: n.scrollHeight, tampak: n.clientHeight };
    }
    return { isi: 0, tampak: 0 };
  });
  expect(gulir.isi, `isi ${gulir.isi}px > tampak ${gulir.tampak}px`).toBeLessThanOrEqual(gulir.tampak + 1);
});
