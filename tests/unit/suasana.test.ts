import { describe, expect, it } from "vitest";
import { SUASANA_BALANCE } from "@/lib/game/balance";
import { EVENT_KAMPANYE, RANDOM_EVENTS } from "@/lib/game/events";
import { idDictionary } from "@/lib/i18n/id";
import {
  JENIS_SUASANA,
  majukanSuasana,
  mulaiSuasana,
  pengaliSumberCahaya,
  SUASANA_EVENT,
  suasanaUntukEvent,
  tandaiEventSelesai,
} from "@/lib/game/suasana";

describe("suasana ruangan karena event", () => {
  it("setiap event bersuasana benar-benar ada di daftar event", () => {
    const semua = new Set([...RANDOM_EVENTS, ...EVENT_KAMPANYE].map((e) => e.id));
    for (const id of Object.keys(SUASANA_EVENT)) expect(semua.has(id), id).toBe(true);
  });

  it("listrik padam membuat ruangan gelap (suasana padam)", () => {
    expect(suasanaUntukEvent("kampanye_listrik_padam")).toBe("padam");
    expect(suasanaUntukEvent("cold_chain_alarm")).toBe("alarm_dingin");
    expect(suasanaUntukEvent("micro_break_offer")).toBeNull();
  });

  it("semua jenis punya teks mulai, durasi, dan teks selesai", () => {
    for (const j of JENIS_SUASANA) {
      expect(idDictionary.suasana.mulai[j].length).toBeGreaterThan(10);
      expect(j in idDictionary.suasana.selesai).toBe(true);
      expect(SUASANA_BALANCE.durasiSetelahPilihMenit[j]).toBeGreaterThan(0);
    }
  });

  it("naik saat event terjadi, bertahan setelah dipilih, lalu memudar dan hilang", () => {
    let k = mulaiSuasana(null, "kampanye_listrik_padam", 600);
    expect(k?.kekuatan).toBe(0);
    k = majukanSuasana(k, 5, 601);
    expect(k?.kekuatan).toBe(1);
    // Event yang sama tidak memulai ulang
    expect(mulaiSuasana(k, "kampanye_listrik_padam", 602)).toBe(k);
    k = tandaiEventSelesai(k, "kampanye_listrik_padam", 610);
    const selesai = 610 + SUASANA_BALANCE.durasiSetelahPilihMenit.padam;
    expect(k?.selesaiMenit).toBe(selesai);
    k = majukanSuasana(k, 1, selesai - 1);
    expect(k?.kekuatan).toBe(1);
    k = majukanSuasana(k, 1, selesai + 1);
    expect(k).not.toBeNull();
    expect(k!.kekuatan).toBeLessThan(1);
    k = majukanSuasana(k, 60, selesai + 2);
    expect(k).toBeNull();
  });

  it("event lain tidak menyelesaikan suasana yang bukan miliknya", () => {
    const k = mulaiSuasana(null, "cold_chain_alarm", 600);
    expect(tandaiEventSelesai(k, "angry_patient", 610)?.selesaiMenit).toBeNull();
  });

  it("bila tak pernah diputuskan, suasana tetap berakhir setelah batas aman", () => {
    let k = mulaiSuasana(null, "angry_patient", 600);
    k = majukanSuasana(k, 5, 601);
    k = majukanSuasana(k, 60, 600 + SUASANA_BALANCE.batasTanpaPilihanMenit + 1);
    expect(k).toBeNull();
  });

  it("saat padam lampu dan layar mati, lemari pendingin tetap menyala dari genset", () => {
    let k = mulaiSuasana(null, "kampanye_listrik_padam", 600);
    k = majukanSuasana(k, 5, 601);
    expect(pengaliSumberCahaya(k, "lampu")).toBe(0);
    expect(pengaliSumberCahaya(k, "layar")).toBe(0);
    expect(pengaliSumberCahaya(k, "dingin")).toBeGreaterThan(1);
    expect(pengaliSumberCahaya(null, "lampu")).toBe(1);
  });
});
