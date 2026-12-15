import type { ChibiCharacterId, RoleId } from "./balance";
import { e2eCutscenePengenalanAktif } from "./e2e";
import type { RandomGameEvent } from "./events";
import type {
  ActiveGameplayModal,
  OnboardingIconId,
  OnboardingRoleContext,
  OnboardingVisualStep,
  TupoksiHudItem,
} from "./gameplay-types";
import type { StatusTelepon } from "./phone";
import type { ShiftStats } from "./stats";
import type { Dictionary } from "@/lib/i18n";

export type CutscenePengenalanId = keyof Dictionary["pengenalan"]["cutscenes"];

export const KUNCI_STORAGE_PENGENALAN = "omz_pengenalan_v1";

export interface StatusPengenalanTersimpan {
  lewatiSemua: boolean;
  sudahDilihat: string[];
}

export function muatStatusPengenalan(): StatusPengenalanTersimpan {
  if (typeof window === "undefined") {
    return { lewatiSemua: false, sudahDilihat: [] };
  }
  try {
    const raw = window.localStorage.getItem(KUNCI_STORAGE_PENGENALAN);
    if (!raw) return { lewatiSemua: false, sudahDilihat: [] };
    const parsed = JSON.parse(raw) as Partial<StatusPengenalanTersimpan>;
    return {
      lewatiSemua: Boolean(parsed.lewatiSemua),
      sudahDilihat: Array.isArray(parsed.sudahDilihat)
        ? parsed.sudahDilihat.filter((x): x is string => typeof x === "string")
        : [],
    };
  } catch {
    return { lewatiSemua: false, sudahDilihat: [] };
  }
}

export function simpanStatusPengenalan(data: StatusPengenalanTersimpan): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KUNCI_STORAGE_PENGENALAN, JSON.stringify(data));
  } catch {
    // noop
  }
}

export function aturLewatiSemuaPengenalan(lewatiSemua: boolean): StatusPengenalanTersimpan {
  const kini = muatStatusPengenalan();
  const baru: StatusPengenalanTersimpan = { ...kini, lewatiSemua };
  simpanStatusPengenalan(baru);
  return baru;
}

export interface MasukanEvaluasiPengenalan {
  role: RoleId;
  ruangPemain: RoleId | null;
  stats: ShiftStats;
  phoneStatus: StatusTelepon;
  pantryOpen: boolean;
  libraryOpen: boolean;
  servedCount: number;
  /** Jumlah pekerjaan yang sedang menunggu di unit ini (antrean pasien/order). */
  antreanMenunggu?: number;
  konteksPeran: OnboardingRoleContext;
  /** Apakah ada modal kerja lain yang sedang terbuka di layar. */
  adaModalLain: boolean;
}

export const CUTSCENE_PER_UNIT: Readonly<Record<RoleId, readonly CutscenePengenalanId[]>> = {
  kasir: [
    "kasir_loket_rx",
    "kasir_rak_lasa",
    "lintas_cold_chain",
    "kasir_konseling",
    "lintas_racik_hp",
    "kasir_loket2",
    "lintas_pantri",
    "lintas_telepon_dering",
    "lintas_hp_bantuan",
  ],
  gudang: [
    "gudang_dock",
    "gudang_fefo",
    "lintas_cold_chain",
    "gudang_distribusi",
    "lintas_pantri",
    "lintas_hp_bantuan",
  ],
  rawat_inap: [
    "ri_order_bangsal",
    "ri_telepon_dosis",
    "ri_ambil_udd",
    "ri_troli_udd",
    "lintas_pantri",
    "lintas_telepon_dering",
    "lintas_hp_bantuan",
  ],
  vas: [
    "vas_kanal_order",
    "lintas_cold_chain",
    "vas_verifikasi",
    "lintas_pantri",
    "lintas_hp_bantuan",
  ],
  packing: [
    "packing_apd",
    "packing_ambil_curah",
    "packing_hitung",
    "lintas_racik_hp",
    "lintas_grosir_racik",
    "packing_baki",
    "lintas_pantri",
    "lintas_hp_bantuan",
  ],
};

