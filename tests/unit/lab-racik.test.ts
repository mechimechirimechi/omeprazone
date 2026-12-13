import { readFileSync } from "node:fs";
import path from "node:path";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { DIFFICULTY_IDS, LAB_BALANCE } from "@/lib/game/balance";
import {
  batasTakar,
  buatRingkasan,
  buatStateRacik,
  kaliAman,
  nilaiRacik,
  reduksiRacik,
  type StateRacik,
  targetBahan,
} from "@/lib/game/racik";
import {
  ambilResep,
  apakahResepValid,
  BAHAN_RACIK,
  pilihResepAcak,
  RESEP,
  RESEP_IDS,
  resepUntukKesulitan,
  WADAH_BENTUK,
} from "@/lib/game/recipes";
import {
  catatPeristiwaResep,
  gabungProgres,
  normalisasiProgres,
  PENCAPAIAN_RESEP_IDS,
  progresKosong,
  resepTerbuka,
  type KonteksShiftResep,
} from "@/lib/game/resep-progress";

/** Acak deterministik agar tes tidak bergantung keberuntungan. */
function acakTetap(benih = 42): () => number {
  let s = benih >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Jalankan racikan sempurna: urutan benar, takaran tepat target, kemasan benar. */
function racikSempurna(resepId: string, kali = 1): StateRacik {
  const resep = ambilResep(resepId)!;
  let st = buatStateRacik(resepId, acakTetap(), kali);
  for (const b of resep.bahan) st = reduksiRacik(st, { type: "ambil", bahan: b.id });
  for (const b of resep.bahan) {
    st = reduksiRacik(st, { type: "takar_set", nilai: targetBahan(b, kali) });
    st = reduksiRacik(st, { type: "takar_konfirmasi" });
  }
  while (st.tahap === "campur") st = reduksiRacik(st, { type: "aduk", tambah: 0.25 });
  st = reduksiRacik(st, { type: "kemas_wadah", wadah: WADAH_BENTUK[resep.bentuk] });
  st = reduksiRacik(st, { type: "kemas_etiket", resepId });
  return st;
}

const kontekNetral: KonteksShiftResep = {
  difficulty: "sedang",
  servedShift: 0,
  mistakesShift: 0,
  walkoutsShift: 0,
};

describe("recipes.ts (data resep)", () => {
  it("minimal 8 resep, id unik, nama sediaan bahasa Inggris, bahan valid", () => {
    expect(RESEP.length).toBeGreaterThanOrEqual(8);
    expect(new Set(RESEP_IDS).size).toBe(RESEP.length);
    for (const r of RESEP) {
      expect(r.nama).toMatch(/^[A-Za-z][A-Za-z ()-]+$/);
      expect(r.bahan.length).toBeGreaterThanOrEqual(2);
      expect(new Set(r.bahan.map((b) => b.id)).size).toBe(r.bahan.length);
      for (const b of r.bahan) {
        expect(b.id in BAHAN_RACIK).toBe(true);
        expect(b.target).toBeGreaterThan(0);
        expect(b.toleransi).toBeGreaterThan(0);
        expect(b.toleransi).toBeLessThan(b.target);
        // target harus tercapai dengan langkah takar permainan
        expect((b.target / LAB_BALANCE.takar.langkah) % 1).toBe(0);
        expect(b.target).toBeLessThanOrEqual(batasTakar(b.target));
      }
      for (const j of r.jebakan) {
        expect(j in BAHAN_RACIK).toBe(true);
        expect(r.bahan.some((b) => b.id === j)).toBe(false);
      }
      expect(r.langkah).toEqual(["ambil", "takar", "campur", "kemas"]);
      expect([1, 2, 3]).toContain(r.kesulitan);
      expect(PENCAPAIAN_RESEP_IDS).toContain(r.achievementId);
    }
  });

  it("menyertakan komentar wajib edukasi di berkas data", () => {
    const isi = readFileSync(path.resolve(__dirname, "../../lib/game/recipes.ts"), "utf8");
    expect(isi).toContain("Ini untuk tujuan edukasi, bukan nasihat medis.");
  });

  it("validasi id resep menolak masukan asing", () => {
    expect(apakahResepValid("simple_syrup")).toBe(true);
    for (const x of ["", "DROP TABLE", "__proto__", 1, null, undefined, {}]) {
      expect(apakahResepValid(x)).toBe(false);
    }
  });

  it("pemilihan resep acak menghormati batas kesulitan", () => {
    for (const d of DIFFICULTY_IDS) {
      const boleh = resepUntukKesulitan(d);
      expect(boleh.length).toBeGreaterThan(0);
      for (const r of boleh) expect(r.kesulitan).toBeLessThanOrEqual(LAB_BALANCE.kesulitanResepMaks[d]);
      const acak = acakTetap(7);
      for (let i = 0; i < 50; i += 1) {
        expect(boleh.map((r) => r.id)).toContain(pilihResepAcak(d, acak).id);
      }
    }
  });
});

describe("racik.ts (mini-game)", () => {
  it("rak berisi semua bahan resep plus jebakan bernama mirip", () => {
    for (const r of RESEP) {
      const st = buatStateRacik(r.id, acakTetap());
      expect([...st.rak].sort()).toEqual([...r.bahan.map((b) => b.id), ...r.jebakan].sort());
      expect(st.opsiEtiket).toContain(r.id);
    }
  });

  it("racikan sempurna untuk semua resep → 3 bintang", () => {
    for (const r of RESEP) {
      const st = racikSempurna(r.id);
      expect(st.tahap).toBe("selesai");
      for (const d of DIFFICULTY_IDS) {
        const n = nilaiRacik(buatRingkasan(st, 10), d);
        expect(n.bintang).toBe(3);
        expect(n.akurasi).toBe(1);
      }
    }
  });

  it("jebakan diambil: ditolak, dicatat salah, tidak masuk daftar", () => {
    const r = RESEP.find((x) => x.jebakan.length > 0)!;
    let st = buatStateRacik(r.id, acakTetap());
    st = reduksiRacik(st, { type: "ambil", bahan: r.jebakan[0]! });
    expect(st.salahAmbil).toBe(1);
    expect(st.diambil).toHaveLength(0);
    expect(st.pesan?.jenis).toBe("salah_ambil");
    // ambil dua kali tidak menghitung ganda
    st = reduksiRacik(st, { type: "ambil", bahan: r.jebakan[0]! });
    expect(st.salahAmbil).toBe(1);
  });

  it("urutan ambil salah menurunkan skor tetapi tetap bisa selesai", () => {
    const r = RESEP.find((x) => x.bahan.length >= 2)!;
    let st = buatStateRacik(r.id, acakTetap());
    for (const b of [...r.bahan].reverse()) st = reduksiRacik(st, { type: "ambil", bahan: b.id });
    expect(st.urutanTepat).toBe(false);
    expect(st.tahap).toBe("takar");
  });

  it("takaran dijepit ke 0..batas dan dibulatkan ke langkah", () => {
    const r = RESEP[0]!;
    let st = buatStateRacik(r.id, acakTetap());
    for (const b of r.bahan) st = reduksiRacik(st, { type: "ambil", bahan: b.id });
    const b0 = r.bahan[0]!;
    st = reduksiRacik(st, { type: "takar_set", nilai: 9999 });
    expect(st.takaran[b0.id]).toBe(batasTakar(b0.target));
    st = reduksiRacik(st, { type: "takar_set", nilai: -5 });
    expect(st.takaran[b0.id]).toBe(0);
    st = reduksiRacik(st, { type: "takar_konfirmasi" });
    expect(st.pesan?.jenis).toBe("takaran_kosong");
    expect(st.indeksTakar).toBe(0);
    st = reduksiRacik(st, { type: "takar_set", nilai: 1.26 });
    expect(st.takaran[b0.id]).toBe(1.5);
    st = reduksiRacik(st, { type: "takar_set", nilai: Number.NaN });
    expect(Number.isFinite(st.takaran[b0.id])).toBe(true);
  });

  it("aksi di luar tahapnya diabaikan", () => {
    const r = RESEP[0]!;
    const st = buatStateRacik(r.id, acakTetap());
    expect(reduksiRacik(st, { type: "aduk", tambah: 1 })).toBe(st);
    expect(reduksiRacik(st, { type: "kemas_wadah", wadah: "botol" })).toBe(st);
    expect(reduksiRacik(st, { type: "takar_konfirmasi" })).toBe(st);
  });

  it("salah wadah/etiket dicatat dan tidak menyelesaikan", () => {
    const r = RESEP[0]!;
    let st = racikSempurna(r.id);
    // ulangi sampai tahap kemas lalu pilih salah
    st = buatStateRacik(r.id, acakTetap());
    for (const b of r.bahan) st = reduksiRacik(st, { type: "ambil", bahan: b.id });
    for (const b of r.bahan) {
      st = reduksiRacik(st, { type: "takar_set", nilai: b.target });
      st = reduksiRacik(st, { type: "takar_konfirmasi" });
    }
    st = reduksiRacik(st, { type: "aduk", tambah: 5 });
    expect(st.tahap).toBe("kemas");
    const salahWadah = (["botol", "pot", "sachet"] as const).find((w) => w !== WADAH_BENTUK[r.bentuk])!;
    st = reduksiRacik(st, { type: "kemas_wadah", wadah: salahWadah });
    expect(st.salahKemas).toBe(1);
    expect(st.wadah).toBeNull();
    st = reduksiRacik(st, { type: "kemas_wadah", wadah: WADAH_BENTUK[r.bentuk] });
    const salahEtiket = st.opsiEtiket.find((id) => id !== r.id)!;
    st = reduksiRacik(st, { type: "kemas_etiket", resepId: salahEtiket });
    expect(st.salahKemas).toBe(2);
    st = reduksiRacik(st, { type: "kemas_etiket", resepId: r.id });
    expect(st.tahap).toBe("selesai");
    const n = nilaiRacik(buatRingkasan(st, 10), "sedang");
    expect(n.bintang).toBeLessThan(3);
  });

  it("waktu lama menurunkan skor, tanpa membuatnya negatif", () => {
    const st = racikSempurna(RESEP[0]!.id);
    const cepat = nilaiRacik(buatRingkasan(st, 5), "sedang");
    const lambat = nilaiRacik(buatRingkasan(st, 500), "sedang");
    expect(lambat.skor).toBeLessThan(cepat.skor);
    expect(lambat.skor).toBeGreaterThanOrEqual(0);
  });

  it("properti: nilai selalu dalam batas dan bukan NaN untuk masukan liar", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...RESEP_IDS, "tidak_ada"),
        fc.dictionary(fc.string({ maxLength: 20 }), fc.oneof(fc.double(), fc.constant(Number.NaN), fc.constant(Infinity))),
        fc.oneof(fc.integer({ min: -100, max: 1000 }), fc.double()),
        fc.oneof(fc.integer({ min: -100, max: 1000 }), fc.double()),
        fc.anything(),
        fc.oneof(fc.double(), fc.constant(Number.NaN)),
        fc.constantFrom(...DIFFICULTY_IDS),
        (resepId, takaran, salahAmbil, salahKemas, urutan, detik, d) => {
          const n = nilaiRacik(
            {
              resepId,
              takaran,
              salahAmbil,
              salahKemas,
              urutanTepat: urutan as boolean,
              detik,
            },
            d,
          );
          expect(Number.isFinite(n.skor)).toBe(true);
          expect(n.skor).toBeGreaterThanOrEqual(0);
          expect(n.skor).toBeLessThanOrEqual(1);
          expect(n.akurasi).toBeGreaterThanOrEqual(0);
          expect(n.akurasi).toBeLessThanOrEqual(1);
          expect([1, 2, 3]).toContain(n.bintang);
          if (n.bintang === 3) expect(n.semuaDalamToleransi).toBe(true);
        },
      ),
      { numRuns: 300 },
    );
  });

  it("properti: urutan aksi acak tidak pernah merusak state", () => {
    const aksi = fc.oneof(
      fc.record({ type: fc.constant("ambil" as const), bahan: fc.constantFrom(...(Object.keys(BAHAN_RACIK) as (keyof typeof BAHAN_RACIK)[])) }),
      fc.record({ type: fc.constant("takar_ubah" as const), delta: fc.double({ min: -10, max: 10, noNaN: true }) }),
      fc.record({ type: fc.constant("takar_set" as const), nilai: fc.double() }),
      fc.record({ type: fc.constant("takar_konfirmasi" as const) }),
      fc.record({ type: fc.constant("aduk" as const), tambah: fc.double() }),
      fc.record({ type: fc.constant("kemas_wadah" as const), wadah: fc.constantFrom("botol" as const, "pot" as const, "sachet" as const) }),
      fc.record({ type: fc.constant("kemas_etiket" as const), resepId: fc.constantFrom(...RESEP_IDS) }),
    );
    fc.assert(
      fc.property(fc.constantFrom(...RESEP_IDS), fc.array(aksi, { maxLength: 80 }), (resepId, daftar) => {
        let st = buatStateRacik(resepId, acakTetap());
        for (const a of daftar) st = reduksiRacik(st, a);
        expect(st.homogen).toBeGreaterThanOrEqual(0);
        expect(st.homogen).toBeLessThanOrEqual(1);
        for (const v of Object.values(st.takaran)) {
          expect(Number.isFinite(v)).toBe(true);
          expect(v).toBeGreaterThanOrEqual(0);
        }
        expect(st.diambil.length).toBeLessThanOrEqual(ambilResep(resepId)!.bahan.length);
      }),
      { numRuns: 200 },
    );
  });
});

