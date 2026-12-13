-- OmepraZone — D-51: simpanan kampanye "7 Hari di Apotek" per akun.
-- JALANKAN MANUAL lewat Supabase SQL Editor (lihat README). Idempoten (aman dijalankan ulang).
-- Butuh 0002 (auth.users & pola RLS yang sama). Tidak mengubah tabel lain.

create table if not exists public.campaign_saves (
  user_id uuid primary key references auth.users (id) on delete cascade,
  -- Simpanan kampanye yang sudah dinormalisasi server ({versi, tingkatDasar, riwayat[]}); null = belum ada kampanye.
  data jsonb check (data is null or pg_column_size(data) <= 4096),
  -- Preferensi simpan otomatis tiap hari selesai.
  auto_save boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.campaign_saves enable row level security;

-- Klien hanya boleh membaca barisnya sendiri; penulisan selalu lewat server (service_role).
revoke all on table public.campaign_saves from anon, authenticated;
grant select on table public.campaign_saves to authenticated;
grant all on table public.campaign_saves to service_role;

drop policy if exists "pemilik membaca simpanan kampanye" on public.campaign_saves;
create policy "pemilik membaca simpanan kampanye" on public.campaign_saves
  for select to authenticated using (user_id = (select auth.uid()));
