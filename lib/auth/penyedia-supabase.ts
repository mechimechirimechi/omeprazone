/**
 * Penyedia akun berbasis Supabase Auth (khusus server).
 * Username dipetakan ke email sintetis `<username>@users.omeprazone.invalid` yang tidak pernah ditampilkan.
 * Semua panggilan memakai service role di server; kunci tidak pernah dikirim ke browser.
 * Tidak pernah mencatat password, hash, atau token ke log.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SimpananKampanye } from "@/lib/game/kampanye";
import type { ProgresResep } from "@/lib/game/resep-progress";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { emailSintetis } from "./aturan";
import type {
  AksiAudit,
  BarisAkunAdmin,
  BarisAudit,
  BarisSkor,
  BarisSkorAdmin,
  FilterSkorAdmin,
  HasilSimpanSkor,
  LayananAkun,
  PenyediaAdmin,
  PenyediaAuth,
  PenyimpanBatasLaju,
  PenyimpanSkor,
  SesiToken,
  SkorBaru,
} from "./penyedia";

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

  async usernameAda(username: string) {
    const { data, error } = await klien().from("profiles").select("id").eq("username_lower", username).limit(1);
    if (error) throw new Error("profil tidak tersedia");
    return Boolean(data && data.length > 0);
  }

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

  async muatKampanye(userId: string) {
    const { data, error } = await klien()
      .from("campaign_saves")
      .select("data, auto_save, updated_at")
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return null;
    const d = data as { data?: unknown; auto_save?: boolean; updated_at?: string };
    return { data: d.data ?? null, autoSimpan: d.auto_save === true, diperbarui: String(d.updated_at ?? "") };
  }

  async simpanKampanye(userId: string, data: SimpananKampanye | null, autoSimpan: boolean) {
    const diperbarui = new Date().toISOString();
    const { error } = await klien()
      .from("campaign_saves")
      .upsert({ user_id: userId, data, auto_save: autoSimpan, updated_at: diperbarui }, { onConflict: "user_id" });
    return error ? null : diperbarui;
  }

  async hapusAkun(userId: string) {
    // profiles, player_progress, admin_users, campaign_saves ikut terhapus (on delete cascade di migrasi 0002/0003/0005).
    const { error } = await klien().auth.admin.deleteUser(userId);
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

  async hapusMilik(userId: string) {
    const { error } = await klien().from("scores").delete().eq("user_id", userId);
    return !error;
  }
}

/** Blokir akun Supabase Auth selama ~100 tahun (login & penyegaran token ditolak). */
const DURASI_BLOKIR = "876000h";

