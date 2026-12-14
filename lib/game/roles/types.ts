import {
  CANVAS_BALANCE,
  type PatientCharacterId,
  type RoleId,
} from "@/lib/game/balance";
import type { FacingDirection } from "@/lib/game/assets";
import type { GridPoint } from "@/lib/game/pathfinding";
import type { AtlasSpriteKey } from "@/lib/game/sprites-atlas";
import type { Dictionary } from "@/lib/i18n";

export type FloorTheme = "mint" | "cream" | "sterile" | "wood" | "asphalt";

export type SeatFacing = "up" | "down" | "left" | "right";

export type SeatVisualStyle =
  | "hospitalBenchRed"
  | "hospitalBenchBlue"
  | "woodOak"
  | "woodGrey"
  | "clinicTeal"
  | "armchairBlue"
  | "armchairBrown";

export interface WaitingSeatConfig {
  id: string;
  tile: GridPoint;
  facing: SeatFacing;
  /** Offset piksel logis dari pusat tile kursi menuju titik duduk pasien */
  seatOffset: { x: number; y: number };
  /** Tile lantai tempat pasien berdiri tepat sebelum mulai duduk / seusai berdiri */
  approachTile: GridPoint;
  style: SeatVisualStyle;
  benchPart?: "single" | "leftHalf" | "rightHalf";
}

export interface WaitingSeat extends WaitingSeatConfig {
  state: "free" | "reserved" | "occupied";
  occupantId?: string;
}

export type StationVisualKind =
  | "pantry"
  | "shelf"
  | "fridge"
  | "counter"
  | "desk"
  | "phone"
  | "waiting"
  | "dock"
  | "pallets"
  | "trolley"
  | "window"
  | "sink"
  | "lab"
  | "library";

export type StationLabelKey = keyof Pick<
  Dictionary["stations"],
  | "pantry"
  | "shelf"
  | "counter1"
  | "counter2"
  | "screening"
  | "fridge"
  | "phone"
  | "waiting"
  | "dock"
  | "bulk"
  | "exitDoor"
  | "computer"
  | "wardTrolley"
  | "nurseDesk"
  | "driveThru"
  | "postDesk"
  | "sinkPpe"
  | "packTable"
  | "readyTray"
  | "labRacik"
  | "perpustakaan"
>;

export interface RoomStation {
  id: string;
  labelKey: StationLabelKey;
  kind: StationVisualKind;
  col: number;
  row: number;
  widthTiles: number;
  heightTiles: number;
  interactTile: GridPoint;
  solid: boolean;
  accentHex: string;
}

export interface RoomPropPlacement {
  id: string;
  sprite: AtlasSpriteKey;
  col: number;
  row: number;
  widthTiles: number;
  heightTiles: number;
  solid: boolean;
  offsetY?: number;
}

export interface DynamicPatientSpawn {
  id: string;
  patientId: PatientCharacterId;
  spawn: GridPoint;
  waypoints: readonly GridPoint[];
  defaultFacing: FacingDirection;
  idlePose?: "idle" | "phone" | "sit3";
}

export interface StaffOrVehiclePlacement {
  id: string;
  assetId:
    | "npc-don"
    | "npc-towa"
    | "npc-ciel"
    | "npc-sooda"
    | "npc-ezra"
    // Rekan kerja Ezra; hanya dipakai bila sprite kurir sudah ada di folder aset
    | "npc-kurir"
    | "npc-drive-thru-car";
  col: number;
  row: number;
  facingRow: number;
  variantCol?: number;
}

/** Aktivitas staf di titik kerjanya (dipakai untuk ikon gelembung dan keterangan cutscene). */
export type AktivitasStaf = "melayani" | "stok" | "catat" | "antar";

/** Titik kerja staf di ruangannya: tempat berdiri, arah hadap (0 bawah, 1 kiri, 2 kanan, 3 atas), dan aktivitasnya. */
export interface TitikKerjaStaf {
  col: number;
  row: number;
  hadap: 0 | 1 | 2 | 3;
  aktivitas: AktivitasStaf;
  /** Sedang menangani pasien/obat sehingga tidak bisa ditinggal untuk menyampaikan pesan rekan. */
  sibuk: boolean;
  /**
   * Paket (kurir): `ambil` mengangkat paket dari permukaan di depan staf, `taruh` meletakkannya.
   * Staf yang membawa paket hanya menuju titik `taruh`; yang tangannya kosong tidak ke titik `taruh`.
   */
  paket?: "ambil" | "taruh";
  /** Paket yang ditaruh tetap terlihat menumpuk di permukaan itu (mis. meja MAIL RX). */
  simpanPaket?: boolean;
}

export interface FloorZone {
  col: number;
  row: number;
  widthTiles: number;
  heightTiles: number;
  theme: FloorTheme;
}

