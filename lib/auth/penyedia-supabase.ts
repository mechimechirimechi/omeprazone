/**
 * Penyedia akun berbasis Supabase Auth (khusus server).
 * Username dipetakan ke email sintetis `<username>@users.omeprazone.invalid` yang tidak pernah ditampilkan.
 * Semua panggilan memakai service role di server; kunci tidak pernah dikirim ke browser.
 * Tidak pernah mencatat password, hash, atau token ke log.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProgresResep } from "@/lib/game/resep-progress";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { emailSintetis } from "./aturan";
import type { BarisSkor, HasilSimpanSkor, LayananAkun, PenyediaAuth, PenyimpanBatasLaju, PenyimpanSkor, SesiToken, SkorBaru } from "./penyedia";

function klien(): SupabaseClient {
  const c = createServiceRoleSupabaseClient();
  if (!c) throw new Error("Supabase belum dikonfigurasi");
  return c;
}

function keSesi(s: { access_token: string; refresh_token: string; expires_in?: number; user?: { id: string } | null } | null): SesiToken | null {
  if (!s?.access_token || !s.refresh_token || !s.user?.id) return null;
  return {
    akses: s.access_token,
    segar: s.refresh_token,
    aksesBerlakuDetik: Math.max(60, Math.min(24 * 3600, s.expires_in ?? 3600)),
    userId: s.user.id,
  };
}

class AuthSupabase implements PenyediaAuth {
  readonly nama = "supabase" as const;

  async daftar(username: string, password: string) {
    const db = klien();
    const { data: ada } = await db.from("profiles").select("id").eq("username_lower", username).limit(1);
    if (ada && ada.length > 0) return { ok: false as const, alasan: "username_dipakai" as const };

    const { data, error } = await db.auth.admin.createUser({
      email: emailSintetis(username),
      password,
      email_confirm: true,
      user_metadata: { username },
    });
    if (error || !data.user) {
      const kode = (error as { code?: string } | null)?.code;
      if (kode === "email_exists" || kode === "user_already_exists") {
        return { ok: false as const, alasan: "username_dipakai" as const };
      }
      return { ok: false as const, alasan: "gagal" as const };
    }
    const userId = data.user.id;
    const { error: galatProfil } = await db
      .from("profiles")
      .insert({ id: userId, username, username_lower: username });
    if (galatProfil) {
      await db.auth.admin.deleteUser(userId).catch(() => {});
      return {
        ok: false as const,
        alasan: galatProfil.code === "23505" ? ("username_dipakai" as const) : ("gagal" as const),
      };
    }
    return { ok: true as const, userId };
  }

  async masuk(username: string, password: string) {
    const { data, error } = await klien().auth.signInWithPassword({
      email: emailSintetis(username),
      password,
    });
    if (error) return null;
    return keSesi(data.session);
  }

  async pengguna(akses: string) {
    const { data, error } = await klien().auth.getUser(akses);
    if (error || !data.user) return null;
    return { userId: data.user.id };
  }

  async segarkan(segar: string) {
    const { data, error } = await klien().auth.refreshSession({ refresh_token: segar });
    if (error) return null;
    return keSesi(data.session);
  }

  async keluar(akses: string, cakupan: "lokal" | "global") {
    await klien()
      .auth.admin.signOut(akses, cakupan === "global" ? "global" : "local")
      .catch(() => {});
  }

  async gantiPassword(userId: string, passwordBaru: string) {
    const { error } = await klien().auth.admin.updateUserById(userId, { password: passwordBaru });
    return !error;
  }

  async usernameDari(userId: string) {
    const { data } = await klien().from("profiles").select("username").eq("id", userId).maybeSingle();
    return (data as { username?: string } | null)?.username ?? null;
  }

  async muatProgres(userId: string) {
    const { data, error } = await klien()
      .from("player_progress")
      .select("achievements, counters")
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return null;
    const d = data as { achievements?: unknown; counters?: Record<string, unknown> | null };
    return { versi: 1, pencapaian: d.achievements, ...(d.counters ?? {}) };
  }

  async simpanProgres(userId: string, progres: ProgresResep, resepTerbuka: readonly string[]) {
    const { error } = await klien().from("player_progress").upsert(
      {
        user_id: userId,
        achievements: progres.pencapaian,
        unlocked_recipes: resepTerbuka,
        counters: {
          jawabanBenarTotal: progres.jawabanBenarTotal,
          racikanTotal: progres.racikanTotal,
          tigaBintangTotal: progres.tigaBintangTotal,
        },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    return !error;
  }
}

class BatasSupabase implements PenyimpanBatasLaju {
  async periksa(kunci: string, jendelaDetik: number, maks: number, tambah: boolean) {
    const { data, error } = await klien().rpc("omz_batas_laju", {
      p_kunci: kunci,
      p_jendela_detik: jendelaDetik,
      p_maks: maks,
      p_tambah: tambah,
    });
    if (error || typeof data !== "number") throw new Error("batas laju tidak tersedia");
    return data;
  }

  async reset(kunci: string) {
    await klien().rpc("omz_reset_batas_laju", { p_kunci: kunci });
  }
}

const KOLOM_SKOR = "id, player_name, character_id, role, difficulty, shift_length, score, served, mistakes, created_at";
const JENDELA_DUPLIKAT_MS = 5 * 60_000;

class SkorSupabase implements PenyimpanSkor {
  async daftar(role: string, difficulty: string, shiftLength: string, batas: number) {
    const { data, error } = await klien()
      .from("scores")
      .select(KOLOM_SKOR)
      .eq("role", role)
      .eq("difficulty", difficulty)
      .eq("shift_length", shiftLength)
      .order("score", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(batas);
    return error ? null : ((data ?? []) as BarisSkor[]);
  }

  async simpan(s: SkorBaru): Promise<HasilSimpanSkor> {
    const c = klien();
    const sejak = new Date(Date.now() - JENDELA_DUPLIKAT_MS).toISOString();
    const { data: sama, error: galatCek } = await c
      .from("scores")
      .select("id")
      .eq("user_id", s.userId)
      .eq("role", s.role)
      .eq("difficulty", s.difficulty)
      .eq("shift_length", s.shiftLength)
      .eq("score", s.score)
      .eq("served", s.served)
      .eq("mistakes", s.mistakes)
      .gte("created_at", sejak)
      .limit(1);
    if (galatCek) return { ok: false, alasan: "gagal" };
    if (sama && sama.length > 0) return { ok: false, alasan: "duplikat" };
    const { data, error } = await c
      .from("scores")
      .insert({
        user_id: s.userId,
        player_name: s.username,
        character_id: s.characterId,
        role: s.role,
        difficulty: s.difficulty,
        shift_length: s.shiftLength,
        score: s.score,
        served: s.served,
        mistakes: s.mistakes,
        shift_nonce: s.shiftNonce,
      })
      .select(KOLOM_SKOR)
      .single();
    if (error?.code === "23505") return { ok: false, alasan: "duplikat" };
    if (error || !data) return { ok: false, alasan: "gagal" };
    return { ok: true, entry: data as BarisSkor };
  }
}

export function layananSupabase(): LayananAkun {
  return { auth: new AuthSupabase(), batas: new BatasSupabase(), skor: new SkorSupabase() };
}
