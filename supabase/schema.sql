-- ==========================================================
-- mich.io - Complete Supabase Database & Storage Setup
-- ==========================================================

-- 1. Profiles (linked to Supabase auth.users)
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
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- In case profiles already exists, add new customizer columns:
alter table public.profiles add column if not exists banner_url text;
alter table public.profiles add column if not exists twitter_url text;
alter table public.profiles add column if not exists github_url text;
alter table public.profiles add column if not exists discord_url text;
alter table public.profiles add column if not exists theme_bg_color text default '#0f172a';
alter table public.profiles add column if not exists theme_accent_color text default '#fa5c5c';
alter table public.profiles add column if not exists equipped_frame text;
alter table public.profiles add column if not exists equipped_title text;
alter table public.profiles add column if not exists is_pro boolean default false;

-- Enable RLS
alter table public.profiles enable row level security;

create policy "Public profiles are viewable by everyone."
  on public.profiles for select
  using ( true );

create policy "Users can insert their own profile."
  on public.profiles for insert
  with check ( auth.uid() = id );

create policy "Users can update their own profile."
  on public.profiles for update
  using ( auth.uid() = id );

-- Trigger: Automatically create profile on Supabase Auth Signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1) || '_' || substr(new.id::text, 1, 4)),
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Games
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
  pricing_type text default 'free', -- 'free', 'pwyw', 'paid'
  min_price numeric(10, 2) default 0.00,
  suggested_price numeric(10, 2) default 0.00,
  
  -- itch.io-style page customizer theme
  theme_bg_color text default '#0f172a',
  theme_text_color text default '#f8fafc',
  theme_accent_color text default '#fa5c5c',
  theme_font text default 'inter',
  theme_pattern text default 'none',
  theme_bg_image text,
  theme_bg_dim integer default 0,
  theme_border_style text default 'rounded',
  
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- In case games already exists:
alter table public.games add column if not exists is_verified boolean default false;
alter table public.games add column if not exists dev_status text default 'released';
alter table public.games add column if not exists is_beta_locked boolean default false;
alter table public.games add column if not exists beta_keys text[] default '{}';
alter table public.games add column if not exists is_banned boolean default false;
alter table public.games add column if not exists ban_reason text;
alter table public.games add column if not exists banned_at timestamp with time zone;
alter table public.games add column if not exists warning_message text;
alter table public.games add column if not exists is_downtime boolean default false;
alter table public.games add column if not exists downtime_reason text;
alter table public.games add column if not exists downtime_estimated_end timestamp with time zone;
alter table public.games add column if not exists theme_font text default 'inter';
alter table public.games add column if not exists theme_pattern text default 'none';
alter table public.games add column if not exists theme_bg_image text;
alter table public.games add column if not exists theme_bg_dim integer default 0;
alter table public.games add column if not exists theme_border_style text default 'rounded';

-- Enable RLS
alter table public.games enable row level security;

create policy "Published games are viewable by everyone"
  on public.games for select
  using ( is_published = true or auth.uid() = creator_id );

create policy "Creators can create games"
  on public.games for insert
  with check ( auth.uid() = creator_id );

create policy "Creators can update their own games"
  on public.games for update
  using ( auth.uid() = creator_id );

create policy "Creators can delete their own games"
  on public.games for delete
  using ( auth.uid() = creator_id );

