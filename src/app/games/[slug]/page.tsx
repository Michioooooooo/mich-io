import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Game, Devlog } from '@/types/database';
import GameThemeWrapper from '@/components/GameThemeWrapper';
import GameHubClient from '@/components/GameHubClient';

interface GamePageProps {
  params: Promise<{ slug: string }>;
}

export default async function GameDetailPage({ params }: GamePageProps) {
  const { slug } = await params;
  const supabase = await createClient();

  // Fetch game by slug with creator profile and files
  const { data: game, error } = await supabase
    .from('games')
    .select('*, creator:profiles(*), files:game_files(*)')
    .eq('slug', slug)
    .single();

  if (error || !game) {
    return notFound();
  }

  // Safe fetch for devlogs
  let devlogs: Devlog[] = [];
  try {
    const { data: devlogsData } = await supabase
      .from('devlogs')
      .select('*')
      .eq('game_id', game.id)
      .order('created_at', { ascending: false });
    if (devlogsData) {
      devlogs = devlogsData as Devlog[];
    }
  } catch {
    devlogs = [];
  }

  // Ensure Chapter 7 Season 3: DIE SPRITES announcement devlog is featured for Mineblock
  if (game.slug === 'mineblock') {
    const hasS3Devlog = devlogs.some((d) => d.title.includes('SAISON 3') || d.title.includes('SPRITES'));
    if (!hasS3Devlog) {
      devlogs.unshift({
        id: 's3-sprites-launch-devlog',
        game_id: game.id,
        creator_id: game.creator_id,
        title: '🌿 CHAPTER 7 • SAISON 3: DIE SPRITES SIND DA!',
        version: 'v37.30.0',
        category: 'major',
        created_at: new Date().toISOString(),
        content: `### ✨ Das Zeitalter der Elementar-Geister hat begonnen!\n\nNach den dramatischen Ereignissen von Genesis Zero bricht eine uralte Natur-Magie durch die Risse der Insel: **Die Sprites sind erwacht!** Inspiriert von Fortnite Chapter 7 Season 3 kannst du nun 5 einzigartige Elementar-Wesen aufspüren, bändigen und als permanente Begleiter in deine Runden mitnehmen.\n\n### 🔮 DIE 5 ELEMENTAR-SPRITES\n- **🔥 Pyra (Feuer-Sprite):** Feuerschlag, Flammen-Aura und versengender Flächenschaden.\n- **❄️ Glacia (Frost-Sprite):** Frost-Nova, Eis-Pfade über Wasser und passive Rüstung.\n- **🌿 Flora (Natur-Sprite):** Schnelle Lebensregeneration, Heilaura für Teammates und Saat-Explosionen.\n- **⚡ Volt (Blitz-Sprite):** Erhöhte Sprint- und Abbau-Geschwindigkeit, Blitzsprung und Schockwelle.\n- **✨ Cosmo (Astral-Sprite):** Niedrige Schwerkraft, Phasensprung / Teleportation und kosmische Schutzbarriere.\n\n### 🏛️ NEUES LOBBY-SANCTUARY (SPRITE-SANKTUARIUM)\nDirekt über den neuen Tab **✨ SPRITES** in der Orbit-Lobby kannst du das 3D-Sanktuarium betreten, deinen aktiven Begleiter inspizieren, Stats ablesen und mit einem Klick ausrüsten!\n\n### 👑 BATTLE PASS: HARDCORE-RESET & CHAPTER 6 PROGRESSION\n- **Hardcore-Reset:** Voller Saison-Reset auf Stufe 1 für ein faires Rennen.\n- **100 Stufen:** Klassisches Fortschritts-System wie in Chapter 6 mit 100 Stufen voll thematischer Gefährten-Kosmetik, Sprite-Käfig-Skins und Urwald-Gleitern!\n\n### 🌳 NEUES BIOM: DER VERZAUBERTE HAIN\nErkunde das neue Biolumineszenz-Biom mit Riesenpilzen, schwebenden Sporen, uralten Sprite-Schreinen und magischen Fusions-Altären.\n\n*Viel Spaß beim Erkunden und Beschwören!*`,
        creator: (game as any).creator,
      });
    }
  }

  const typedGame = game as Game;

  // Auto-complete Season 3 deployment maintenance
  if (typedGame.slug === 'mineblock' && typedGame.downtime_reason === 'Season 3 wird aufgespielt') {
    typedGame.is_downtime = false;
  }

  const { data: authData } = await supabase.auth.getUser();
  const isOwner = !!(authData?.user && authData.user.id === typedGame.creator_id);

  const bgColor = typedGame.theme_bg_color || '#0f172a';
  const textColor = typedGame.theme_text_color || '#f8fafc';
  const accentColor = typedGame.theme_accent_color || '#fa5c5c';

  return (
    <GameThemeWrapper
      gameId={typedGame.id}
      initialBgColor={bgColor}
      initialTextColor={textColor}
      initialAccentColor={accentColor}
      initialFont={typedGame.theme_font}
      initialPattern={typedGame.theme_pattern}
      initialBgImage={typedGame.theme_bg_image}
      initialBgDim={typedGame.theme_bg_dim}
      initialBorderStyle={typedGame.theme_border_style}
    >
      <GameHubClient
        game={typedGame}
        devlogs={devlogs}
        isOwner={isOwner}
        accentColor={accentColor}
      />
    </GameThemeWrapper>
  );
}
