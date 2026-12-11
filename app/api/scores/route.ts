import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  CHARACTER_IDS,
  type CharacterId,
  computeMaxPlausibleMetrics,
  DIFFICULTY_IDS,
  type DifficultyId,
  ROLE_IDS,
  type RoleId,
  SCORING_BALANCE,
  SHIFT_LENGTH_IDS,
  type ShiftLengthId,
} from "@/lib/game/balance";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface ScoreRecordDto {
  id: string;
  player_name: string;
  character_id: string;
  role: RoleId;
  difficulty: DifficultyId;
  shift_length: ShiftLengthId;
  score: number;
  served: number;
  mistakes: number;
  created_at: string;
}

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS_PER_WINDOW = 8;
const DUPLICATE_WINDOW_MS = 15_000;
const DB_PLAYER_COOLDOWN_MS = 30_000;
const DB_DUPLICATE_WINDOW_MS = 5 * 60_000;
const DB_GLOBAL_BURST_LIMIT_PER_MIN = 30;
const MIN_SHIFT_DURATION_MS = 8_000;
const MAX_SHIFT_SESSION_AGE_MS = 3 * 60 * 60_000;
const MAX_PLAUSIBLE_MISTAKES = 400;

const ipTimestamps = new Map<string, number[]>();
const recentFingerprints = new Map<string, number>();
const usedSessionNonces = new Map<string, number>();

interface ShiftTokenPayload {
  iat: number;
  n: string;
  r: RoleId;
  d: DifficultyId;
  l: ShiftLengthId;
}

function getSigningSecret(): string | null {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  return key || null;
}

function signPayloadB64(payloadB64: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`omeprazone-shift-v1:${payloadB64}`)
    .digest("base64url");
}

function issueShiftSessionToken(
  role: RoleId,
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
  secret: string,
): string {
  const payload: ShiftTokenPayload = {
    iat: Date.now(),
    n: randomBytes(8).toString("hex"),
    r: role,
    d: difficulty,
    l: shiftLength,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = signPayloadB64(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

function verifyShiftSessionToken(
  token: unknown,
  role: RoleId,
  difficulty: DifficultyId,
  shiftLength: ShiftLengthId,
  secret: string,
  nowMs: number,
): { ok: true; nonce: string } | { ok: false; reason: string } {
  if (typeof token !== "string") {
    return { ok: false, reason: "Token sesi shift tidak ditemukan." };
  }
  const parts = token.split(".");
  if (parts.length !== 2) {
    return { ok: false, reason: "Format token sesi tidak valid." };
  }
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) {
    return { ok: false, reason: "Token sesi tidak lengkap." };
  }

  const expectedSig = signPayloadB64(payloadB64, secret);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return { ok: false, reason: "Tanda tangan sesi shift tidak valid." };
  }

  let parsed: ShiftTokenPayload;
  try {
    parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as ShiftTokenPayload;
  } catch {
    return { ok: false, reason: "Isi token sesi rusak." };
  }

  if (
    parsed.r !== role ||
    parsed.d !== difficulty ||
    parsed.l !== shiftLength ||
    typeof parsed.iat !== "number" ||
    typeof parsed.n !== "string"
  ) {
    return { ok: false, reason: "Konfigurasi sesi tidak cocok." };
  }

  const elapsed = nowMs - parsed.iat;
  if (elapsed < MIN_SHIFT_DURATION_MS) {
    return {
      ok: false,
      reason: "Durasi shift terlalu singkat untuk dikirim ke papan peringkat.",
    };
  }
  if (elapsed > MAX_SHIFT_SESSION_AGE_MS) {
    return { ok: false, reason: "Sesi shift sudah kedaluwarsa." };
  }

  if (usedSessionNonces.size > 1000) {
    for (const [n, ts] of usedSessionNonces.entries()) {
      if (nowMs - ts > MAX_SHIFT_SESSION_AGE_MS) {
        usedSessionNonces.delete(n);
      }
    }
  }
  if (usedSessionNonces.has(parsed.n)) {
    return { ok: false, reason: "Skor untuk sesi shift ini sudah dikirim." };
  }

  return { ok: true, nonce: parsed.n };
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  return realIp || "local";
}

function checkRateLimit(ip: string, nowMs: number): boolean {
  if (ipTimestamps.size > 500) {
    for (const [key, list] of ipTimestamps.entries()) {
      const active = list.filter((ts) => nowMs - ts < RATE_WINDOW_MS);
      if (active.length === 0) ipTimestamps.delete(key);
      else ipTimestamps.set(key, active);
    }
  }

  const prev = ipTimestamps.get(ip) ?? [];
  const active = prev.filter((ts) => nowMs - ts < RATE_WINDOW_MS);
  if (active.length >= RATE_MAX_REQUESTS_PER_WINDOW) {
    ipTimestamps.set(ip, active);
    return false;
  }
  active.push(nowMs);
  ipTimestamps.set(ip, active);
  return true;
}

function isDuplicateConsecutiveSubmission(
  fingerprint: string,
  nowMs: number,
): boolean {
  if (recentFingerprints.size > 500) {
    for (const [k, ts] of recentFingerprints.entries()) {
      if (nowMs - ts >= DUPLICATE_WINDOW_MS) {
        recentFingerprints.delete(k);
      }
    }
  }
  const lastTs = recentFingerprints.get(fingerprint);
  if (lastTs !== undefined && nowMs - lastTs < DUPLICATE_WINDOW_MS) {
    return true;
  }
  recentFingerprints.set(fingerprint, nowMs);
  return false;
}

function sanitizePlayerName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length < 1 || cleaned.length > 20) {
    return null;
  }
  return cleaned;
}

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