export interface RoleRoomLayout {
  role: RoleId;
  spawn: GridPoint;
  defaultFloor: FloorTheme;
  wallStyle: "hospitalMint" | "roomAqua" | "roomSlate";
  zones: readonly FloorZone[];
  stations: readonly RoomStation[];
  props: readonly RoomPropPlacement[];
  seats?: readonly WaitingSeatConfig[];
  patients: readonly DynamicPatientSpawn[];
  staffAndVehicles: readonly StaffOrVehiclePlacement[];
  /**
   * Rutinitas kerja staf bernama, per id penempatan. Titik pertama yang dipakai adalah meja asal
   * (posisi penempatan), lalu staf bergiliran ke titik-titik ini sesuai tupoksinya.
   */
  rutinitasStaf?: Readonly<Record<string, readonly TitikKerjaStaf[]>>;
}

export function buildWalkableMatrix(layout: RoleRoomLayout): boolean[][] {
  const { gridCols, gridRows } = CANVAS_BALANCE;
  const matrix: boolean[][] = Array.from({ length: gridRows }, (_, r) =>
    Array.from({ length: gridCols }, (__, c) => {
      if (r < 2 || r >= gridRows - 1 || c < 1 || c >= gridCols - 1) {
        return false;
      }
      return true;
    }),
  );

  for (const st of layout.stations) {
    if (!st.solid) continue;
    for (let dr = 0; dr < st.heightTiles; dr += 1) {
      for (let dc = 0; dc < st.widthTiles; dc += 1) {
        const rowArr = matrix[st.row + dr];
        const c = st.col + dc;
        if (rowArr && c >= 0 && c < gridCols) {
          rowArr[c] = false;
        }
      }
    }
  }

  for (const prop of layout.props) {
    if (!prop.solid) continue;
    for (let dr = 0; dr < Math.ceil(prop.heightTiles); dr += 1) {
      for (let dc = 0; dc < Math.ceil(prop.widthTiles); dc += 1) {
        const rowArr = matrix[Math.floor(prop.row) + dr];
        const c = Math.floor(prop.col) + dc;
        if (rowArr && c >= 0 && c < gridCols) {
          rowArr[c] = false;
        }
      }
    }
  }

  // Tile fisik kursi tunggu selalu diblokir agar tidak dilewati karakter lain
  for (const seat of layout.seats ?? []) {
    const rowArr = matrix[seat.tile.row];
    if (rowArr && seat.tile.col >= 0 && seat.tile.col < gridCols) {
      rowArr[seat.tile.col] = false;
    }
  }

  // Staf bernama yang berdiri diam memblokir tile-nya (mobil drive-thru diatur oleh layout jalur)
  for (const sv of layout.staffAndVehicles) {
    if (sv.assetId === "npc-drive-thru-car") continue;
    const rowArr = matrix[Math.round(sv.row)];
    const c = Math.round(sv.col);
    if (rowArr && c >= 0 && c < gridCols) {
      rowArr[c] = false;
    }
  }

  const safePoints = [
    layout.spawn,
    ...layout.stations.map((s) => s.interactTile),
    ...(layout.seats ?? []).map((s) => s.approachTile),
    ...layout.patients.flatMap((p) => [p.spawn, ...p.waypoints]),
  ];
  for (const pt of safePoints) {
    // Jangan menimpa tile kursi fisik menjadi walkable
    const isSeatTile = (layout.seats ?? []).some(
      (s) => s.tile.col === pt.col && s.tile.row === pt.row,
    );
    if (isSeatTile) continue;
    const rowArr = matrix[pt.row];
    if (rowArr && pt.col >= 1 && pt.col < gridCols - 1) {
      rowArr[pt.col] = true;
    }
  }

  return matrix;
}

/**
 * Menghasilkan matriks walkable yang memblokir tile kursi yang sedang ditempati/dipesan
 * untuk seluruh aktor selain pemilik kursi tersebut.
 */
export function buildWalkableForActor(
  baseWalkable: readonly (readonly boolean[])[],
  seats: readonly WaitingSeat[],
  actorId?: string,
): boolean[][] {
  const copy = baseWalkable.map((row) => [...row]);
  for (const seat of seats) {
    const r = copy[seat.tile.row];
    if (r && seat.tile.col >= 0 && seat.tile.col < r.length) {
      // Tile kursi tetap terblokir bagi siapa pun saat pathfinding A*
      r[seat.tile.col] = false;
    }
    // Bila kursi sedang reserved/occupied oleh aktor lain, jaga agar approachTile tidak dijadikan perhentian bertumpuk jika bisa dihindari
    if (
      seat.state !== "free" &&
      seat.occupantId !== undefined &&
      seat.occupantId !== actorId
    ) {
      const sr = copy[seat.tile.row];
      if (sr && seat.tile.col >= 0 && seat.tile.col < sr.length) {
        sr[seat.tile.col] = false;
      }
    }
  }
  return copy;
}

/** Paket berpindah dari permukaan ke tangan (`ambil`) atau sebaliknya (`taruh`); t 0→1 (D-42). */
export interface GerakPaket {
  t: number;
  ambil: boolean;
  meja: { col: number; row: number };
  simpan: boolean;
}

/** Tumpukan paket yang terlihat di satu permukaan (mis. meja MAIL RX, RECEIVING DOCK). */
export interface TumpukanPaket {
  col: number;
  row: number;
  jumlah: number;
}

/** Paket yang dibawa satu karakter untuk digambar. */
export interface PaketDibawa {
  bawa: boolean;
  gerak: GerakPaket | null;
}