/**
 * Pengarah sistem pengenalan fitur 2 tahap berbasis Event Cutscene:
 * - Tahap 1: Prolog sekilas 2 slide di awal permainan (gambaran umum + ikon visual).
 * - Tahap 2: Cutscene kontekstual satu per satu di semua 5 level saat pemain pertama kali
 *   menyentuh tugas/fitur spesifik ("kapan dipakai, untuk kondisi apa, cara menggunakannya").
 */
export class PengarahCutscenePengenalan {
  private readonly aktifOtomatis: boolean;
  private lewatiSemuaFlag = false;
  private readonly dilihat = new Set<string>();
  private readonly antrean: CutscenePengenalanId[] = [];
  private aktifId: CutscenePengenalanId | null = null;
  private readonly tupoksiSelesai = new Set<string>();

  constructor(opsi: { isTutorial: boolean }) {
    this.aktifOtomatis = !opsi.isTutorial && e2eCutscenePengenalanAktif();
    const tersimpan = muatStatusPengenalan();
    this.lewatiSemuaFlag = tersimpan.lewatiSemua;
    for (const id of tersimpan.sudahDilihat) this.dilihat.add(id);

    if (this.aktifOtomatis && !this.lewatiSemuaFlag) {
      if (!this.dilihat.has("prolog_1")) this.antrean.push("prolog_1");
      if (!this.dilihat.has("prolog_2")) this.antrean.push("prolog_2");
      this.majukanAntrean();
    }
  }

  public sedangTampil(): boolean {
    return this.aktifId !== null;
  }

  public idAktif(): CutscenePengenalanId | null {
    return this.aktifId;
  }

  public apakahPanduanOtomatisHidup(): boolean {
    return !this.lewatiSemuaFlag;
  }

  public ubahPanduanOtomatis(hidup: boolean): void {
    this.lewatiSemuaFlag = !hidup;
    this.simpan();
  }

  public konfirmasiSekarang(): boolean {
    if (!this.aktifId) return false;
    this.dilihat.add(this.aktifId);
    this.aktifId = null;
    this.simpan();
    this.majukanAntrean();
    return true;
  }

  public lewatiSemua(): boolean {
    const berubah = this.aktifId !== null || !this.lewatiSemuaFlag;
    if (this.aktifId) this.dilihat.add(this.aktifId);
    this.aktifId = null;
    this.antrean.length = 0;
    this.lewatiSemuaFlag = true;
    this.simpan();
    return berubah;
  }

  /** Putar ulang prolog atau cutscene fitur tertentu kapan saja (mis. dari HP / Cara Main). */
  public putarUlang(id?: string): void {
    this.antrean.length = 0;
    this.aktifId = null;
    if (!id || id === "prolog") {
      this.antrean.push("prolog_1", "prolog_2");
    } else {
      this.antrean.push(id as CutscenePengenalanId);
    }
    this.majukanAntrean();
  }

  public tandaiTupoksi(id: string): void {
    this.tupoksiSelesai.add(id);
  }

  public daftarTupoksiHud(role: RoleId, dict: Dictionary): readonly TupoksiHudItem[] {
    const raw = dict.pengenalan.tupoksiUnit[role];
    return raw.map((item) => ({
      id: item.id,
      icon: item.icon as OnboardingIconId,
      label: item.label,
      done: this.tupoksiSelesai.has(item.id),
    }));
  }

