-- mich.io Complete Database, RLS & Storage Setup
-- Run this entire script once in your new Supabase project:
-- Dashboard -> SQL Editor -> New Query -> Paste & Run

-- ============================================================
-- 1. PROFILES
-- ============================================================
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique not null,
  display_name text,
  avatar_url text,
  banner_url text,
  bio text,
  website text,
  twitter_url text,
  github_url text,
  discord_url text,
  theme_bg_color text default '#0f172a',
  theme_accent_color text default '#fa5c5c',
  equipped_frame text,
  equipped_title text,
  is_pro boolean default false,
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_all" on public.profiles;
create policy "profiles_select_all" on public.profiles
  for select using (true);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin" on public.profiles
  for update using (
    auth.uid() = id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and lower(p.username) = 'timadmin'
    )
  );

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'username',
      split_part(new.email, '@', 1) || '_' || substr(new.id::text, 1, 4)
    ),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- 2. GAMES
-- ============================================================
create table if not exists public.games (
  id uuid default gen_random_uuid() primary key,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  slug text unique not null,
  tagline text,
  description text,
  genre text default 'Indie',
  tags text[] default '{}',
  cover_url text,
  screenshots text[] default '{}',
  is_published boolean default true,
  is_verified boolean default false,
  dev_status text default 'released',
  is_beta_locked boolean default false,
  beta_keys text[] default '{}',
  is_banned boolean default false,
  ban_reason text,
  banned_at timestamptz,
  warning_message text,
  is_downtime boolean default false,
  downtime_reason text,
  downtime_estimated_end timestamptz,
  pricing_type text default 'free',
  min_price numeric(10, 2) default 0.00,
  suggested_price numeric(10, 2) default 0.00,
  discount_percent integer default 0,
  release_at timestamptz,
  demo_during_coming_soon boolean default false,
  allow_demo_play boolean default false,
  theme_bg_color text default '#0f172a',
  theme_text_color text default '#f8fafc',
  theme_accent_color text default '#fa5c5c',
  theme_font text default 'inter',
  theme_pattern text default 'none',
  theme_bg_image text,
  theme_bg_dim integer default 0,
  theme_border_style text default 'rounded',
  created_at timestamptz default timezone('utc', now()) not null,
  updated_at timestamptz default timezone('utc', now()) not null
);

alter table public.games enable row level security;

drop policy if exists "games_select_public_or_owner" on public.games;
create policy "games_select_public_or_owner" on public.games
  for select using (
    is_published = true
    or auth.uid() = creator_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and lower(p.username) = 'timadmin'
    )
  );

drop policy if exists "games_insert_own" on public.games;
create policy "games_insert_own" on public.games
  for insert with check (auth.uid() = creator_id);

drop policy if exists "games_update_owner_or_admin" on public.games;
create policy "games_update_owner_or_admin" on public.games
  for update using (
    auth.uid() = creator_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and lower(p.username) = 'timadmin'
    )
  );

drop policy if exists "games_delete_owner_or_admin" on public.games;
create policy "games_delete_owner_or_admin" on public.games
  for delete using (
    auth.uid() = creator_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and lower(p.username) = 'timadmin'
    )
  );

