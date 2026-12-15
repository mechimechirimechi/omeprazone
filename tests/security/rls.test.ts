/**
 * RLS & hak akses migrasi Supabase, diuji pada Postgres sungguhan di proses (PGlite).
 * Skema `auth` Supabase diganti stub minimal (auth.users, auth.uid() dari klaim JWT), peran anon/authenticated/service_role dibuat lokal.
 * Skrip SQL yang sama untuk diuji manual di Supabase lokal ada di `supabase/tests/rls_check.sql`.
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
let db: PGlite;

async function sebagai(peran: "anon" | "authenticated" | "service_role", uid: string | null, sql: string) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${peran};`);
  try {
    return await db.query(sql);
  } finally {
    await db.exec("reset role;");
  }
}

async function ditolak(peran: "anon" | "authenticated", uid: string | null, sql: string): Promise<boolean> {
  try {
    await sebagai(peran, uid, sql);
    return false;
  } catch {
    return true;
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `);
  for (const f of ["0001_scores.sql", "0002_auth_progress.sql", "0003_admin.sql"]) {
    await db.exec(readFileSync(`supabase/migrations/${f}`, "utf8"));
  }
  // Migrasi harus idempoten (aman dijalankan ulang).
  await db.exec(readFileSync("supabase/migrations/0002_auth_progress.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/0003_admin.sql", "utf8"));
  // 0005 (simpanan kampanye) hanya bergantung pada auth.users; dijalankan dua kali untuk uji idempoten.
  await db.exec(readFileSync("supabase/migrations/0005_kampanye.sql", "utf8"));
  await db.exec(readFileSync("supabase/migrations/0005_kampanye.sql", "utf8"));
  await db.exec(`
    insert into auth.users values ('${A}'), ('${B}');
    insert into public.profiles (id, username, username_lower) values ('${A}', 'alfa', 'alfa'), ('${B}', 'beta', 'beta');
    insert into public.player_progress (user_id, achievements) values ('${A}', '{lab_pemula}'), ('${B}', '{}');
    insert into public.scores (player_name, character_id, role, difficulty, shift_length, score, user_id, shift_nonce)
      values ('alfa', 'susi', 'kasir', 'mudah', 'pendek', 10, '${A}', 'nonce-a');
    insert into public.admin_users (user_id, catatan) values ('${A}', 'uji');
    insert into public.admin_audit_log (admin_id, aksi, target) values ('${A}', 'masuk_admin', null);
    insert into public.campaign_saves (user_id, data, auto_save)
      values ('${A}', '{"versi":1,"tingkatDasar":"mudah","riwayat":[]}', true), ('${B}', null, false);
  `);
}, 60_000);

afterAll(async () => {
  await db?.close();
});

describe("RLS aktif di semua tabel public", () => {
  it("relrowsecurity = true untuk scores, profiles, player_progress, auth_rate_limits", async () => {
    const r = await db.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname",
    );
    expect(r.rows.length).toBeGreaterThanOrEqual(4);
    for (const row of r.rows) expect(row, row.relname).toMatchObject({ relrowsecurity: true });
  });
});

describe("profiles & player_progress: hanya pemilik", () => {
  it("authenticated hanya melihat barisnya sendiri", async () => {
    expect((await sebagai("authenticated", A, "select username from public.profiles")).rows).toEqual([{ username: "alfa" }]);
    expect((await sebagai("authenticated", B, "select user_id from public.player_progress")).rows).toEqual([{ user_id: B }]);
  });
  it("anon tidak bisa membaca sama sekali", async () => {
    expect(await ditolak("anon", null, "select * from public.profiles")).toBe(true);
    expect(await ditolak("anon", null, "select * from public.player_progress")).toBe(true);
  });
  it("klien tidak bisa menulis (penulisan hanya lewat server)", async () => {
    expect(await ditolak("authenticated", A, `update public.player_progress set achievements = '{racik_5}' where user_id = '${A}'`)).toBe(true);
    expect(await ditolak("authenticated", A, `insert into public.profiles values ('${A}', 'baru', 'baru')`)).toBe(true);
    expect(await ditolak("authenticated", A, `delete from public.profiles where id = '${B}'`)).toBe(true);
  });
  it("username unik tanpa peka huruf & format dicek DB", async () => {
    await db.exec("insert into auth.users values ('33333333-3333-4333-8333-333333333333')");
    await expect(db.exec(`insert into public.profiles values ('33333333-3333-4333-8333-333333333333', 'alfa', 'alfa')`)).rejects.toThrow(/unique|duplicate/i);
    await expect(db.exec(`insert into public.profiles values ('33333333-3333-4333-8333-333333333333', 'Alfa!', 'alfa!')`)).rejects.toThrow();
  });
});

describe("scores: baca publik, tulis hanya server", () => {
  it("anon membaca kolom publik, tapi tidak user_id/shift_nonce", async () => {
    expect((await sebagai("anon", null, "select player_name, score from public.scores")).rows).toEqual([{ player_name: "alfa", score: 10 }]);
    expect(await ditolak("anon", null, "select user_id from public.scores")).toBe(true);
    expect(await ditolak("authenticated", A, "select shift_nonce from public.scores")).toBe(true);
  });
  it("anon/authenticated tidak bisa insert/update/delete", async () => {
    const ins = "insert into public.scores (player_name, character_id, role, difficulty, shift_length, score) values ('x','susi','kasir','mudah','pendek',1)";
    expect(await ditolak("anon", null, ins)).toBe(true);
    expect(await ditolak("authenticated", A, ins)).toBe(true);
    expect(await ditolak("authenticated", A, "update public.scores set score = 999999")).toBe(true);
    expect(await ditolak("authenticated", A, "delete from public.scores")).toBe(true);
  });
  it("nonce shift unik (satu shift = satu skor)", async () => {
    await expect(
      db.exec("insert into public.scores (player_name, character_id, role, difficulty, shift_length, score, shift_nonce) values ('alfa','susi','kasir','mudah','pendek',11,'nonce-a')"),
    ).rejects.toThrow();
  });
});

describe("batas laju di database", () => {
  it("fungsi & tabel tidak bisa dipakai klien", async () => {
    expect(await ditolak("anon", null, "select public.omz_batas_laju('k', 60, 5, true)")).toBe(true);
    expect(await ditolak("authenticated", A, "select public.omz_reset_batas_laju('k')")).toBe(true);
    expect(await ditolak("authenticated", A, "select * from public.auth_rate_limits")).toBe(true);
  });
  it("service_role: hitung, kunci setelah maks, periksa tanpa menambah, reset", async () => {
    const q = (tambah: boolean) => sebagai("service_role", null, `select public.omz_batas_laju('uji', 60, 2, ${tambah}) as w`);
    const w = async (t: boolean) => ((await q(t)).rows[0] as { w: number }).w;
    expect(await w(true)).toBe(0);
    expect(await w(false)).toBe(0);
    expect(await w(true)).toBe(0);
    expect(await w(false)).toBeGreaterThan(0);
    expect(await w(true)).toBeGreaterThan(0);
    await sebagai("service_role", null, "select public.omz_reset_batas_laju('uji')");
    expect(await w(true)).toBe(0);
  });
});

describe("mode admin: peran hanya di database, tak tersentuh klien", () => {
  it("anon & authenticated tidak bisa membaca admin_users / admin_audit_log (termasuk admin sendiri lewat klien)", async () => {
    expect(await ditolak("anon", null, "select * from public.admin_users")).toBe(true);
    expect(await ditolak("authenticated", A, "select * from public.admin_users")).toBe(true);
    expect(await ditolak("authenticated", B, "select * from public.admin_users")).toBe(true);
    expect(await ditolak("anon", null, "select * from public.admin_audit_log")).toBe(true);
    expect(await ditolak("authenticated", A, "select * from public.admin_audit_log")).toBe(true);
  });
  it("klien tidak bisa menjadikan dirinya admin atau memalsukan log", async () => {
    expect(await ditolak("authenticated", B, `insert into public.admin_users (user_id) values ('${B}')`)).toBe(true);
    expect(await ditolak("anon", null, `insert into public.admin_users (user_id) values ('${B}')`)).toBe(true);
    expect(await ditolak("authenticated", A, `delete from public.admin_users where user_id = '${A}'`)).toBe(true);
    expect(await ditolak("authenticated", B, "insert into public.admin_audit_log (aksi) values ('masuk_admin')")).toBe(true);
    expect(await ditolak("authenticated", A, "delete from public.admin_audit_log")).toBe(true);
  });
  it("fungsi omz_is_admin tidak bisa dipanggil klien", async () => {
    expect(await ditolak("anon", null, `select public.omz_is_admin('${A}')`)).toBe(true);
    expect(await ditolak("authenticated", A, `select public.omz_is_admin('${A}')`)).toBe(true);
  });
  it("klien tidak bisa membuka blokir akunnya sendiri (profiles.blocked_at)", async () => {
    expect(await ditolak("authenticated", B, `update public.profiles set blocked_at = null where id = '${B}'`)).toBe(true);
    const r = await sebagai("service_role", null, `select blocked_at from public.profiles where id = '${B}'`);
    expect(r.rows).toEqual([{ blocked_at: null }]);
  });
  it("service_role: cek peran & log berjalan; aksi log dibatasi daftar", async () => {
    const r = await sebagai("service_role", null, `select public.omz_is_admin('${A}') as a, public.omz_is_admin('${B}') as b`);
    expect(r.rows).toEqual([{ a: true, b: false }]);
    await sebagai("service_role", null, "insert into public.admin_audit_log (aksi, target) values ('hapus_skor', 'x')");
    await sebagai("service_role", null, `insert into public.admin_users (user_id) values ('${B}')`);
    await sebagai("service_role", null, `delete from public.admin_users where user_id = '${B}'`);
    await expect(sebagai("service_role", null, "insert into public.admin_audit_log (aksi) values ('hapus_semua')")).rejects.toThrow();
  });
  it("menghapus akun ikut menghapus baris admin (tidak ada admin yatim)", async () => {
    await db.exec(`insert into auth.users values ('55555555-5555-4555-8555-555555555555');
      insert into public.admin_users (user_id) values ('55555555-5555-4555-8555-555555555555');
      delete from auth.users where id = '55555555-5555-4555-8555-555555555555';`);
    const r = await db.query("select count(*)::int as n from public.admin_users where user_id = '55555555-5555-4555-8555-555555555555'");
    expect(r.rows).toEqual([{ n: 0 }]);
  });
});

describe("campaign_saves (simpanan kampanye 7 hari): hanya pemilik membaca, tulis lewat server", () => {
  it("authenticated hanya melihat simpanannya sendiri; anon ditolak", async () => {
    expect((await sebagai("authenticated", A, "select user_id, auto_save from public.campaign_saves")).rows).toEqual([
      { user_id: A, auto_save: true },
    ]);
    expect((await sebagai("authenticated", B, "select user_id from public.campaign_saves")).rows).toEqual([{ user_id: B }]);
    expect(await ditolak("anon", null, "select * from public.campaign_saves")).toBe(true);
  });
  it("klien tidak bisa menulis atau menghapus simpanan (termasuk miliknya sendiri)", async () => {
    expect(await ditolak("authenticated", A, `update public.campaign_saves set data = null where user_id = '${A}'`)).toBe(true);
    expect(await ditolak("authenticated", B, `insert into public.campaign_saves (user_id) values ('${B}')`)).toBe(true);
    expect(await ditolak("authenticated", A, `delete from public.campaign_saves where user_id = '${B}'`)).toBe(true);
    expect(await ditolak("anon", null, `insert into public.campaign_saves (user_id) values ('${A}')`)).toBe(true);
  });
  it("service_role bisa upsert; data terlalu besar ditolak; hapus akun ikut menghapus simpanan", async () => {
    await sebagai("service_role", null, `insert into public.campaign_saves (user_id, data) values ('${B}', '{"versi":1}')
      on conflict (user_id) do update set data = excluded.data`);
    const besar = JSON.stringify({ isi: "x".repeat(6000) });
    await expect(sebagai("service_role", null, `update public.campaign_saves set data = '${besar}' where user_id = '${B}'`)).rejects.toThrow();
    await db.exec(`insert into auth.users values ('66666666-6666-4666-8666-666666666666');
      insert into public.campaign_saves (user_id) values ('66666666-6666-4666-8666-666666666666');
      delete from auth.users where id = '66666666-6666-4666-8666-666666666666';`);
    const r = await db.query("select count(*)::int as n from public.campaign_saves where user_id = '66666666-6666-4666-8666-666666666666'");
    expect(r.rows).toEqual([{ n: 0 }]);
  });
});
