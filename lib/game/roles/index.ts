import type { DifficultyId, RoleId } from "@/lib/game/balance";
import type { RoleSessionController } from "@/lib/game/gameplay-types";
import { GUDANG_ROOM_LAYOUT, GudangRoleController } from "./gudang";
import { KASIR_ROOM_LAYOUT, KasirRoleController } from "./kasir";
import { PACKING_ROOM_LAYOUT, PackingRoleController } from "./packing";
import {
  RAWAT_INAP_ROOM_LAYOUT,
  RawatInapRoleController,
} from "./rawat-inap";
import type { RoleRoomLayout } from "./types";
import { VAS_ROOM_LAYOUT, VasRoleController } from "./vas";

export * from "./types";

const ROLE_LAYOUTS: Record<RoleId, RoleRoomLayout> = {
  kasir: KASIR_ROOM_LAYOUT,
  gudang: GUDANG_ROOM_LAYOUT,
  rawat_inap: RAWAT_INAP_ROOM_LAYOUT,
  vas: VAS_ROOM_LAYOUT,
  packing: PACKING_ROOM_LAYOUT,
};

export function getRoleRoomLayout(role: RoleId): RoleRoomLayout {
  return ROLE_LAYOUTS[role];
}

export function createRoleSessionController(
  role: RoleId,
  difficulty: DifficultyId,
): RoleSessionController {
  switch (role) {
    case "kasir":
      return new KasirRoleController(difficulty);
    case "gudang":
      return new GudangRoleController(difficulty);
    case "rawat_inap":
      return new RawatInapRoleController(difficulty);
    case "vas":
      return new VasRoleController(difficulty);
    case "packing":
      return new PackingRoleController(difficulty);
  }
}
