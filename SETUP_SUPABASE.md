# mich.io — Supabase Setup Guide

This guide walks you through connecting your Supabase project to **mich.io**.

---

### Step 1: Create a Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. Note your **Project URL** and **anon public key** from `Project Settings` > `API`.

---

### Step 2: Configure Environment Variables
Open or create `.env.local` in the project root (`mich.io`):

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

---

### Step 3: Run Database & Storage SQL
1. In the Supabase Dashboard, go to **SQL Editor** > **New Query**.
2. Open the file [`supabase/schema.sql`](supabase/schema.sql) in this workspace.
3. Paste the entire content and click **Run**.

This script automatically sets up:
- **`public.profiles`**: Developer & player profiles linked to Supabase Auth.
- **`public.games`**: Game catalog (title, slug, theme colors, genre, tags, pricing).
- **`public.game_files`**: Game builds (ZIPs, EXEs, DMGs, HTML5 web game bundles).
- **Row Level Security (RLS)**: Public read access for published games; creators can edit their own games.
- **Storage Buckets**:
  - `game-media`: Public bucket for game covers & thumbnails.
  - `game-builds`: Public bucket for downloadable releases and web playable files.

---

### Step 4: Start Development Server
Run the local dev server:

```powershell
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser!
