-- OmepraZone — Fase F: akun username+password, progres pemain, skor terikat akun, batas laju.
-- JALANKAN MANUAL lewat Supabase SQL Editor (lihat README). Jangan dijalankan otomatis di produksi.
-- Idempoten sejauh mungkin (if not exists / or replace / drop policy if exists).

-- 1. Profil: satu baris per akun Supabase Auth. Username disimpan apa adanya + versi huruf kecil (unik).
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null check (username ~ '^[a-z0-9_]{3,20}$'),
  username_lower text not null check (username_lower = lower(username)),
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_username_lower_key on public.profiles (username_lower);

-- 2. Progres pemain (buku resep): hanya pemilik yang boleh membaca; penulisan lewat server.
create table if not exists public.player_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  unlocked_recipes text[] not null default '{}' check (cardinality(unlocked_recipes) <= 64),
  achievements text[] not null default '{}' check (cardinality(achievements) <= 32),
  counters jsonb not null default '{}'::jsonb check (pg_column_size(counters) <= 2048),
  updated_at timestamptz not null default now()
);

-- 3. Skor: terikat akun + nonce token shift sekali pakai.
alter table public.scores add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.scores add column if not exists shift_nonce text check (shift_nonce is null or char_length(shift_nonce) <= 64);
create unique index if not exists scores_shift_nonce_key on public.scores (shift_nonce) where shift_nonce is not null;
create index if not exists scores_user_created_idx on public.scores (user_id, created_at desc);

-- 4. Batas laju bersama (bukan memori serverless). Kunci sudah di-hash oleh server (tanpa IP/username mentah).
create table if not exists public.auth_rate_limits (
  kunci text primary key check (char_length(kunci) <= 128),
  jendela_mulai timestamptz not null,
  jumlah integer not null default 0
);
create index if not exists auth_rate_limits_mulai_idx on public.auth_rate_limits (jendela_mulai);

-- Mengembalikan detik tunggu (0 = boleh). p_tambah=true mencatat percobaan; false hanya memeriksa.
create or replace function public.omz_batas_laju(p_kunci text, p_jendela_detik integer, p_maks integer, p_tambah boolean)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_baris public.auth_rate_limits%rowtype;
  v_lebih boolean;
begin
  if p_kunci is null or char_length(p_kunci) > 128 or p_jendela_detik <= 0 or p_maks <= 0 then
    raise exception 'argumen batas laju tidak valid';
  end if;

  -- Bersihkan entri basi sesekali (murah, berindeks).
  if random() < 0.02 then
    delete from public.auth_rate_limits where jendela_mulai < v_now - interval '1 day';
  end if;

  insert into public.auth_rate_limits as t (kunci, jendela_mulai, jumlah)
  values (p_kunci, v_now, 0)
  on conflict (kunci) do update
    set jendela_mulai = case when t.jendela_mulai <= v_now - make_interval(secs => p_jendela_detik)
                             then v_now else t.jendela_mulai end,
        jumlah = case when t.jendela_mulai <= v_now - make_interval(secs => p_jendela_detik)
                      then 0 else t.jumlah end
  returning * into v_baris;

  if p_tambah then
    update public.auth_rate_limits set jumlah = jumlah + 1 where kunci = p_kunci returning * into v_baris;
    v_lebih := v_baris.jumlah > p_maks;
  else
    v_lebih := v_baris.jumlah >= p_maks;
  end if;

  if not v_lebih then
    return 0;
  end if;
  return greatest(1, ceil(extract(epoch from (v_baris.jendela_mulai + make_interval(secs => p_jendela_detik) - v_now)))::integer);
end;
$$;

create or replace function public.omz_reset_batas_laju(p_kunci text)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  delete from public.auth_rate_limits where kunci = p_kunci;
$$;

-- 5. Hak akses: fungsi batas laju hanya untuk service_role (server).
revoke all on function public.omz_batas_laju(text, integer, integer, boolean) from public, anon, authenticated;
revoke all on function public.omz_reset_batas_laju(text) from public, anon, authenticated;
grant execute on function public.omz_batas_laju(text, integer, integer, boolean) to service_role;
grant execute on function public.omz_reset_batas_laju(text) to service_role;

-- 6. RLS di SEMUA tabel.
alter table public.profiles enable row level security;
alter table public.player_progress enable row level security;
alter table public.auth_rate_limits enable row level security;
alter table public.scores enable row level security;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.player_progress from anon, authenticated;
revoke all on table public.auth_rate_limits from anon, authenticated;
grant select on table public.profiles to authenticated;
grant select on table public.player_progress to authenticated;
grant all on table public.profiles, public.player_progress, public.auth_rate_limits to service_role;

drop policy if exists "pemilik membaca profil" on public.profiles;
create policy "pemilik membaca profil" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "pemilik membaca progres" on public.player_progress;
create policy "pemilik membaca progres" on public.player_progress
  for select to authenticated using (user_id = (select auth.uid()));

-- auth_rate_limits: tanpa policy untuk anon/authenticated → tidak bisa dibaca/ditulis sama sekali kecuali service_role.

-- scores: baca publik tetap ada (0001). Sembunyikan user_id & shift_nonce dari klien publik dengan hak kolom.
revoke select on table public.scores from anon, authenticated;
grant select (id, player_name, character_id, role, difficulty, shift_length, score, served, mistakes, created_at)
  on table public.scores to anon, authenticated;
-- Tanpa policy insert/update/delete untuk anon/authenticated: hanya server (service_role) yang menulis skor.