function isNonNegativeInt(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    Number.isFinite(value) &&
    value >= 0
  );
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const roleParam = searchParams.get("role") ?? "kasir";
  const diffParam = searchParams.get("difficulty") ?? "sedang";
  const lenParam = searchParams.get("length") ?? "pendek";
  const wantSession = searchParams.get("session") === "1";

  if (
    !isOneOf<RoleId>(roleParam, ROLE_IDS) ||
    !isOneOf<DifficultyId>(diffParam, DIFFICULTY_IDS) ||
    !isOneOf<ShiftLengthId>(lenParam, SHIFT_LENGTH_IDS)
  ) {
    return NextResponse.json(
      { error: "Filter role, difficulty, atau length tidak valid." },
      { status: 400 },
    );
  }

  if (wantSession) {
    const secret = getSigningSecret();
    if (!secret) {
      return NextResponse.json({ configured: false, token: null });
    }
    return NextResponse.json({
      configured: true,
      token: issueShiftSessionToken(roleParam, diffParam, lenParam, secret),
    });
  }

  const supabase = createServiceRoleSupabaseClient();
  if (!supabase) {
    return NextResponse.json({
      configured: false,
      scores: [] satisfies ScoreRecordDto[],
    });
  }

  const { data, error } = await supabase
    .from("scores")
    .select(
      "id, player_name, character_id, role, difficulty, shift_length, score, served, mistakes, created_at",
    )
    .eq("role", roleParam)
    .eq("difficulty", diffParam)
    .eq("shift_length", lenParam)
    .order("score", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(20);

  if (error) {
    return NextResponse.json({
      configured: false,
      scores: [] satisfies ScoreRecordDto[],
    });
  }

  return NextResponse.json({
    configured: true,
    scores: (data ?? []) as ScoreRecordDto[],
  });
}