-- ============================================================
-- 3. GAME FILES
-- ============================================================
create table if not exists public.game_files (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  display_name text not null,
  file_url text not null,
  file_size bigint default 0,
  platform text not null,
  is_web_playable boolean default false,
  is_demo boolean default false,
  version text default '1.0.0',
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.game_files enable row level security;

drop policy if exists "game_files_select_all" on public.game_files;
create policy "game_files_select_all" on public.game_files
  for select using (
    exists (
      select 1 from public.games g
      where g.id = game_files.game_id
      and (g.is_published = true or g.creator_id = auth.uid())
    )
  );

drop policy if exists "game_files_insert_owner" on public.game_files;
create policy "game_files_insert_owner" on public.game_files
  for insert with check (
    exists (
      select 1 from public.games g
      where g.id = game_files.game_id and g.creator_id = auth.uid()
    )
  );

drop policy if exists "game_files_update_owner" on public.game_files;
create policy "game_files_update_owner" on public.game_files
  for update using (
    exists (
      select 1 from public.games g
      where g.id = game_files.game_id and g.creator_id = auth.uid()
    )
  );

drop policy if exists "game_files_delete_owner" on public.game_files;
create policy "game_files_delete_owner" on public.game_files
  for delete using (
    exists (
      select 1 from public.games g
      where g.id = game_files.game_id and g.creator_id = auth.uid()
    )
  );

-- ============================================================
-- 4. DEVLOGS, COUNTDOWNS & ACHIEVEMENTS
-- ============================================================
create table if not exists public.devlogs (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  version text,
  content text not null,
  category text default 'update',
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.devlogs enable row level security;

drop policy if exists "devlogs_select" on public.devlogs;
create policy "devlogs_select" on public.devlogs
  for select using (
    exists (
      select 1 from public.games g
      where g.id = devlogs.game_id
      and (g.is_published = true or g.creator_id = auth.uid())
    )
  );

drop policy if exists "devlogs_insert_owner" on public.devlogs;
create policy "devlogs_insert_owner" on public.devlogs
  for insert with check (auth.uid() = creator_id);

drop policy if exists "devlogs_delete_owner" on public.devlogs;
create policy "devlogs_delete_owner" on public.devlogs
  for delete using (auth.uid() = creator_id);

create table if not exists public.game_countdowns (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  target_date timestamptz not null,
  is_active boolean default true,
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.game_countdowns enable row level security;

drop policy if exists "countdowns_select" on public.game_countdowns;
create policy "countdowns_select" on public.game_countdowns
  for select using (true);

drop policy if exists "countdowns_manage_owner" on public.game_countdowns;
create policy "countdowns_manage_owner" on public.game_countdowns
  for all using (auth.uid() = creator_id) with check (auth.uid() = creator_id);

create table if not exists public.game_achievements (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  achievement_key text not null,
  title text not null,
  description text not null,
  icon text default '🏆',
  rarity text default 'bronze',
  xp integer default 50,
  is_secret boolean default false,
  created_at timestamptz default timezone('utc', now()) not null,
  unique (game_id, achievement_key)
);

alter table public.game_achievements enable row level security;

drop policy if exists "achievements_select" on public.game_achievements;
create policy "achievements_select" on public.game_achievements
  for select using (true);

drop policy if exists "achievements_manage_owner" on public.game_achievements;
create policy "achievements_manage_owner" on public.game_achievements
  for all using (auth.uid() = creator_id) with check (auth.uid() = creator_id);

-- ============================================================
-- 5. PLATFORM SETTINGS, DLCS, REVIEWS, REPORTS, CREATOR CODES & FOLLOWS
-- ============================================================
create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz default timezone('utc', now()) not null
);

alter table public.platform_settings enable row level security;

drop policy if exists "platform_settings_select" on public.platform_settings;
create policy "platform_settings_select" on public.platform_settings
  for select using (true);

drop policy if exists "platform_settings_upsert" on public.platform_settings;
create policy "platform_settings_upsert" on public.platform_settings
  for all using (true) with check (true);

create table if not exists public.game_dlcs (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  title text not null,
  description text default '',
  type text default 'dlc',
  icon text default '📦',
  price_coins integer default 0,
  download_url text,
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.game_dlcs enable row level security;

drop policy if exists "game_dlcs_select" on public.game_dlcs;
create policy "game_dlcs_select" on public.game_dlcs
  for select using (true);

drop policy if exists "game_dlcs_manage_owner" on public.game_dlcs;
create policy "game_dlcs_manage_owner" on public.game_dlcs
  for all using (
    exists (
      select 1 from public.games g
      where g.id = game_dlcs.game_id and g.creator_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.games g
      where g.id = game_dlcs.game_id and g.creator_id = auth.uid()
    )
  );

create table if not exists public.game_reviews (
  id text primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  user_id uuid references auth.users on delete set null,
  author_name text not null,
  author_badge text,
  rating integer not null check (rating >= 1 and rating <= 5),
  content text not null,
  creator_reply text,
  creator_replied_at timestamptz,
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.game_reviews enable row level security;

drop policy if exists "game_reviews_select" on public.game_reviews;
create policy "game_reviews_select" on public.game_reviews
  for select using (true);

drop policy if exists "game_reviews_insert" on public.game_reviews;
create policy "game_reviews_insert" on public.game_reviews
  for insert with check (true);

drop policy if exists "game_reviews_update_creator" on public.game_reviews;
create policy "game_reviews_update_creator" on public.game_reviews
  for update using (
    auth.uid() = user_id
    or exists (
      select 1 from public.games g
      where g.id = game_reviews.game_id and g.creator_id = auth.uid()
    )
  );

drop policy if exists "game_reviews_delete" on public.game_reviews;
create policy "game_reviews_delete" on public.game_reviews
  for delete using (
    auth.uid() = user_id
    or exists (
      select 1 from public.games g
      where g.id = game_reviews.game_id and g.creator_id = auth.uid()
    )
  );

create table if not exists public.game_reports (
  id uuid default gen_random_uuid() primary key,
  game_id text not null,
  game_slug text not null,
  game_title text not null,
  reason text not null,
  details text default '',
  status text default 'open',
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.game_reports enable row level security;

drop policy if exists "game_reports_select" on public.game_reports;
create policy "game_reports_select" on public.game_reports
  for select using (true);

drop policy if exists "game_reports_insert" on public.game_reports;
create policy "game_reports_insert" on public.game_reports
  for insert with check (true);

drop policy if exists "game_reports_admin_update" on public.game_reports;
create policy "game_reports_admin_update" on public.game_reports
  for update using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and lower(p.username) = 'timadmin'
    )
  );

drop policy if exists "game_reports_admin_delete" on public.game_reports;
create policy "game_reports_admin_delete" on public.game_reports
  for delete using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and lower(p.username) = 'timadmin'
    )
  );

create table if not exists public.creator_codes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete set null,
  code text unique not null,
  creator_name text not null,
  is_active boolean default true,
  supporters_count integer default 0,
  purchases_count integer default 0,
  earned_coins integer default 0,
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.creator_codes enable row level security;

drop policy if exists "creator_codes_select" on public.creator_codes;
create policy "creator_codes_select" on public.creator_codes
  for select using (true);

drop policy if exists "creator_codes_update" on public.creator_codes;
create policy "creator_codes_update" on public.creator_codes
  for update using (true);

drop policy if exists "creator_codes_insert" on public.creator_codes;
create policy "creator_codes_insert" on public.creator_codes
  for insert with check (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and lower(p.username) = 'timadmin'
    )
  );

