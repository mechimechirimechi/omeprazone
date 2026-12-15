import { beforeEach, describe, expect, it } from "vitest";
import { ROLE_IDS } from "@/lib/game/balance";
import {
  CUTSCENE_PER_UNIT,
  KUNCI_STORAGE_PENGENALAN,
  PengarahCutscenePengenalan,
} from "@/lib/game/pengenalan-cutscene";
import { createInitialStats } from "@/lib/game/stats";
import { ambilTeks } from "@/lib/teks";
import { buatEngineHeadless } from "../support/headless";

function pasangBrowserPalsuCutscene() {
  const store = new Map<string, string>();
  const localStorageMock = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
  const g = globalThis as unknown as {
    window?: unknown;
    document?: unknown;
    getComputedStyle?: unknown;
  };
  // Engine membuat kanvas bayangan lewat document.createElement; kanvas palsu (getContext → null)
  // membuat render dilewati, sama seperti kanvas di tests/support/headless.ts.
  g.document = {
    hidden: false,
    createElement: () => ({ width: 0, height: 0, getContext: () => null }),
    documentElement: {},
  };
  // Inset HUD dibaca dari variabel CSS; di Node tidak ada CSS, jadi semua inset 0.
  g.getComputedStyle = () => ({ getPropertyValue: () => "" });
  g.window = {
    location: { search: "?e2e=1&cutscene=1&events=0" },
    localStorage: localStorageMock,
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    matchMedia: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }),
  };
  return store;
}

