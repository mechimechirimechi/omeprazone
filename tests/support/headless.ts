/**
 * Harness engine tanpa browser (Node) untuk tes integrasi & bot.
 * Kanvas palsu (getContext → null) sehingga render dilewati; waktu dimajukan dengan `e2eAdvance`.
 * Hanya untuk tes: mengakses beberapa anggota privat engine lewat cast.
 */
import type {
  DifficultyId,
  RoleId,
  ShiftLengthId,
} from "@/lib/game/balance";
import type { EngineInitOptions, PharmacyGameEngine } from "@/lib/game/engine";
import type { AturanHariKampanye } from "@/lib/game/kampanye";
import type {
  ActiveGameplayModal,
  GameplayModalAction,
} from "@/lib/game/gameplay-types";
import type { ProgresResep } from "@/lib/game/resep-progress";
import type { HudSnapshot } from "@/lib/store/game-store";

export function pasangWindowPalsu(query: string): void {
  const g = globalThis as unknown as { window?: unknown };
  g.window = {
    location: { search: query },
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    innerWidth: 1280,
    innerHeight: 720,
    devicePixelRatio: 1,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  };
}

interface EngineInternal {
  layout: { stations: { id: string; kind: string }[] };
  interactWithStation(st: unknown): void;
  resolveTopActiveModal(): ActiveGameplayModal;
  stats: { tenaga: number; stamina: number; moral: number; uang: number; kacau: number };
  shiftEnded: boolean;
}

export interface Headless {
  engine: PharmacyGameEngine;
  hud: () => HudSnapshot | null;
  progres: () => ProgresResep | null;
  hasil: () => { score: number; early: string | null } | null;
  advance: (detik: number) => void;
  stasiun: (id: string) => boolean;
  modal: () => ActiveGameplayModal;
  aksi: (a: GameplayModalAction) => void;
  stats: () => EngineInternal["stats"];
  selesai: () => boolean;
}

export async function buatEngineHeadless(opsi: {
  role: RoleId;
  difficulty: DifficultyId;
  shiftLength: ShiftLengthId;
  progresResep?: ProgresResep;
  kampanye?: AturanHariKampanye;
  onHariKampanyeSelesai?: EngineInitOptions["onHariKampanyeSelesai"];
  /** Registri aset tiruan (mis. untuk menandai sprite rekan kerja sudah termuat). */
  assets?: EngineInitOptions["assets"];
}): Promise<Headless> {
  const { PharmacyGameEngine } = await import("@/lib/game/engine");
  const canvas = {
    width: 0,
    height: 0,
    style: {},
    getContext: () => null,
    addEventListener() {},
    removeEventListener() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 528 }),
  } as unknown as HTMLCanvasElement;
  let hud: HudSnapshot | null = null;
  let progres: ProgresResep | null = null;
  let hasil: { score: number; early: string | null } | null = null;
  const engine = new PharmacyGameEngine({
    canvas,
    assets: opsi.assets ?? new Map(),
    character: "susi",
    role: opsi.role,
    difficulty: opsi.difficulty,
    shiftLength: opsi.shiftLength,
    locale: "id",
    unlockedBadges: [],
    completedRolesHistory: [],
    progresResep: opsi.progresResep,
    kampanye: opsi.kampanye,
    onHariKampanyeSelesai: opsi.onHariKampanyeSelesai,
    onProgresResep: (p) => {
      progres = p;
    },
    onPersistOutcome: (_role, finalScore, early) => {
      hasil = { score: finalScore, early };
      return false;
    },
    onHudSnapshot: (s) => {
      hud = s;
    },
  });
  const dalam = engine as unknown as EngineInternal;
  return {
    engine,
    hud: () => hud,
    progres: () => progres,
    hasil: () => hasil,
    advance: (d) => engine.e2eAdvance(d),
    stasiun: (id) => {
      const st = dalam.layout.stations.find((s) => s.id === id);
      if (st) dalam.interactWithStation(st);
      return Boolean(st);
    },
    modal: () => dalam.resolveTopActiveModal(),
    aksi: (a) => engine.dispatchModalAction(a),
    stats: () => dalam.stats,
    selesai: () => dalam.shiftEnded,
  };
}
