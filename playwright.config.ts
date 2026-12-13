import { defineConfig } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
// Lokal: pakai Chrome terpasang (tanpa unduh browser). CI: Chromium bawaan Playwright.
const channel = process.env.CI ? undefined : (process.env.PW_CHANNEL ?? "chrome");

const mobile = (w: number, h: number) => ({
  viewport: { width: w, height: h },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
  channel,
});

export default defineConfig({
  testDir: "tests",
  testMatch: ["e2e/**/*.spec.ts", "layout/**/*.spec.ts", "perf/**/*.spec.ts", "security/**/*.spec.ts"],
  outputDir: "reports/playwright/artifacts",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  workers: 2,
  retries: 0,
  reporter: [
    ["list"],
    ["html", { outputFolder: "reports/playwright/html", open: "never" }],
    ["json", { outputFile: "reports/playwright/results.json" }],
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    video: process.env.PW_VIDEO === "0" ? "off" : { mode: "retain-on-failure", size: { width: 640, height: 360 } },
    screenshot: "only-on-failure",
    channel,
  },
  projects: [
    { name: "desktop-720", use: { viewport: { width: 1280, height: 720 }, channel } },
    { name: "desktop-1080", use: { viewport: { width: 1920, height: 1080 }, channel } },
    { name: "mobile-640", use: mobile(640, 360) },
    { name: "iphone-844", use: { ...mobile(844, 390), deviceScaleFactor: 3 } },
    { name: "pixel-851", use: { ...mobile(851, 393), deviceScaleFactor: 2.75 } },
    { name: "tablet-1024", use: { ...mobile(1024, 768), deviceScaleFactor: 2 } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { E2E_ALLOW: "1" },
  },
});