drop policy if exists "creator_codes_delete_admin" on public.creator_codes;
create policy "creator_codes_delete_admin" on public.creator_codes
  for delete using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and lower(p.username) = 'timadmin'
    )
  );

create table if not exists public.creator_follows (
  id uuid default gen_random_uuid() primary key,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  follower_id uuid references auth.users on delete cascade not null,
  created_at timestamptz default timezone('utc', now()) not null,
  unique (creator_id, follower_id)
);

alter table public.creator_follows enable row level security;

drop policy if exists "creator_follows_select" on public.creator_follows;
create policy "creator_follows_select" on public.creator_follows
  for select using (true);

drop policy if exists "creator_follows_manage" on public.creator_follows;
create policy "creator_follows_manage" on public.creator_follows
  for all using (auth.uid() = follower_id) with check (auth.uid() = follower_id);

-- ============================================================
-- 5b. FRIENDSHIPS & DIRECT GIFTS
-- ============================================================
create table if not exists public.friendships (
  id uuid default gen_random_uuid() primary key,
  requester_id uuid references public.profiles(id) on delete cascade not null,
  addressee_id uuid references public.profiles(id) on delete cascade not null,
  status text default 'pending' not null check (status in ('pending', 'accepted')),
  created_at timestamptz default timezone('utc', now()) not null,
  unique (requester_id, addressee_id)
);

alter table public.friendships enable row level security;

drop policy if exists "friendships_select_own" on public.friendships;
create policy "friendships_select_own" on public.friendships
  for select using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "friendships_insert_own" on public.friendships;
create policy "friendships_insert_own" on public.friendships
  for insert with check (auth.uid() = requester_id and requester_id <> addressee_id);

drop policy if exists "friendships_update_own" on public.friendships;
create policy "friendships_update_own" on public.friendships
  for update using (auth.uid() = requester_id or auth.uid() = addressee_id);

drop policy if exists "friendships_delete_own" on public.friendships;
create policy "friendships_delete_own" on public.friendships
  for delete using (auth.uid() = requester_id or auth.uid() = addressee_id);

