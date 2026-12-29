'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game, Devlog } from '@/types/database';
import GameThemeWrapper from '@/components/GameThemeWrapper';
import GameHubClient from '@/components/GameHubClient';
import SilvesterSkyShowPage from '@/components/SilvesterSkyShowPage';
import { ArrowLeft, Gamepad2 } from 'lucide-react';

export default function GameSlugClient({ slug }: { slug: string }) {
  if (slug === 'silvester-sky-show' || slug === 'silvester-sky-show-2027') {
    return <SilvesterSkyShowPage />;
  }
  return <GameSlugClientInner slug={slug} />;
}

function GameSlugClientInner({ slug }: { slug: string }) {
  const [game, setGame] = useState<Game | null>(null);
  const [devlogs, setDevlogs] = useState<Devlog[]>([]);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const supabase = createClient();
        const { data: gameData } = await supabase
          .from('games')
          .select('*, creator:profiles(*), files:game_files(*)')
          .eq('slug', slug)
          .single();

        if (!gameData) {
          setGame(null);
          setLoading(false);
          return;
        }

        const typedGame = gameData as Game;
        setGame(typedGame);

        try {
          const { data: devlogsData } = await supabase
            .from('devlogs')
            .select('*')
            .eq('game_id', typedGame.id)
            .order('created_at', { ascending: false });
          setDevlogs((devlogsData || []) as Devlog[]);
        } catch {
          setDevlogs([]);
        }

        const { data: authData } = await supabase.auth.getUser();
        setIsOwner(Boolean(authData?.user && authData.user.id === typedGame.creator_id));
      } catch {
        setGame(null);
      } finally {
        setLoading(false);
      }
    }
    load();

    // Alle 30 Sekunden Live-Kontrolle auf Bann, Verwarnung, Wartung & Veröffentlichungsstatus
    const refreshLiveStatus = async () => {
      try {
        const supabase = createClient();
        const { data: freshGame } = await supabase
          .from('games')
          .select('*, creator:profiles(*), files:game_files(*)')
          .eq('slug', slug)
          .maybeSingle();
        if (freshGame) {
          setGame(freshGame as Game);
        }
      } catch {}
    };

    const intervalId = setInterval(refreshLiveStatus, 30_000);
    window.addEventListener('mich-auto-check-updated', refreshLiveStatus);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('mich-auto-check-updated', refreshLiveStatus);
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center text-zinc-400 text-sm">
        Lade Spieleseite...
      </div>
    );
  }

  if (!game) {
    return (
      <div className="max-w-xl mx-auto my-20 p-8 rounded-3xl bg-[#141422] border border-white/10 text-center space-y-4">
        <Gamepad2 className="w-12 h-12 text-zinc-500 mx-auto" />
        <h1 className="text-2xl font-black text-white">Spiel nicht gefunden</h1>
        <p className="text-sm text-zinc-400">
          Dieses Spiel existiert nicht oder wurde noch nicht veröffentlicht.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fa5c5c] text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Zurück zur Startseite</span>
        </Link>
      </div>
    );
  }

  const bgColor = game.theme_bg_color || '#0f172a';
  const textColor = game.theme_text_color || '#f8fafc';
  const accentColor = game.theme_accent_color || '#fa5c5c';

  return (
    <GameThemeWrapper
      gameId={game.id}
      initialBgColor={bgColor}
      initialTextColor={textColor}
      initialAccentColor={accentColor}
      initialFont={game.theme_font}
      initialPattern={game.theme_pattern}
      initialBgImage={game.theme_bg_image}
      initialBgDim={game.theme_bg_dim}
      initialBorderStyle={game.theme_border_style}
    >
      <GameHubClient
        game={game}
        devlogs={devlogs}
        isOwner={isOwner}
        accentColor={accentColor}
      />
    </GameThemeWrapper>
  );
}
