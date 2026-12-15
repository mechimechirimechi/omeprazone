import { describe, expect, it } from "vitest";

import { PEMBICARA_EVENT, RANDOM_EVENTS } from "@/lib/game/events";
import { teksEventUntukPembicara, VARIAN_EVENT_KAHOCA } from "@/lib/game/kahoca";
import { getDictionary } from "@/lib/i18n";

const KATA_NEGATIF = /marah|sedih|kecewa|menggerutu|mengeluh|kesal|kurang puas|komplain/i;

describe("Kahoca selalu ceria", () => {
  it("punya varian penasaran & senang untuk setiap event yang dibawakan pasien", () => {
    const eventPasien = Object.entries(PEMBICARA_EVENT)
      .filter(([, who]) => who === "pasien")
      .map(([id]) => id);
    expect(eventPasien.length).toBeGreaterThan(0);
    for (const id of eventPasien) {
      expect(VARIAN_EVENT_KAHOCA[id], id).toBeDefined();
    }
  });

  it("mengganti teks tanpa mengubah id pilihan maupun efek stat", () => {
    for (const ev of RANDOM_EVENTS) {
      const varian = teksEventUntukPembicara(ev, "kahoca");
      expect(varian.id).toBe(ev.id);
      expect(varian.choices.map((c) => c.id)).toEqual(ev.choices.map((c) => c.id));
      expect(varian.choices.map((c) => c.delta)).toEqual(ev.choices.map((c) => c.delta));
      if (VARIAN_EVENT_KAHOCA[ev.id]) {
        expect(varian.description).toMatch(/penasaran/i);
        const teks = [varian.title, varian.description, ...varian.choices.map((c) => c.outcomeToast)];
        for (const t of teks) expect(t).not.toMatch(KATA_NEGATIF);
      }
    }
  });

  it("pembicara lain tetap memakai teks asli", () => {
    const ev = RANDOM_EVENTS.find((e) => e.id === "angry_patient");
    expect(ev).toBeDefined();
    if (!ev) return;
    expect(teksEventUntukPembicara(ev, "rime")).toBe(ev);
  });

  it("toast khusus Kahoca tidak menggambarkan Kahoca marah atau sedih", () => {
    const d = getDictionary();
    for (const t of [
      d.gameplay.toastPatientWalkoutKahoca,
      d.gameplay.toastOrderExpiredKahoca,
      d.lab.toastDiserahkanKahoca1,
    ]) {
      expect(t).not.toMatch(KATA_NEGATIF);
    }
  });
});
