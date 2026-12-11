create table public.scores (
  id uuid primary key default gen_random_uuid(),
  player_name text not null check (char_length(player_name) between 1 and 20),
  character_id text not null,
  role text not null check (role in ('kasir','gudang','rawat_inap','vas','packing')),
  difficulty text not null check (difficulty in ('mudah','sedang','sulit')),
  shift_length text not null check (shift_length in ('pendek','sedang','penuh')),
  score integer not null check (score between 0 and 1000000),
  served integer not null default 0 check (served >= 0),
  mistakes integer not null default 0 check (mistakes >= 0),
  created_at timestamptz not null default now()
);
create index on public.scores (role, difficulty, shift_length, score desc);
alter table public.scores enable row level security;
create policy "public read scores" on public.scores for select using (true);
grant usage on schema public to anon, authenticated, service_role;
grant select on table public.scores to anon, authenticated, service_role;
grant all on table public.scores to service_role;
-- Tanpa policy insert/update/delete untuk anon: hanya service_role (server) yang bisa menulis.