describe("racikan grosir (Ruang Packing)", () => {
  it("kelipatan disaring: hanya bilangan bulat 1..batas", () => {
    expect(kaliAman(2)).toBe(2);
    expect(kaliAman(LAB_BALANCE.grosir.kaliBatas + 5)).toBe(LAB_BALANCE.grosir.kaliBatas);
    for (const liar of [0, -3, 1.5, Number.NaN, Number.POSITIVE_INFINITY, "3", null, undefined]) {
      expect(kaliAman(liar)).toBe(1);
    }
  });

  it("batch ×2 dan ×3 yang tepat tetap 3 bintang pada semua resep", () => {
    for (const r of RESEP) {
      for (const kali of [2, 3]) {
        const st = racikSempurna(r.id, kali);
        expect(st.tahap).toBe("selesai");
        expect(st.kali).toBe(kali);
        const n = nilaiRacik(buatRingkasan(st, 10), "sulit");
        expect(n.bintang).toBe(3);
      }
    }
  });

  it("takaran resep biasa dinilai salah bila pesanannya grosir", () => {
    const st = racikSempurna("simple_syrup", 1);
    const ringkasan = { ...buatRingkasan(st, 10), kali: 2 };
    const n = nilaiRacik(ringkasan, "sedang");
    expect(n.semuaDalamToleransi).toBe(false);
    expect(n.bintang).toBeLessThan(3);
  });

  it("penggeser grosir bisa mencapai target berlipat", () => {
    const r = ambilResep("simple_syrup")!;
    let st = buatStateRacik(r.id, acakTetap(), 3);
    for (const b of r.bahan) st = reduksiRacik(st, { type: "ambil", bahan: b.id });
    st = reduksiRacik(st, { type: "takar_set", nilai: 999 });
    expect(st.takaran[r.bahan[0]!.id]).toBe(batasTakar(targetBahan(r.bahan[0]!, 3)));
    expect(st.takaran[r.bahan[0]!.id]).toBeGreaterThanOrEqual(r.bahan[0]!.target * 3);
  });

  it("waktu ideal grosir lebih longgar daripada batch biasa", () => {
    const st = racikSempurna("calamine_lotion", 1);
    const detik = LAB_BALANCE.targetDetik.sedang * 1.3;
    const biasa = nilaiRacik(buatRingkasan(st, detik), "sedang");
    const grosir = nilaiRacik(buatRingkasan(racikSempurna("calamine_lotion", 3), detik), "sedang");
    expect(grosir.skor).toBeGreaterThan(biasa.skor);
  });

  it("Packing membolehkan resep tingkat lebih tinggi daripada batas umum", () => {
    for (const d of DIFFICULTY_IDS) {
      expect(LAB_BALANCE.packing.kesulitanResepMaks[d]).toBeGreaterThanOrEqual(
        LAB_BALANCE.kesulitanResepMaks[d],
      );
      expect(LAB_BALANCE.packing.peluangRacikan[d]).toBeGreaterThanOrEqual(
        LAB_BALANCE.peluangRacikan[d],
      );
    }
    const mudahPacking = resepUntukKesulitan("mudah", LAB_BALANCE.packing.kesulitanResepMaks.mudah);
    expect(mudahPacking.some((r) => r.kesulitan === 2)).toBe(true);
    expect(resepUntukKesulitan("mudah").every((r) => r.kesulitan === 1)).toBe(true);
  });
});

