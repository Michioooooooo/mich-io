CREATE TABLE IF NOT EXISTS public.game_reports (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id text NOT NULL,
  game_slug text NOT NULL,
  game_title text NOT NULL,
  reason text NOT NULL,
  details text DEFAULT '',
  status text DEFAULT 'open',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.game_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit game reports" ON public.game_reports;
CREATE POLICY "Anyone can submit game reports"
  ON public.game_reports FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can view reports" ON public.game_reports;
CREATE POLICY "Authenticated users can view reports"
  ON public.game_reports FOR SELECT
  USING (auth.role() = 'authenticated');