create table if not exists public.direct_gifts (
  id uuid default gen_random_uuid() primary key,
  sender_id uuid references public.profiles(id) on delete cascade not null,
  sender_username text not null,
  sender_display_name text,
  recipient_id uuid references public.profiles(id) on delete cascade not null,
  recipient_username text not null,
  gift_type text not null check (gift_type in ('coins', 'item', 'pro_week', 'game')),
  coins_amount integer default 0,
  item_id text,
  game_id uuid references public.games(id) on delete set null,
  game_slug text,
  game_title text,
  message text default '',
  wrap_style text default 'classic',
  is_claimed boolean default false,
  claimed_at timestamptz,
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.direct_gifts enable row level security;

drop policy if exists "direct_gifts_select_own" on public.direct_gifts;
create policy "direct_gifts_select_own" on public.direct_gifts
  for select using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "direct_gifts_insert_sender" on public.direct_gifts;
create policy "direct_gifts_insert_sender" on public.direct_gifts
  for insert with check (auth.uid() = sender_id and sender_id <> recipient_id);

drop policy if exists "direct_gifts_update_recipient" on public.direct_gifts;
create policy "direct_gifts_update_recipient" on public.direct_gifts
  for update using (auth.uid() = recipient_id);

-- ============================================================
-- 5c. ASSET & TEMPLATE MARKETPLACE (/assets)
-- ============================================================
create table if not exists public.marketplace_assets (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text default '',
  category text not null check (category in ('template', 'sprite', 'audio', 'shader', 'sdk')),
  icon text default '🧩',
  price_coins integer default 0,
  author_name text not null,
  author_username text,
  author_id uuid references public.profiles(id) on delete set null,
  license text default 'MIT · Frei nutzbar',
  tags text[] default '{}'::text[],
  file_name text default 'asset.txt',
  code_content text default '',
  image_url text,
  external_url text,
  preview_gradient text,
  downloads_count integer default 0,
  created_at timestamptz default timezone('utc', now()) not null
);

alter table public.marketplace_assets add column if not exists image_url text;

alter table public.marketplace_assets enable row level security;

drop policy if exists "marketplace_assets_select" on public.marketplace_assets;
create policy "marketplace_assets_select" on public.marketplace_assets
  for select using (true);

drop policy if exists "marketplace_assets_insert" on public.marketplace_assets;
create policy "marketplace_assets_insert" on public.marketplace_assets
  for insert with check (auth.role() = 'authenticated');

drop policy if exists "marketplace_assets_delete_owner" on public.marketplace_assets;
create policy "marketplace_assets_delete_owner" on public.marketplace_assets
  for delete using (auth.uid() = author_id);

-- ============================================================
-- 6. STORAGE BUCKETS (Covers & Builds)
-- ============================================================
insert into storage.buckets (id, name, public)
values
  ('game-media', 'game-media', true),
  ('game-builds', 'game-builds', true)
on conflict (id) do nothing;

drop policy if exists "storage_media_read" on storage.objects;
create policy "storage_media_read" on storage.objects
  for select using (bucket_id = 'game-media');

drop policy if exists "storage_media_insert" on storage.objects;
create policy "storage_media_insert" on storage.objects
  for insert with check (bucket_id = 'game-media' and auth.role() = 'authenticated');

drop policy if exists "storage_media_update" on storage.objects;
create policy "storage_media_update" on storage.objects
  for update using (bucket_id = 'game-media' and auth.uid() = owner);

drop policy if exists "storage_media_delete" on storage.objects;
create policy "storage_media_delete" on storage.objects
  for delete using (bucket_id = 'game-media' and auth.uid() = owner);

drop policy if exists "storage_builds_read" on storage.objects;
create policy "storage_builds_read" on storage.objects
  for select using (bucket_id = 'game-builds');

drop policy if exists "storage_builds_insert" on storage.objects;
create policy "storage_builds_insert" on storage.objects
  for insert with check (bucket_id = 'game-builds' and auth.role() = 'authenticated');

drop policy if exists "storage_builds_delete" on storage.objects;
create policy "storage_builds_delete" on storage.objects
  for delete using (bucket_id = 'game-builds' and auth.uid() = owner);