describe("resep-progress.ts (pembukaan resep)", () => {
  it("pemain baru belum membuka resep apa pun", () => {
    expect(resepTerbuka(progresKosong())).toEqual([]);
  });

  it("5 pasien tanpa salah dalam satu shift membuka resep pertama", () => {
    const { progres, baru } = catatPeristiwaResep(progresKosong(), { jenis: "dilayani" }, {
      ...kontekNetral,
      servedShift: LAB_BALANCE.pencapaian.pasienTanpaSalahSatuShift,
    });
    expect(baru).toContain("lab_pemula");
    const terbuka = resepTerbuka(progres);
    expect(terbuka).toEqual(RESEP.filter((r) => r.achievementId === "lab_pemula").map((r) => r.id));
  });

  it("ada salah dalam shift: belum terbuka", () => {
    const { baru } = catatPeristiwaResep(progresKosong(), { jenis: "dilayani" }, {
      ...kontekNetral,
      servedShift: 9,
      mistakesShift: 1,
    });
    expect(baru).not.toContain("lab_pemula");
  });

  it("10 jawaban benar membuka resep berikutnya; jawaban salah tidak dihitung", () => {
    let p = progresKosong();
    let semua: string[] = [];
    for (let i = 0; i < 9; i += 1) {
      const r = catatPeristiwaResep(p, { jenis: "jawaban", benar: true }, kontekNetral);
      p = r.progres;
      semua = semua.concat(r.baru);
      p = catatPeristiwaResep(p, { jenis: "jawaban", benar: false }, kontekNetral).progres;
    }
    expect(p.jawabanBenarTotal).toBe(9);
    expect(semua).not.toContain("penjawab_10");
    const r = catatPeristiwaResep(p, { jenis: "jawaban", benar: true }, kontekNetral);
    expect(r.baru).toEqual(["penjawab_10"]);
  });

  it("satu racikan 3 bintang membuka resep lanjutan; Sulit ≥2★ membuka resep tersulit", () => {
    const r1 = catatPeristiwaResep(progresKosong(), { jenis: "racik", bintang: 3 }, kontekNetral);
    expect(r1.baru).toEqual(expect.arrayContaining(["racik_perdana", "tiga_bintang"]));
    expect(r1.baru).not.toContain("racik_sulit");
    const r2 = catatPeristiwaResep(r1.progres, { jenis: "racik", bintang: 2 }, { ...kontekNetral, difficulty: "sulit" });
    expect(r2.baru).toContain("racik_sulit");
  });

  it("pencapaian tidak terbuka dua kali", () => {
    const r1 = catatPeristiwaResep(progresKosong(), { jenis: "racik", bintang: 1 }, kontekNetral);
    const r2 = catatPeristiwaResep(r1.progres, { jenis: "racik", bintang: 1 }, kontekNetral);
    expect(r2.baru).not.toContain("racik_perdana");
  });

  it("normalisasi membuang data rusak atau asing", () => {
    expect(normalisasiProgres(null)).toEqual(progresKosong());
    expect(normalisasiProgres("x")).toEqual(progresKosong());
    const n = normalisasiProgres({
      versi: 1,
      pencapaian: ["tiga_bintang", "palsu", "tiga_bintang", 5],
      jawabanBenarTotal: -3,
      racikanTotal: Number.NaN,
      tigaBintangTotal: 1e12,
    });
    expect(n.pencapaian).toEqual(["tiga_bintang"]);
    expect(n.jawabanBenarTotal).toBe(0);
    expect(n.racikanTotal).toBe(0);
    expect(Number.isFinite(n.tigaBintangTotal)).toBe(true);
  });

  it("gabung progres (lokal + akun) mengambil gabungan pencapaian dan hitungan terbesar", () => {
    const a = normalisasiProgres({ versi: 1, pencapaian: ["racik_perdana"], jawabanBenarTotal: 4, racikanTotal: 2, tigaBintangTotal: 0 });
    const b = normalisasiProgres({ versi: 1, pencapaian: ["penjawab_10"], jawabanBenarTotal: 12, racikanTotal: 1, tigaBintangTotal: 1 });
    const g = gabungProgres(a, b);
    expect(new Set(g.pencapaian)).toEqual(new Set(["racik_perdana", "penjawab_10"]));
    expect(g.jawabanBenarTotal).toBe(12);
    expect(g.racikanTotal).toBe(2);
    expect(g.tigaBintangTotal).toBe(1);
  });
});
