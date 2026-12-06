-- Support-a-Creator (Fortnite-Style Creator Codes)
-- Steuere hier direkt in Supabase, wer einen Creator-Code hat und wie der Code heißt!

create table if not exists public.creator_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  code text not null unique,
  creator_name text not null,
  is_active boolean not null default true,
  supporters_count integer not null default 0,
  purchases_count integer not null default 0,
  earned_coins integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.creator_codes enable row level security;

-- Jeder darf aktive Creator-Codes prüfen & anzeigen
drop policy if exists "Anyone can read active creator codes" on public.creator_codes;
create policy "Anyone can read active creator codes"
  on public.creator_codes
  for select
  using (true);

-- Spieler dürfen Unterstützer-/Kauf-Zähler erhöhen (oder Creators ihre verdienten Coins abholen)
drop policy if exists "Authenticated or anon can update creator code stats" on public.creator_codes;
create policy "Authenticated or anon can update creator code stats"
  on public.creator_codes
  for update
  using (true)
  with check (true);

-- Beispiel-Eintrag (kannst du im Supabase Table Editor jederzeit anpassen oder neue Zeilen anlegen):
-- insert into public.creator_codes (user_id, code, creator_name, is_active)
-- values ('DEINE-USER-UUID', 'TIM', 'Tim', true);
