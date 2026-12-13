-- OmepraZone 0004: admin lanjutan (ganti username, reset password, ekspor CSV).
-- Aman dijalankan ulang (idempoten). Jalankan SETELAH 0002 dan 0003, lewat SQL Editor Supabase.
--
-- 1. Aksi baru di log audit.
alter table public.admin_audit_log drop constraint if exists admin_audit_log_aksi_check;
alter table public.admin_audit_log add constraint admin_audit_log_aksi_check
  check (aksi in (
    'masuk_admin', 'blokir_akun', 'buka_blokir_akun', 'hapus_skor',
    'ganti_username', 'reset_password', 'ekspor_csv'
  ));

-- 2. Cabut semua sesi satu akun (dipakai saat admin mereset password pemain).
--    security definer: skema auth tidak terbuka untuk PostgREST; hanya service_role yang boleh memanggil.
create or replace function public.omz_cabut_sesi(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from auth.refresh_tokens where user_id = p_user::text;
  delete from auth.sessions where user_id = p_user;
end;
$$;
revoke all on function public.omz_cabut_sesi(uuid) from public, anon, authenticated;
grant execute on function public.omz_cabut_sesi(uuid) to service_role;
