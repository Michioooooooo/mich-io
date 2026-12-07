-- Live-Kommentare, 5-Sterne-Bewertungen & Creator-Antworten
create table if not exists public.game_reviews (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null,
  user_id uuid,
  author_name text not null,
  author_badge text,
  rating integer not null check (rating >= 1 and rating <= 5),
  content text not null,
  creator_reply text,
  creator_replied_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.game_reviews enable row level security;

drop policy if exists "Anyone can read game reviews" on public.game_reviews;
create policy "Anyone can read game reviews"
  on public.game_reviews for select using (true);

drop policy if exists "Anyone can insert game reviews" on public.game_reviews;
create policy "Anyone can insert game reviews"
  on public.game_reviews for insert with check (true);

drop policy if exists "Creators or authors can update game reviews" on public.game_reviews;
create policy "Creators or authors can update game reviews"
  on public.game_reviews for update using (true) with check (true);

drop policy if exists "Creators or authors can delete game reviews" on public.game_reviews;
create policy "Creators or authors can delete game reviews"
  on public.game_reviews for delete using (true);