  /**
   * Evaluasi progres tupoksi & picu cutscene kontekstual Tahap 2 saat fitur pertama kali ditemui.
   * Mengembalikan `true` bila ada cutscene baru yang mulai tampil (untuk sinkronisasi HUD).
   */
  public evaluasi(m: MasukanEvaluasiPengenalan): boolean {
    this.perbaruiProgresTupoksi(m);

    if (!this.aktifOtomatis || this.lewatiSemuaFlag) return false;
    if (this.aktifId !== null) return false;
    if (m.adaModalLain) return false;

    const k = m.konteksPeran;

    // 1. Pemicu lintas-level mendesak (Telepon berdering, Vitalitas rendah, Lintas ruang)
    if (m.phoneStatus === "berdering" && this.antreBilaBelum("lintas_telepon_dering")) {
      return this.majukanAntrean();
    }
    if (
      (m.stats.tenaga <= 48 || m.stats.stamina <= 45 || m.pantryOpen) &&
      this.antreBilaBelum("lintas_pantri")
    ) {
      return this.majukanAntrean();
    }
    if (
      ((m.ruangPemain !== null && m.ruangPemain !== m.role) || m.libraryOpen) &&
      this.antreBilaBelum("lintas_peta_unit")
    ) {
      return this.majukanAntrean();
    }

    // 1b. HP [Q] dikenalkan saat pekerjaan mulai menumpuk (kapan perlu minta bantuan unit lain)
    if ((m.antreanMenunggu ?? 0) >= 3 && this.antreBilaBelum("lintas_hp_bantuan")) {
      return this.majukanAntrean();
    }

    // 2. Pemicu lintas-level Racikan & Cold Chain
    if (k.isCompounding) {
      if (this.antreBilaBelum("lintas_racik_hp")) return this.majukanAntrean();
      if (k.isWholesaleCompounding && this.antreBilaBelum("lintas_grosir_racik")) {
        return this.majukanAntrean();
      }
    }

    // 3. Pemicu kontekstual per level & seluruh unit tupoksi
    if (m.role === "kasir") {
      if (k.stage === "waiting_rx" && k.hasOrder && this.antreBilaBelum("kasir_loket_rx")) {
        return this.majukanAntrean();
      }
      if (k.stage === "picking_drug") {
        const targetId: CutscenePengenalanId = k.requiresColdChain
          ? "lintas_cold_chain"
          : "kasir_rak_lasa";
        if (this.antreBilaBelum(targetId)) return this.majukanAntrean();
      }
      if (
        (k.stage === "delivering_drug" || k.stage === "counseling") &&
        this.antreBilaBelum("kasir_konseling")
      ) {
        return this.majukanAntrean();
      }
      if (k.loket2Active && this.antreBilaBelum("kasir_loket2")) {
        return this.majukanAntrean();
      }
    } else if (m.role === "gudang") {
      if (k.stage === "receive_dock" && k.hasOrder && this.antreBilaBelum("gudang_dock")) {
        return this.majukanAntrean();
      }
      if (k.stage === "pick_fefo") {
        if (k.requiresColdChain && this.antreBilaBelum("lintas_cold_chain")) {
          return this.majukanAntrean();
        }
        if (this.antreBilaBelum("gudang_fefo")) return this.majukanAntrean();
      }
      if (k.stage === "deliver_exit" && this.antreBilaBelum("gudang_distribusi")) {
        return this.majukanAntrean();
      }
    } else if (m.role === "rawat_inap") {
      if (k.stage === "phone_consult" && k.hasOrder && this.antreBilaBelum("ri_telepon_dosis")) {
        return this.majukanAntrean();
      }
      if (k.stage === "check_order" && k.hasOrder && this.antreBilaBelum("ri_order_bangsal")) {
        return this.majukanAntrean();
      }
      if (k.stage === "pick_drug" && this.antreBilaBelum("ri_ambil_udd")) {
        return this.majukanAntrean();
      }
      if (k.stage === "load_trolley" && this.antreBilaBelum("ri_troli_udd")) {
        return this.majukanAntrean();
      }
    } else if (m.role === "vas") {
      if (k.stage === "pick_drug" && k.hasOrder) {
        if (this.antreBilaBelum("vas_kanal_order")) return this.majukanAntrean();
        if (k.requiresColdChain && this.antreBilaBelum("lintas_cold_chain")) {
          return this.majukanAntrean();
        }
      }
      if (k.stage === "verify_handover" && this.antreBilaBelum("vas_verifikasi")) {
        return this.majukanAntrean();
      }
    } else if (m.role === "packing") {
      if (!k.ppeReady && this.antreBilaBelum("packing_apd")) {
        return this.majukanAntrean();
      }
      if (k.ppeReady && k.stage === "pick_bulk" && k.hasOrder && this.antreBilaBelum("packing_ambil_curah")) {
        return this.majukanAntrean();
      }
      if (k.stage === "count_tablets" && this.antreBilaBelum("packing_hitung")) {
        return this.majukanAntrean();
      }
      if (k.stage === "deliver_tray" && this.antreBilaBelum("packing_baki")) {
        return this.majukanAntrean();
      }
    }

    return this.majukanAntrean();
  }

