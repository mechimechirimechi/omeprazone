-- OmepraZone — Mode admin: peran admin, blokir akun, log audit.
-- JALANKAN MANUAL lewat Supabase SQL Editor SETELAH 0001 dan 0002 (lihat README). Jangan dijalankan otomatis di produksi.
-- Idempoten (if not exists / or replace / drop policy if exists).
--
-- Prinsip keamanan:
-- * Peran admin HANYA disimpan di tabel public.admin_users, BUKAN di user_metadata (metadata bisa diubah pemilik akun sendiri).
-- * Tabel admin & log audit tidak bisa dibaca/ditulis anon/authenticated sama sekali; hanya service_role (server).
-- * Server memeriksa peran admin di database pada SETIAP permintaan admin.
-- * Tidak ada username/password admin di migrasi ini. Pemilik menjadikan akunnya admin sendiri (lihat README).

-- 1. Daftar admin: satu baris per akun admin.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  catatan text check (catatan is null or char_length(catatan) <= 200),
  created_at timestamptz not null default now()
);

-- 2. Status blokir akun (diubah hanya oleh server atas perintah admin).
alter table public.profiles add column if not exists blocked_at timestamptz;

-- 3. Log audit aksi admin (tidak pernah memuat password, token, atau IP mentah).
create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users (id) on delete set null,
  aksi text not null check (aksi in ('masuk_admin', 'blokir_akun', 'buka_blokir_akun', 'hapus_skor')),
  target text check (target is null or char_length(target) <= 64),
  detail jsonb not null default '{}'::jsonb check (pg_column_size(detail) <= 1024),
  created_at timestamptz not null default now()
);
create index if not exists admin_audit_log_created_idx on public.admin_audit_log (created_at desc);

-- 4. Pemeriksa peran (dipakai server dan policy). security definer agar tidak bergantung pada hak tabel pemanggil.
create or replace function public.omz_is_admin(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.admin_users where user_id = p_user);
$$;
revoke all on function public.omz_is_admin(uuid) from public, anon, authenticated;
grant execute on function public.omz_is_admin(uuid) to service_role;

-- 5. RLS & hak akses: hanya service_role.
alter table public.admin_users enable row level security;
alter table public.admin_audit_log enable row level security;
revoke all on table public.admin_users from public, anon, authenticated;
revoke all on table public.admin_audit_log from public, anon, authenticated;
grant all on table public.admin_users, public.admin_audit_log to service_role;
-- Tanpa policy untuk anon/authenticated → tidak bisa dibaca/ditulis sama sekali dari klien.

-- profiles: pemilik tetap hanya bisa SELECT (0002); kolom blocked_at tidak bisa diubah klien karena klien tidak punya hak UPDATE.
