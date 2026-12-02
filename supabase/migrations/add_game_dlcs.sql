CREATE TABLE IF NOT EXISTS public.game_dlcs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id uuid REFERENCES public.games(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text DEFAULT '',
  type text NOT NULL DEFAULT 'dlc',
  icon text NOT NULL DEFAULT '🎟️',
  price_coins integer NOT NULL DEFAULT 100,
  download_url text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.game_dlcs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view game dlcs" ON public.game_dlcs;
CREATE POLICY "Anyone can view game dlcs"
  ON public.game_dlcs FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Game owners can manage dlcs" ON public.game_dlcs;
CREATE POLICY "Game owners can manage dlcs"
  ON public.game_dlcs FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.games
      WHERE games.id = game_dlcs.game_id AND games.creator_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.games
      WHERE games.id = game_dlcs.game_id AND games.creator_id = auth.uid()
    )
  );