  public buatModal(
    dict: Dictionary,
    namaPembicaraFn: (id: ChibiCharacterId) => string,
  ): Extract<ActiveGameplayModal, { kind: "random_event" }> | null {
    if (!this.aktifId) return null;
    const p = dict.pengenalan;
    const data = p.cutscenes[this.aktifId];
    if (!data) return null;

    const isProlog1 = this.aktifId === "prolog_1";
    const isProlog2 = this.aktifId === "prolog_2";
    const mainLabel = isProlog1
      ? p.tombolLanjut
      : isProlog2
        ? p.tombolMulai
        : p.tombolMengerti;

    const speakerId = data.speaker as ChibiCharacterId;
    const visualSteps: OnboardingVisualStep[] = data.steps.map((s) => ({
      icon: s.icon as OnboardingIconId,
      label: s.label,
    }));

    const event: RandomGameEvent = {
      id: `onboarding:${this.aktifId}`,
      badge: data.badge,
      title: data.title,
      description: data.description,
      choices: [
        {
          id: "onboarding_confirm",
          label: mainLabel,
          outcomeToast: "",
          delta: {},
        },
      ],
    };

    return {
      kind: "random_event",
      event,
      speakerId,
      speakerName: namaPembicaraFn(speakerId),
      speakerEkspresi: "biasa",
      keterangan: null,
      remainingSeconds: 99,
      totalSeconds: 99,
      isOnboardingCutscene: true,
      visualSteps,
      canSkipAll: true,
      cutsceneStepInfo: isProlog1 ? "1/2" : isProlog2 ? "2/2" : null,
    };
  }

  private perbaruiProgresTupoksi(m: MasukanEvaluasiPengenalan): void {
    const k = m.konteksPeran;
    if (m.role === "kasir") {
      if (k.stage === "picking_drug" || k.stage === "compounding") {
        this.tupoksiSelesai.add("rx");
      }
      if (k.stage === "delivering_drug" || k.stage === "counseling") {
        this.tupoksiSelesai.add("rx");
        this.tupoksiSelesai.add("ambil");
      }
      if (k.stage === "delivering_compound") {
        this.tupoksiSelesai.add("rx");
        this.tupoksiSelesai.add("racik");
      }
      if (m.servedCount > 0) {
        this.tupoksiSelesai.add("konseling");
      }
    } else if (m.role === "gudang") {
      if (k.stage === "pick_fefo") this.tupoksiSelesai.add("dock");
      if (k.stage === "deliver_exit") {
        this.tupoksiSelesai.add("dock");
        this.tupoksiSelesai.add("fefo");
      }
      if (m.servedCount > 0) this.tupoksiSelesai.add("kirim");
    } else if (m.role === "rawat_inap") {
      if (k.stage === "pick_drug") this.tupoksiSelesai.add("order");
      if (k.stage === "load_trolley") {
        this.tupoksiSelesai.add("order");
        this.tupoksiSelesai.add("dosis");
      }
      if (m.servedCount > 0) this.tupoksiSelesai.add("troli");
    } else if (m.role === "vas") {
      if (k.stage === "verify_handover") this.tupoksiSelesai.add("ambil");
      if (m.servedCount > 0) this.tupoksiSelesai.add("verifikasi");
    } else if (m.role === "packing") {
      if (k.ppeReady) this.tupoksiSelesai.add("apd");
      if (k.stage === "deliver_tray") this.tupoksiSelesai.add("hitung");
      if (m.servedCount > 0) this.tupoksiSelesai.add("baki");
    }
  }

  private antreBilaBelum(id: CutscenePengenalanId): boolean {
    if (this.dilihat.has(id) || this.antrean.includes(id)) return false;
    this.antrean.push(id);
    return true;
  }

  private majukanAntrean(): boolean {
    if (this.aktifId !== null) return false;
    const next = this.antrean.shift() ?? null;
    this.aktifId = next;
    return next !== null;
  }

  private simpan(): void {
    simpanStatusPengenalan({
      lewatiSemua: this.lewatiSemuaFlag,
      sudahDilihat: [...this.dilihat],
    });
  }
}
