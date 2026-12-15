import { fetchBatas } from "@/lib/jaringan/fetch-batas";
import { isE2eMode } from "./e2e";
import type { EarlyGameOverReason } from "./stats";
import type {
  CharacterId,
  DifficultyId,
  RoleId,
  ShiftLengthId,
} from "./balance";

export interface LeaderboardEntry {
  id: string;
  player_name: string;
  character_id: CharacterId;
  role: RoleId;
  difficulty: DifficultyId;
  shift_length: ShiftLengthId;
  score: number;
  served: number;
  mistakes: number;
  created_at: string;
}

export interface SubmitScoreInput {
  player_name: string;
  character_id: CharacterId;
  role: RoleId;
  difficulty: DifficultyId;
  shift_length: ShiftLengthId;
  score: number;
  served: number;
  mistakes: number;
  /** Komponen skor & log aksi; server menghitung ulang skor dari sini (D-35). */
  rincian: {
    benar: number;
    pertanyaan: number;
    stat: { tenaga: number; stamina: number; moral: number; uang: number; kacau: number };
    akhir_dini: EarlyGameOverReason | null;
    detik_main: number;
    waktu_layani: readonly number[];
    waktu_salah: readonly number[];
  };
}

export interface LeaderboardFetchResult {
  mode: "online" | "local";
  scores: LeaderboardEntry[];
}

export interface SubmitScoreResult {
  ok: boolean;
  mode: "online" | "local";
  errorMessage?: string;
  /** Skor hanya tersimpan lokal karena pemain belum masuk ke akun. */
  perluMasuk?: boolean;
}

const LOCAL_LEADERBOARD_STORAGE_KEY = "fc_local_leaderboard_v1";
const LAST_PLAYER_NAME_STORAGE_KEY = "fc_player_name_v1";
const MAX_TOP_ENTRIES_PER_BUCKET = 20;

let activeShiftSessionToken: string | null = null;

export async function fetchShiftSessionToken(
  role: RoleId,
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
): Promise<void> {
  activeShiftSessionToken = null;
  try {
    const params = new URLSearchParams({
      session: "1",
      role,
      difficulty,
      length: shiftLength,
    });
    const res = await fetchBatas(`/api/scores?${params.toString()}`, {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) return;
    const json = (await res.json()) as { token?: string | null };
    activeShiftSessionToken = typeof json.token === "string" ? json.token : null;
  } catch {
    activeShiftSessionToken = null;
  }
}

export function sanitizeClientPlayerName(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 20);
}

export function getSavedPlayerName(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(LAST_PLAYER_NAME_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveLastPlayerName(name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_PLAYER_NAME_STORAGE_KEY, name);
  } catch {
    // noop
  }
}

export function clearLocalLeaderboardStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LOCAL_LEADERBOARD_STORAGE_KEY);
  } catch {
    // noop
  }
}

function readAllLocalEntries(): LeaderboardEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LEADERBOARD_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

function writeAllLocalEntries(entries: readonly LeaderboardEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LOCAL_LEADERBOARD_STORAGE_KEY,
      JSON.stringify(entries),
    );
  } catch {
    // noop
  }
}

function filterAndSortBucket(
  all: readonly LeaderboardEntry[],
  role: RoleId,
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
): LeaderboardEntry[] {
  return all
    .filter(
      (e) =>
        e.role === role &&
        e.difficulty === difficulty &&
        e.shift_length === shiftLength,
    )
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.created_at.localeCompare(b.created_at);
    })
    .slice(0, MAX_TOP_ENTRIES_PER_BUCKET);
}

function insertLocalEntry(entry: LeaderboardEntry): void {
  const all = readAllLocalEntries();
  const others = all.filter(
    (e) =>
      !(
        e.role === entry.role &&
        e.difficulty === entry.difficulty &&
        e.shift_length === entry.shift_length
      ),
  );
  const updatedBucket = filterAndSortBucket(
    [...all, entry],
    entry.role,
    entry.difficulty,
    entry.shift_length,
  );
  writeAllLocalEntries([...others, ...updatedBucket]);
}