export async function POST(req: NextRequest) {
  const nowMs = Date.now();
  const ip = getClientIp(req);

  if (!checkRateLimit(ip, nowMs)) {
    return NextResponse.json(
      { error: "Terlalu banyak pengiriman skor. Coba lagi sebentar." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Payload JSON tidak valid." },
      { status: 400 },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Data skor tidak lengkap." },
      { status: 400 },
    );
  }

  const payload = body as Record<string, unknown>;
  const playerName = sanitizePlayerName(payload.player_name);
  const characterId = payload.character_id;
  const role = payload.role;
  const difficulty = payload.difficulty;
  const shiftLength = payload.shift_length;
  const score = payload.score;
  const served = payload.served;
  const mistakes = payload.mistakes;

  if (!playerName) {
    return NextResponse.json(
      { error: "Nama pemain wajib 1–20 karakter." },
      { status: 400 },
    );
  }

  if (
    !isOneOf<CharacterId>(characterId, CHARACTER_IDS) ||
    !isOneOf<RoleId>(role, ROLE_IDS) ||
    !isOneOf<DifficultyId>(difficulty, DIFFICULTY_IDS) ||
    !isOneOf<ShiftLengthId>(shiftLength, SHIFT_LENGTH_IDS) ||
    !isNonNegativeInt(score) ||
    !isNonNegativeInt(served) ||
    !isNonNegativeInt(mistakes)
  ) {
    return NextResponse.json(
      { error: "Field skor atau konfigurasi shift tidak valid." },
      { status: 400 },
    );
  }

  const bounds = computeMaxPlausibleMetrics(role, difficulty, shiftLength);
  if (
    score > bounds.maxScore ||
    score > SCORING_BALANCE.maxPossibleScoreHardCap ||
    served > bounds.maxServed ||
    mistakes > MAX_PLAUSIBLE_MISTAKES
  ) {
    return NextResponse.json(
      { error: "Skor atau metrik melebihi batas kewajaran shift." },
      { status: 422 },
    );
  }

  const fingerprint = `${ip}|${playerName.toLowerCase()}|${role}|${difficulty}|${shiftLength}|${score}|${served}|${mistakes}`;
  if (isDuplicateConsecutiveSubmission(fingerprint, nowMs)) {
    return NextResponse.json(
      { error: "Skor yang sama baru saja dikirim." },
      { status: 409 },
    );
  }

  const supabase = createServiceRoleSupabaseClient();
  const signingSecret = getSigningSecret();
  if (!supabase || !signingSecret) {
    return NextResponse.json({
      configured: false,
      savedToSupabase: false,
      entry: {
        id: `local-${nowMs}`,
        player_name: playerName,
        character_id: characterId,
        role,
        difficulty,
        shift_length: shiftLength,
        score,
        served,
        mistakes,
        created_at: new Date(nowMs).toISOString(),
      } satisfies ScoreRecordDto,
    });
  }

  // 1. Verifikasi token sesi shift bertanda tangan HMAC (mencegah POST langsung tanpa bermain)
  const tokenCheck = verifyShiftSessionToken(
    payload.shift_token,
    role,
    difficulty,
    shiftLength,
    signingSecret,
    nowMs,
  );
  if (!tokenCheck.ok) {
    return NextResponse.json({ error: tokenCheck.reason }, { status: 403 });
  }

  // 2. Pembatas laju & anti-duplikat berbasis database Supabase (konsisten lintas instance Vercel)
  const cooldownSinceIso = new Date(nowMs - DB_PLAYER_COOLDOWN_MS).toISOString();
  const { data: recentPlayerRows } = await supabase
    .from("scores")
    .select("id")
    .ilike("player_name", playerName)
    .gte("created_at", cooldownSinceIso)
    .limit(1);

  if (recentPlayerRows && recentPlayerRows.length > 0) {
    return NextResponse.json(
      { error: "Tunggu 30 detik sebelum mengirim skor lagi dengan nama ini." },
      { status: 429 },
    );
  }

  const dupSinceIso = new Date(nowMs - DB_DUPLICATE_WINDOW_MS).toISOString();
  const { data: dupRows } = await supabase
    .from("scores")
    .select("id")
    .ilike("player_name", playerName)
    .eq("role", role)
    .eq("difficulty", difficulty)
    .eq("shift_length", shiftLength)
    .eq("score", score)
    .eq("served", served)
    .eq("mistakes", mistakes)
    .gte("created_at", dupSinceIso)
    .limit(1);

  if (dupRows && dupRows.length > 0) {
    return NextResponse.json(
      { error: "Skor identik sudah tercatat di papan peringkat." },
      { status: 409 },
    );
  }

  const burstSinceIso = new Date(nowMs - RATE_WINDOW_MS).toISOString();
  const { count: globalBurstCount } = await supabase
    .from("scores")
    .select("id", { count: "exact", head: true })
    .gte("created_at", burstSinceIso);

  if (
    typeof globalBurstCount === "number" &&
    globalBurstCount >= DB_GLOBAL_BURST_LIMIT_PER_MIN
  ) {
    return NextResponse.json(
      { error: "Server papan peringkat sedang sibuk. Coba sesaat lagi." },
      { status: 429 },
    );
  }

  const { data, error } = await supabase
    .from("scores")
    .insert({
      player_name: playerName,
      character_id: characterId,
      role,
      difficulty,
      shift_length: shiftLength,
      score,
      served,
      mistakes,
    })
    .select(
      "id, player_name, character_id, role, difficulty, shift_length, score, served, mistakes, created_at",
    )
    .single();

  if (error || !data) {
    return NextResponse.json({
      configured: false,
      savedToSupabase: false,
      entry: {
        id: `local-${nowMs}`,
        player_name: playerName,
        character_id: characterId,
        role,
        difficulty,
        shift_length: shiftLength,
        score,
        served,
        mistakes,
        created_at: new Date(nowMs).toISOString(),
      } satisfies ScoreRecordDto,
    });
  }

  usedSessionNonces.set(tokenCheck.nonce, nowMs);

  return NextResponse.json(
    {
      configured: true,
      savedToSupabase: true,
      entry: data as ScoreRecordDto,
    },
    { status: 201 },
  );
}
