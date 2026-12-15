import { beforeEach, describe, expect, it, vi } from "vitest";

const server = vi.hoisted(() => ({
  data: null as null | { kampanye: unknown; autoSimpan: boolean; diperbarui: string | null; idPemain: string | null },
  disimpan: [] as { kampanye: unknown; autoSimpan: boolean }[],
  gagal: false,
}));

vi.mock("@/lib/auth/klien", () => ({
  muatKampanyeAkun: async () => server.data,
  simpanKampanyeAkun: async (kampanye: unknown, autoSimpan: boolean) => {
    if (server.gagal) return null;
    server.disimpan.push({ kampanye, autoSimpan });
    return { kampanye, autoSimpan, diperbarui: "2026-12-14T00:00:00.000Z", idPemain: "123456789" };
  },
}));

const { useKampanyeStore } = await import("@/lib/store/kampanye-store");
const st = () => useKampanyeStore.getState();
const hari = { role: "kasir" as const, skor: 1000, bintang: 2 as const, akhirDini: false };

beforeEach(() => {
  server.data = null;
  server.disimpan = [];
  server.gagal = false;
  st().akunKeluar();
});

describe("status kampanye di klien", () => {
  it("tamu bisa main beruntun tapi tidak menyimpan", async () => {
    st().mulaiKampanyeBaru("mudah");
    st().catatHari(hari);
    expect(st().kampanye?.riwayat).toHaveLength(1);
    expect(st().hasilTerakhir).toMatchObject({ hari: 1, lulus: true, disimpanOtomatis: false });
    expect(await st().simpanSekarang()).toBe(false);
    expect(server.disimpan).toHaveLength(0);
    expect(st().aturanHariIni()?.hari).toBe(2);
  });

  it("masuk akun: simpanan server dipakai bila progresnya lebih jauh, ID pemain terbaca", async () => {
    st().mulaiKampanyeBaru("sedang");
    server.data = {
      kampanye: { versi: 1, tingkatDasar: "mudah", riwayat: [{ role: "kasir", skor: 1, bintang: 1 }, { role: "vas", skor: 2, bintang: 2 }] },
      autoSimpan: true,
      diperbarui: null,
      idPemain: "987654321",
    };
    await st().sinkronAkunMasuk();
    expect(st().kampanye?.tingkatDasar).toBe("mudah");
    expect(st().kampanye?.riwayat).toHaveLength(2);
    expect(st().idPemain).toBe("987654321");
    expect(st().belumDisimpan).toBe(false);
  });

  it("masuk akun: progres tamu yang lebih jauh dipertahankan lalu disimpan otomatis bila nyala", async () => {
    st().mulaiKampanyeBaru("mudah");
    st().catatHari(hari);
    server.data = { kampanye: null, autoSimpan: true, diperbarui: null, idPemain: "111222333" };
    await st().sinkronAkunMasuk();
    await vi.waitFor(() => expect(server.disimpan).toHaveLength(1));
    expect(st().kampanye?.riwayat).toHaveLength(1);
    expect(st().belumDisimpan).toBe(false);
  });

  it("simpan otomatis tiap hari lulus; hari gagal tidak tersimpan", async () => {
    server.data = { kampanye: null, autoSimpan: true, diperbarui: null, idPemain: "1" };
    await st().sinkronAkunMasuk();
    st().mulaiKampanyeBaru("mudah");
    await vi.waitFor(() => expect(server.disimpan).toHaveLength(1));
    st().catatHari({ ...hari, akhirDini: true });
    expect(st().hasilTerakhir).toMatchObject({ lulus: false });
    expect(server.disimpan).toHaveLength(1);
    st().catatHari(hari);
    await vi.waitFor(() => expect(server.disimpan).toHaveLength(2));
    expect(st().hasilTerakhir).toMatchObject({ hari: 1, lulus: true, disimpanOtomatis: true });
  });

  it("menyalakan simpan otomatis yang gagal tersimpan dikembalikan; keluar akun menghapus kampanye dari layar", async () => {
    server.data = { kampanye: null, autoSimpan: false, diperbarui: null, idPemain: "1" };
    await st().sinkronAkunMasuk();
    server.gagal = true;
    expect(await st().setAutoSimpan(true)).toBe(false);
    expect(st().autoSimpan).toBe(false);
    expect(st().statusSimpan).toBe("gagal");
    st().mulaiKampanyeBaru("sulit");
    st().akunKeluar();
    expect(st().kampanye).toBeNull();
    expect(st().modeMain).toBe("bebas");
  });
});

describe("dashboard Lanjutkan Game / Game Baru", () => {
  it("muatGame memakai simpanan akun dan masuk mode kampanye", () => {
    const sim = { versi: 1 as const, tingkatDasar: "sedang" as const, riwayat: [] };
    useKampanyeStore.setState({ kampanye: sim, modeMain: "bebas" });
    useKampanyeStore.getState().muatGame();
    expect(useKampanyeStore.getState().modeMain).toBe("kampanye");
    expect(useKampanyeStore.getState().kampanye).toEqual(sim);
  });

  it("siapkanGameBaru menyisihkan simpanan lama sampai kampanye baru dimulai", () => {
    const sim = { versi: 1 as const, tingkatDasar: "sedang" as const, riwayat: [] };
    useKampanyeStore.setState({ kampanye: sim });
    useKampanyeStore.getState().siapkanGameBaru();
    let s = useKampanyeStore.getState();
    expect(s.kampanye).toBeNull();
    expect(s.simpananDisisihkan).toEqual(sim);
    expect(s.modeMain).toBe("kampanye");
    // Batal lalu pilih Lanjutkan Game: simpanan lama kembali.
    s.muatGame();
    s = useKampanyeStore.getState();
    expect(s.kampanye).toEqual(sim);
    expect(s.simpananDisisihkan).toBeNull();
  });

  it("muatGame tanpa simpanan tidak mengubah apa pun", () => {
    useKampanyeStore.setState({ kampanye: null, simpananDisisihkan: null, modeMain: "bebas" });
    useKampanyeStore.getState().muatGame();
    expect(useKampanyeStore.getState().modeMain).toBe("bebas");
  });
});

describe("simpanan yang disisihkan", () => {
  it("simpan manual tidak menghapus simpanan server sebelum kampanye baru dimulai", async () => {
    server.disimpan = [];
    const sim = { versi: 1 as const, tingkatDasar: "sedang" as const, riwayat: [] };
    useKampanyeStore.setState({ akunMasuk: true, kampanye: sim });
    useKampanyeStore.getState().siapkanGameBaru();
    await useKampanyeStore.getState().simpanSekarang();
    expect(server.disimpan.at(-1)?.kampanye).toEqual(sim);
  });
});