/** Escape karakter wildcard LIKE (username hanya [a-z0-9_], tapi `_` adalah wildcard). */
function polaLike(q: string): string {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

async function petaUsername(c: SupabaseClient, ids: string[]): Promise<Map<string, string>> {
  const peta = new Map<string, string>();
  if (ids.length === 0) return peta;
  const { data } = await c.from("profiles").select("id, username").in("id", ids);
  for (const r of (data ?? []) as { id: string; username: string }[]) peta.set(r.id, r.username);
  return peta;
}

class AdminSupabase implements PenyediaAdmin {
  async adalahAdmin(userId: string) {
    // Gagal-tertutup: galat apa pun = bukan admin.
    const { data, error } = await klien().from("admin_users").select("user_id").eq("user_id", userId).limit(1);
    return !error && Array.isArray(data) && data.length === 1;
  }

  async diblokir(userId: string) {
    const { data, error } = await klien().from("profiles").select("blocked_at").eq("id", userId).maybeSingle();
    if (error) {
      // Migrasi 0003 belum dijalankan (kolom belum ada): belum ada akun yang bisa diblokir, login tetap berjalan.
      if ((error as { code?: string }).code === "42703") return false;
      throw new Error("status blokir tidak tersedia");
    }
    return Boolean((data as { blocked_at?: string | null } | null)?.blocked_at);
  }

  async ringkasan() {
    const c = klien();
    const sejak = new Date(Date.now() - 24 * 3600_000).toISOString();
    const hitung = async (q: PromiseLike<{ count: number | null; error: unknown }>) => {
      const r = await q;
      if (r.error) throw new Error("ringkasan tidak tersedia");
      return r.count ?? 0;
    };
    const [akun, akunDiblokir, skor, skor24Jam] = await Promise.all([
      hitung(c.from("profiles").select("id", { count: "exact", head: true })),
      hitung(c.from("profiles").select("id", { count: "exact", head: true }).not("blocked_at", "is", null)),
      hitung(c.from("scores").select("id", { count: "exact", head: true })),
      hitung(c.from("scores").select("id", { count: "exact", head: true }).gte("created_at", sejak)),
    ]);
    return { akun, akunDiblokir, skor, skor24Jam };
  }

  async daftarAkun(cari: string, halaman: number, batas: number) {
    const c = klien();
    let q = c
      .from("profiles")
      .select("id, username, created_at, blocked_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(halaman * batas, halaman * batas + batas - 1);
    if (cari) q = q.ilike("username_lower", polaLike(cari));
    const { data, count, error } = await q;
    if (error) throw new Error("daftar akun tidak tersedia");
    const rows = (data ?? []) as { id: string; username: string; created_at: string; blocked_at: string | null }[];
    const ids = rows.map((r) => r.id);
    const admin = new Set<string>();
    const jumlah = new Map<string, number>();
    if (ids.length > 0) {
      const { data: a } = await c.from("admin_users").select("user_id").in("user_id", ids);
      for (const r of (a ?? []) as { user_id: string }[]) admin.add(r.user_id);
      const { data: sk } = await c.from("scores").select("user_id").in("user_id", ids).limit(5000);
      for (const r of (sk ?? []) as { user_id: string }[]) jumlah.set(r.user_id, (jumlah.get(r.user_id) ?? 0) + 1);
    }
    const baris: BarisAkunAdmin[] = rows.map((r) => ({
      id: r.id,
      username: r.username,
      created_at: r.created_at,
      diblokir: Boolean(r.blocked_at),
      admin: admin.has(r.id),
      jumlahSkor: jumlah.get(r.id) ?? 0,
    }));
    return { baris, total: count ?? baris.length };
  }

  async aturBlokir(userId: string, blokir: boolean) {
    const c = klien();
    const { data: ada } = await c.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (!ada || (await this.adalahAdmin(userId))) return false;
    const { error } = await c
      .from("profiles")
      .update({ blocked_at: blokir ? new Date().toISOString() : null })
      .eq("id", userId);
    if (error) return false;
    const { error: galatBan } = await c.auth.admin.updateUserById(userId, { ban_duration: blokir ? DURASI_BLOKIR : "none" });
    return !galatBan;
  }

  async gantiUsername(userId: string, usernameBaru: string) {
    const c = klien();
    const { data: ada } = await c.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (!ada || (await this.adalahAdmin(userId))) return "ditolak" as const;
    const { data: bentrok } = await c.from("profiles").select("id").eq("username_lower", usernameBaru).limit(1);
    if (bentrok && bentrok.length > 0) return "dipakai" as const;
    // Email sintetis dulu: bila gagal (mis. sudah dipakai), profil belum berubah.
    const { error: galatAuth } = await c.auth.admin.updateUserById(userId, {
      email: emailSintetis(usernameBaru),
      email_confirm: true,
      user_metadata: { username: usernameBaru },
    });
    if (galatAuth) return "gagal" as const;
    const { error } = await c
      .from("profiles")
      .update({ username: usernameBaru, username_lower: usernameBaru })
      .eq("id", userId);
    if (error) return error.code === "23505" ? ("dipakai" as const) : ("gagal" as const);
    await c.from("scores").update({ player_name: usernameBaru }).eq("user_id", userId);
    return "ok" as const;
  }

  async resetPassword(userId: string, passwordSementara: string) {
    const c = klien();
    const { data: ada } = await c.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (!ada || (await this.adalahAdmin(userId))) return "ditolak" as const;
    // Cabut semua sesi DULU (fungsi dari migrasi 0004); bila belum tersedia, password tidak diubah.
    const { error: galatCabut } = await c.rpc("omz_cabut_sesi", { p_user: userId });
    if (galatCabut) return "gagal" as const;
    const { error } = await c.auth.admin.updateUserById(userId, { password: passwordSementara });
    return error ? ("gagal" as const) : ("ok" as const);
  }

  async daftarSkor(f: FilterSkorAdmin) {
    const c = klien();
    let q = c.from("scores").select(`${KOLOM_SKOR}, user_id`, { count: "exact" });
    if (f.role) q = q.eq("role", f.role);
    if (f.difficulty) q = q.eq("difficulty", f.difficulty);
    if (f.shiftLength) q = q.eq("shift_length", f.shiftLength);
    q = f.urut === "tertinggi" ? q.order("score", { ascending: false }).order("created_at", { ascending: false }) : q.order("created_at", { ascending: false });
    const { data, count, error } = await q.range(f.halaman * f.batas, f.halaman * f.batas + f.batas - 1);
    if (error) throw new Error("daftar skor tidak tersedia");
    const rows = (data ?? []) as (BarisSkor & { user_id: string | null })[];
    const peta = await petaUsername(c, [...new Set(rows.map((r) => r.user_id).filter((x): x is string => Boolean(x)))]);
    const baris: BarisSkorAdmin[] = rows.map(({ user_id, ...r }) => ({ ...r, pemilik: user_id ? (peta.get(user_id) ?? null) : null }));
    return { baris, total: count ?? baris.length };
  }

  async hapusSkor(id: string) {
    const { data, error } = await klien().from("scores").delete().eq("id", id).select("id");
    return !error && Array.isArray(data) && data.length === 1;
  }

  async catatAudit(adminId: string, aksi: AksiAudit, target: string | null, detail: Record<string, string | number> = {}) {
    await klien().from("admin_audit_log").insert({ admin_id: adminId, aksi, target, detail });
  }

  async daftarAudit(batas: number) {
    const c = klien();
    const { data, error } = await c
      .from("admin_audit_log")
      .select("id, admin_id, aksi, target, created_at")
      .order("created_at", { ascending: false })
      .limit(batas);
    if (error) throw new Error("log audit tidak tersedia");
    const rows = (data ?? []) as { id: number; admin_id: string | null; aksi: AksiAudit; target: string | null; created_at: string }[];
    const peta = await petaUsername(c, [...new Set(rows.map((r) => r.admin_id).filter((x): x is string => Boolean(x)))]);
    return rows.map(
      (r): BarisAudit => ({ id: String(r.id), admin: r.admin_id ? (peta.get(r.admin_id) ?? null) : null, aksi: r.aksi, target: r.target, created_at: r.created_at }),
    );
  }
}

export function layananSupabase(): LayananAkun {
  return { auth: new AuthSupabase(), batas: new BatasSupabase(), skor: new SkorSupabase(), admin: new AdminSupabase() };
}