-- 3. Game Files & Builds (ZIPs, Installers, Web-Builds)
create table if not exists public.game_files (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  display_name text not null,
  file_url text not null,
  file_size bigint default 0,
  platform text not null, -- 'windows', 'mac', 'linux', 'android', 'web'
  is_web_playable boolean default false,
  version text default '1.0.0',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.game_files enable row level security;

create policy "Game files viewable for published games or creators"
  on public.game_files for select
  using (
    exists (
      select 1 from public.games
      where games.id = game_files.game_id
      and (games.is_published = true or games.creator_id = auth.uid())
    )
  );

create policy "Creators can insert files for their games"
  on public.game_files for insert
  with check (
    exists (
      select 1 from public.games
      where games.id = game_files.game_id
      and games.creator_id = auth.uid()
    )
  );

create policy "Creators can delete files of their games"
  on public.game_files for delete
  using (
    exists (
      select 1 from public.games
      where games.id = game_files.game_id
      and games.creator_id = auth.uid()
    )
  );

-- 4. Storage Buckets configuration (Run in Supabase SQL editor)
-- Creates 'game-media' (covers, screenshots) and 'game-builds' (zip files, executables)
insert into storage.buckets (id, name, public)
values 
  ('game-media', 'game-media', true),
  ('game-builds', 'game-builds', true)
on conflict (id) do nothing;

-- Storage policies for game-media (public read, auth users can upload)
create policy "Media is publicly accessible"
  on storage.objects for select
  using ( bucket_id = 'game-media' );

create policy "Authenticated users can upload game media"
  on storage.objects for insert
  with check ( bucket_id = 'game-media' and auth.role() = 'authenticated' );

create policy "Users can update/delete their uploaded media"
  on storage.objects for delete
  using ( bucket_id = 'game-media' and auth.uid() = owner );

-- Storage policies for game-builds (public read for downloads, auth users can upload)
create policy "Builds are publicly downloadable"
  on storage.objects for select
  using ( bucket_id = 'game-builds' );

create policy "Authenticated creators can upload builds"
  on storage.objects for insert
  with check ( bucket_id = 'game-builds' and auth.role() = 'authenticated' );


-- 5. Devlogs & Update Patch Notes
create table if not exists public.devlogs (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  version text,
  content text not null,
  category text default 'update', -- 'update', 'patch', 'announcement', 'major'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.devlogs enable row level security;

create policy "Devlogs are viewable for published games or creators"
  on public.devlogs for select
  using (
    exists (
      select 1 from public.games
      where games.id = devlogs.game_id
      and (games.is_published = true or games.creator_id = auth.uid())
    )
  );

create policy "Creators can insert devlogs for their games"
  on public.devlogs for insert
  with check (
    auth.uid() = creator_id and
    exists (
      select 1 from public.games
      where games.id = devlogs.game_id
      and games.creator_id = auth.uid()
    )
  );

create policy "Creators can delete their devlogs"
  on public.devlogs for delete
  using ( auth.uid() = creator_id );


-- 6. Game Update Countdowns
create table if not exists public.game_countdowns (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  target_date timestamp with time zone not null,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.game_countdowns enable row level security;

create policy "Countdowns viewable for published games or creators"
  on public.game_countdowns for select
  using (
    exists (
      select 1 from public.games
      where games.id = game_countdowns.game_id
      and (games.is_published = true or games.creator_id = auth.uid())
    )
  );

create policy "Creators can insert countdowns for their games"
  on public.game_countdowns for insert
  with check (
    auth.uid() = creator_id and
    exists (
      select 1 from public.games
      where games.id = game_countdowns.game_id
      and games.creator_id = auth.uid()
    )
  );

create policy "Creators can update countdowns for their games"
  on public.game_countdowns for update
  using ( auth.uid() = creator_id );

create policy "Creators can delete countdowns for their games"
  on public.game_countdowns for delete
  using ( auth.uid() = creator_id );


-- 7. Game Custom Achievements (Creator In-Game Trophies)
create table if not exists public.game_achievements (
  id uuid default gen_random_uuid() primary key,
  game_id uuid references public.games(id) on delete cascade not null,
  creator_id uuid references public.profiles(id) on delete cascade not null,
  achievement_key text not null, -- e.g. 'defeat-boss', 'reach-score-1000'
  title text not null,
  description text not null,
  icon text default '🏆',
  rarity text default 'bronze', -- 'bronze', 'silver', 'gold', 'platinum'
  xp integer default 50,
  is_secret boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (game_id, achievement_key)
);

-- Enable RLS
alter table public.game_achievements enable row level security;

create policy "Game achievements viewable by everyone"
  on public.game_achievements for select
  using (true);

create policy "Creators can insert achievements for their games"
  on public.game_achievements for insert
  with check (
    auth.uid() = creator_id and
    exists (
      select 1 from public.games
      where games.id = game_achievements.game_id
      and games.creator_id = auth.uid()
    )
  );

create policy "Creators can update achievements for their games"
  on public.game_achievements for update
  using ( auth.uid() = creator_id );

create policy "Creators can delete achievements for their games"
  on public.game_achievements for delete
  using ( auth.uid() = creator_id );
