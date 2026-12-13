-- Pemeriksaan manual RLS OmepraZone untuk Supabase LOKAL (supabase start) atau proyek staging.
-- JANGAN jalankan di produksi. Setiap blok harus menghasilkan "ok" atau galat "permission denied".
begin;

-- 1. RLS aktif di semua tabel public
select relname, relrowsecurity from pg_class
where relnamespace = 'public'::regnamespace and relkind = 'r';

-- 2. anon tidak bisa membaca profil/progres/batas laju
set local role anon;
select 'harus gagal' from public.profiles limit 1;          -- permission denied
rollback;

begin;
set local role anon;
select player_name, score from public.scores limit 5;       -- ok (baca publik)
select user_id from public.scores limit 1;                  -- permission denied (kolom privat)
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true);
select count(*) as harus_0 from public.profiles;            -- 0 (bukan pemilik)
insert into public.scores (player_name, character_id, role, difficulty, shift_length, score)
  values ('x', 'susi', 'kasir', 'mudah', 'pendek', 1);      -- permission denied
rollback;

begin;
set local role authenticated;
select public.omz_batas_laju('k', 60, 5, true);             -- permission denied
rollback;

-- 3. Mode admin (setelah 0003): klien tidak bisa membaca/menulis peran admin, log, atau status blokir
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true);
select * from public.admin_users limit 1;                   -- permission denied
rollback;

begin;
set local role authenticated;
insert into public.admin_users (user_id) values ('00000000-0000-0000-0000-000000000000');  -- permission denied
rollback;

begin;
set local role anon;
select * from public.admin_audit_log limit 1;               -- permission denied
rollback;

begin;
set local role authenticated;
select public.omz_is_admin('00000000-0000-0000-0000-000000000000');  -- permission denied
rollback;

begin;
set local role authenticated;
update public.profiles set blocked_at = null;               -- permission denied
rollback;


-- 4. Simpanan kampanye 7 hari (setelah 0005): klien hanya membaca barisnya sendiri, tidak bisa menulis
begin;
set local role anon;
select * from public.campaign_saves limit 1;                -- permission denied
rollback;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000000', true);
insert into public.campaign_saves (user_id) values ('00000000-0000-0000-0000-000000000000');  -- permission denied
rollback;