export async function fetchLeaderboardScores(
  role: RoleId,
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
): Promise<LeaderboardFetchResult> {
  try {
    const params = new URLSearchParams({
      role,
      difficulty,
      length: shiftLength,
    });
    const res = await fetchBatas(`/api/scores?${params.toString()}`, {
      method: "GET",
      cache: "no-store",
    });

    if (res.ok) {
      const json = (await res.json()) as {
        configured?: boolean;
        scores?: LeaderboardEntry[];
      };
      if (json.configured && Array.isArray(json.scores)) {
        return {
          mode: "online",
          scores: json.scores.slice(0, MAX_TOP_ENTRIES_PER_BUCKET),
        };
      }
    }
  } catch {
    // Jaringan terputus -> lanjut ke fallback localStorage
  }

  const localScores = filterAndSortBucket(
    readAllLocalEntries(),
    role,
    difficulty,
    shiftLength,
  );
  return {
    mode: "local",
    scores: localScores,
  };
}

/**
 * Kirim skor. Tamu: hanya papan peringkat lokal (skor global khusus akun).
 * Akun: server memakai username dari sesi (cookie HttpOnly), bukan nama yang diketik.
 */
export async function submitLeaderboardScore(
  input: SubmitScoreInput,
  sudahMasuk = false,
): Promise<SubmitScoreResult> {
  const cleanName = sanitizeClientPlayerName(input.player_name);
  if (cleanName.length < 1 || cleanName.length > 20) {
    return {
      ok: false,
      mode: "local",
      errorMessage: "invalid_name",
    };
  }

  saveLastPlayerName(cleanName);

  const localRecord: LeaderboardEntry = {
    id: `local-${Date.now()}-${Math.floor(Math.random() * 10_000)}`,
    player_name: cleanName,
    character_id: input.character_id,
    role: input.role,
    difficulty: input.difficulty,
    shift_length: input.shift_length,
    score: Math.max(0, Math.round(input.score)),
    served: Math.max(0, Math.round(input.served)),
    mistakes: Math.max(0, Math.round(input.mistakes)),
    created_at: new Date().toISOString(),
  };

  // Sesi tes otomatis (`?e2e=1`) bisa mempercepat waktu: skornya hanya disimpan lokal.
  if (!sudahMasuk || !activeShiftSessionToken || isE2eMode()) {
    insertLocalEntry(localRecord);
    return { ok: true, mode: "local", perluMasuk: !sudahMasuk };
  }

  try {
    const res = await fetchBatas("/api/scores", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        character_id: input.character_id,
        role: input.role,
        difficulty: input.difficulty,
        shift_length: input.shift_length,
        score: Math.max(0, Math.round(input.score)),
        served: Math.max(0, Math.round(input.served)),
        mistakes: Math.max(0, Math.round(input.mistakes)),
        shift_token: activeShiftSessionToken,
        rincian: input.rincian,
      }),
    });

    if (res.status === 401) {
      insertLocalEntry(localRecord);
      return { ok: true, mode: "local", perluMasuk: true };
    }

    if (
      res.status === 400 ||
      res.status === 403 ||
      res.status === 409 ||
      res.status === 422 ||
      res.status === 429
    ) {
      const errJson = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      return {
        ok: false,
        mode: "online",
        errorMessage: errJson.error ?? "rejected",
      };
    }

    if (res.ok) {
      activeShiftSessionToken = null;
      const json = (await res.json()) as {
        configured?: boolean;
        savedToSupabase?: boolean;
      };
      // Selalu simpan cadangan lokal juga agar mode offline/tanpa env tetap menampilkan skor pemain
      insertLocalEntry(localRecord);
      return {
        ok: true,
        mode: json.configured && json.savedToSupabase ? "online" : "local",
      };
    }
  } catch {
    // Offline fallback
  }

  insertLocalEntry(localRecord);
  return {
    ok: true,
    mode: "local",
  };
}