describe("Sistem Pengenalan Fitur 2 Tahap via Event Cutscene", () => {
  let storage: Map<string, string>;

  beforeEach(() => {
    storage = pasangBrowserPalsuCutscene();
  });

  it("seluruh dialog cutscene ringkas (maksimal 1–2 kalimat pendek) dan dilengkapi strip ikon visual", () => {
    const dict = ambilTeks("id");
    const entries = Object.entries(dict.pengenalan.cutscenes);
    expect(entries.length).toBeGreaterThanOrEqual(22);

    for (const [id, c] of entries) {
      expect(c.title.length, id).toBeGreaterThan(2);
      expect(c.steps.length, id).toBeGreaterThanOrEqual(2);
      // Maksimal 2 kalimat pendek (pisahkan pada tanda akhir kalimat . ! ?)
      const sentences = c.description
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      expect(sentences.length, `${id}: "${c.description}"`).toBeLessThanOrEqual(2);
    }

    // Seluruh 5 unit memiliki daftar tupoksi dan cakupan cutscene kontekstual
    for (const role of ROLE_IDS) {
      expect(dict.pengenalan.tupoksiUnit[role].length).toBeGreaterThanOrEqual(2);
      expect(CUTSCENE_PER_UNIT[role].length).toBeGreaterThanOrEqual(4);
    }
  });

  it("Tahap 1 Prolog (2 slide) membekukan jam shift, lalu Tahap 2 memicu cutscene kontekstual di Kasir tanpa soft-lock", async () => {
    const h = await buatEngineHeadless({
      role: "kasir",
      difficulty: "sedang",
      shiftLength: "pendek",
    });

    // Slide 1 Prolog langsung aktif sebelum waktu shift berjalan
    const m1 = h.modal();
    expect(m1.kind).toBe("random_event");
    if (m1.kind === "random_event") {
      expect(m1.isOnboardingCutscene).toBe(true);
      expect(m1.event.id).toBe("onboarding:prolog_1");
      expect(m1.visualSteps?.length).toBe(3);
    }
    // Jam dibaca langsung dari engine: HUD tidak dikirim ulang selama cutscene membekukan shift.
    const jam = () => (h.engine as unknown as { clockMinutes: number }).clockMinutes;
    const jamAwal = jam();
    h.advance(10);
    // Jam shift tidak berjalan selama cutscene pengenalan terbuka
    expect(jam()).toBe(jamAwal);

    // Konfirmasi slide 1 -> lanjut ke slide 2 Prolog
    h.aksi({ type: "choose_random_event", choiceId: "onboarding_confirm" });
    const m2 = h.modal();
    expect(m2.kind).toBe("random_event");
    if (m2.kind === "random_event") {
      expect(m2.event.id).toBe("onboarding:prolog_2");
    }

    // Selesaikan prolog -> masuk permainan bebas; begitu pasien tiba di loket, cutscene kontekstual Loket Rx muncul!
    h.aksi({ type: "choose_random_event", choiceId: "onboarding_confirm" });
    expect(h.modal().kind).toBe("none");

    // Pasien pertama datang dari luar gedung (lewat pintu Unit VAS), jadi butuh beberapa detik
    for (let i = 0; i < 40 && h.modal().kind === "none"; i += 1) {
      h.advance(0.5);
    }
    const mLoket = h.modal();
    expect(mLoket.kind).toBe("random_event");
    if (mLoket.kind === "random_event") {
      expect(mLoket.event.id).toBe("onboarding:kasir_loket_rx");
    }
    h.aksi({ type: "choose_random_event", choiceId: "onboarding_confirm" });
    expect(h.modal().kind).toBe("none");
  });

  it("memicu cutscene kontekstual spesifik di kelima unit (Kasir, Gudang, Rawat Inap, VAS, Packing) + fitur lintas level", () => {
    // Tandai prolog sudah dilihat agar langsung menguji Tahap 2
    storage.set(
      KUNCI_STORAGE_PENGENALAN,
      JSON.stringify({ lewatiSemua: false, sudahDilihat: ["prolog_1", "prolog_2"] }),
    );
    const p = new PengarahCutscenePengenalan({ isTutorial: false });
    const stats = createInitialStats();

    // 1. Gudang: Dock -> FEFO -> Cold Chain -> Distribusi
    expect(
      p.evaluasi({
        role: "gudang",
        ruangPemain: "gudang",
        stats,
        phoneStatus: "diam",
        pantryOpen: false,
        libraryOpen: false,
        servedCount: 0,
        konteksPeran: { stage: "receive_dock", hasOrder: true },
        adaModalLain: false,
      }),
    ).toBe(true);
    expect(p.idAktif()).toBe("gudang_dock");
    p.konfirmasiSekarang();

    expect(
      p.evaluasi({
        role: "gudang",
        ruangPemain: "gudang",
        stats,
        phoneStatus: "diam",
        pantryOpen: false,
        libraryOpen: false,
        servedCount: 0,
        konteksPeran: { stage: "pick_fefo", hasOrder: true, requiresColdChain: true },
        adaModalLain: false,
      }),
    ).toBe(true);
    expect(p.idAktif()).toBe("lintas_cold_chain");
    p.konfirmasiSekarang();

    // 2. Packing: APD -> Hitung -> Racik + HP -> Grosir
    expect(
      p.evaluasi({
        role: "packing",
        ruangPemain: "packing",
        stats,
        phoneStatus: "diam",
        pantryOpen: false,
        libraryOpen: false,
        servedCount: 0,
        konteksPeran: { stage: "pick_bulk", hasOrder: true, ppeReady: false },
        adaModalLain: false,
      }),
    ).toBe(true);
    expect(p.idAktif()).toBe("packing_apd");
    p.konfirmasiSekarang();

    expect(
      p.evaluasi({
        role: "packing",
        ruangPemain: "packing",
        stats,
        phoneStatus: "diam",
        pantryOpen: false,
        libraryOpen: false,
        servedCount: 0,
        konteksPeran: {
          stage: "racik",
          hasOrder: true,
          ppeReady: true,
          isCompounding: true,
          isWholesaleCompounding: true,
        },
        adaModalLain: false,
      }),
    ).toBe(true);
    expect(p.idAktif()).toBe("lintas_racik_hp");
    p.konfirmasiSekarang();

    // 3. Rawat Inap & VAS
    expect(
      p.evaluasi({
        role: "rawat_inap",
        ruangPemain: "rawat_inap",
        stats,
        phoneStatus: "diam",
        pantryOpen: false,
        libraryOpen: false,
        servedCount: 0,
        konteksPeran: { stage: "phone_consult", hasOrder: true },
        adaModalLain: false,
      }),
    ).toBe(true);
    expect(p.idAktif()).toBe("ri_telepon_dosis");
    p.konfirmasiSekarang();

    expect(
      p.evaluasi({
        role: "vas",
        ruangPemain: "vas",
        stats,
        phoneStatus: "diam",
        pantryOpen: false,
        libraryOpen: false,
        servedCount: 0,
        konteksPeran: { stage: "verify_handover", hasOrder: true },
        adaModalLain: false,
      }),
    ).toBe(true);
    expect(p.idAktif()).toBe("vas_verifikasi");

    // 4. Tombol Skip Cutscene mematikan panduan otomatis berikutnya & tersimpan
    p.lewatiSemua();
    expect(p.sedangTampil()).toBe(false);
    expect(p.apakahPanduanOtomatisHidup()).toBe(false);
    const saved = JSON.parse(storage.get(KUNCI_STORAGE_PENGENALAN) ?? "{}");
    expect(saved.lewatiSemua).toBe(true);
  });

  it("HP [Q] dikenalkan saat antrean menumpuk, di semua unit", () => {
    storage.set(
      KUNCI_STORAGE_PENGENALAN,
      JSON.stringify({ lewatiSemua: false, sudahDilihat: ["prolog_1", "prolog_2"] }),
    );
    for (const role of ROLE_IDS) {
      expect(CUTSCENE_PER_UNIT[role], role).toContain("lintas_hp_bantuan");
    }
    const p = new PengarahCutscenePengenalan({ isTutorial: false });
    const dasar = {
      role: "gudang" as const,
      ruangPemain: "gudang" as const,
      stats: createInitialStats(),
      phoneStatus: "diam" as const,
      pantryOpen: false,
      libraryOpen: false,
      servedCount: 0,
      konteksPeran: { stage: "default", hasOrder: true },
      adaModalLain: false,
    };
    expect(p.evaluasi({ ...dasar, antreanMenunggu: 2 })).toBe(false);
    expect(p.evaluasi({ ...dasar, antreanMenunggu: 3 })).toBe(true);
    expect(p.idAktif()).toBe("lintas_hp_bantuan");
  });
});
