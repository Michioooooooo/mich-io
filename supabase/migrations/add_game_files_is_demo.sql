ALTER TABLE public.game_files
ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;
