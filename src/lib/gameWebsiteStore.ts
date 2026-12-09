'use client';

import { createClient } from '@/lib/supabase/client';

export type WebsiteBlockType = 'hero' | 'status' | 'features' | 'roadmap' | 'blog' | 'faq';

export interface HeroBlockData {
  badge: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
}

export interface StatusBlockData {
  overallStatus: 'online' | 'maintenance' | 'beta';
  version: string;
  nextUpdateLabel: string;
  nextUpdatePercent: number;
  items: Array<{ label: string; value: string; ok: boolean }>;
}

export interface FeaturesBlockData {
  heading: string;
  cards: Array<{ icon: string; title: string; description: string }>;
}

export interface RoadmapBlockData {
  heading: string;
  items: Array<{ status: 'done' | 'in_progress' | 'planned'; title: string; note: string }>;
}

export interface BlogBlockData {
  heading: string;
  posts: Array<{ title: string; date: string; tag: string; body: string }>;
}

export interface FaqBlockData {
  heading: string;
  items: Array<{ question: string; answer: string }>;
}

export type WebsiteBlock =
  | { id: string; type: 'hero'; visible: boolean; data: HeroBlockData }
  | { id: string; type: 'status'; visible: boolean; data: StatusBlockData }
  | { id: string; type: 'features'; visible: boolean; data: FeaturesBlockData }
  | { id: string; type: 'roadmap'; visible: boolean; data: RoadmapBlockData }
  | { id: string; type: 'blog'; visible: boolean; data: BlogBlockData }
  | { id: string; type: 'faq'; visible: boolean; data: FaqBlockData };

export interface GameWebsiteConfig {
  enabled: boolean;
  themeStyle: 'modern' | 'cyber' | 'retro' | 'cozy';
  accentColor?: string;
  blocks: WebsiteBlock[];
  updatedAt?: string;
}

const LOCAL_PREFIX = 'mich_game_website_v1_';

export function getLocalGameWebsiteConfig(gameId: string): GameWebsiteConfig | null {
  if (typeof window === 'undefined' || !gameId) return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_PREFIX}${gameId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.blocks)) return null;
    return parsed as GameWebsiteConfig;
  } catch {
    return null;
  }
}

export function setLocalGameWebsiteConfig(gameId: string, config: GameWebsiteConfig) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(`${LOCAL_PREFIX}${gameId}`, JSON.stringify(config));
    window.dispatchEvent(new CustomEvent('mich-game-website-updated', { detail: { gameId } }));
  } catch {}
}

export async function fetchGameWebsiteConfig(gameId: string): Promise<GameWebsiteConfig | null> {
  const local = getLocalGameWebsiteConfig(gameId);
  if (!gameId) return local;
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('platform_settings')
      .select('value, updated_at')
      .eq('key', `website_${gameId}`)
      .maybeSingle();

    if (!error && data?.value && typeof data.value === 'object') {
      const remote = data.value as GameWebsiteConfig;
      if (Array.isArray(remote.blocks)) {
        setLocalGameWebsiteConfig(gameId, remote);
        return remote;
      }
    }
  } catch {}
  return local;
}

export async function saveGameWebsiteConfig(
  gameId: string,
  config: GameWebsiteConfig
): Promise<{ savedToSupabase: boolean }> {
  const enriched: GameWebsiteConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  setLocalGameWebsiteConfig(gameId, enriched);

  try {
    const supabase = createClient();
    const { error } = await supabase.from('platform_settings').upsert(
      {
        key: `website_${gameId}`,
        value: enriched,
        updated_at: enriched.updatedAt,
      },
      { onConflict: 'key' }
    );
    return { savedToSupabase: !error };
  } catch {
    return { savedToSupabase: false };
  }
}

export function createEmptyBlock(type: WebsiteBlockType, gameTitle = 'Mein Spiel'): WebsiteBlock {
  const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'hero':
      return {
        id,
        type: 'hero',
        visible: true,
        data: {
          badge: 'OFFIZIELLE GAME-WEBSITE',
          headline: `Willkommen bei ${gameTitle}`,
          subheadline: 'Entdecke alle Neuigkeiten, Live-Status, Roadmap und Community-Updates direkt auf dieser Seite.',
          ctaLabel: 'Jetzt spielen',
        },
      };
    case 'status':
      return {
        id,
        type: 'status',
        visible: true,
        data: {
          overallStatus: 'online',
          version: 'v1.0',
          nextUpdateLabel: 'Fortschritt zum nächsten Update',
          nextUpdatePercent: 70,
          items: [
            { label: 'Spiel-Server', value: 'Online', ok: true },
            { label: 'Browser-Build', value: 'Stabil (60 FPS)', ok: true },
            { label: 'Cloud-Saves', value: 'Aktiv', ok: true },
          ],
        },
      };
    case 'features':
      return {
        id,
        type: 'features',
        visible: true,
        data: {
          heading: 'Highlights & Features',
          cards: [
            { icon: '⚡', title: 'Sofort spielbar', description: 'Direkt im Browser ohne lange Installation testen.' },
            { icon: '🏆', title: 'Trophäen & Highscores', description: 'Sammle Erfolge und vergleiche dich mit anderen.' },
            { icon: '🔄', title: 'Regelmäßige Updates', description: 'Neue Level, Balance-Fixes und Community-Ideen.' },
          ],
        },
      };
    case 'roadmap':
      return {
        id,
        type: 'roadmap',
        visible: true,
        data: {
          heading: 'Entwicklungs-Roadmap',
          items: [
            { status: 'done', title: 'Basis-Gameplay & Release', note: 'Veröffentlicht und spielbar' },
            { status: 'in_progress', title: 'Neues Content-Update', note: 'Aktuell in aktiver Entwicklung' },
            { status: 'planned', title: 'Community-Wünsche & neue Modi', note: 'Für das kommende Update geplant' },
          ],
        },
      };
    case 'blog':
      return {
        id,
        type: 'blog',
        visible: true,
        data: {
          heading: 'Blog & Dev-Updates',
          posts: [
            {
              title: `${gameTitle} – Willkommen auf unserer neuen Seite!`,
              date: new Date().toLocaleDateString('de-DE'),
              tag: 'NEWS',
              body: 'Hier teilen wir ab sofort regelmäßig Einblicke in neue Updates, Bugfixes und kommende Events.',
            },
          ],
        },
      };
    case 'faq':
      return {
        id,
        type: 'faq',
        visible: true,
        data: {
          heading: 'Häufige Fragen (FAQ)',
          items: [
            { question: 'Wie steuere ich das Spiel?', answer: 'Mit WASD / Pfeiltasten und Maus bzw. Leertaste.' },
            { question: 'Speichert mein Fortschritt?', answer: 'Ja, dein Fortschritt wird lokal oder im Konto gesichert.' },
          ],
        },
      };
  }
}

export function generateAiGameWebsite(
  prompt: string,
  gameTitle: string,
  genre = 'Indie'
): GameWebsiteConfig {
  const p = prompt.toLowerCase();

  let themeStyle: GameWebsiteConfig['themeStyle'] = 'modern';
  let accentColor = '#fa5c5c';
  if (p.includes('cyber') || p.includes('neon') || p.includes('sci-fi') || p.includes('space')) {
    themeStyle = 'cyber';
    accentColor = '#38bdf8';
  } else if (p.includes('retro') || p.includes('pixel') || p.includes('arcade')) {
    themeStyle = 'retro';
    accentColor = '#fbbf24';
  } else if (p.includes('winter') || p.includes('cozy') || p.includes('weihnacht') || p.includes('chill')) {
    themeStyle = 'cozy';
    accentColor = '#34d399';
  }

  const wantsAll =
    !p.includes('status') &&
    !p.includes('blog') &&
    !p.includes('roadmap') &&
    !p.includes('feature') &&
    !p.includes('faq');

  const blocks: WebsiteBlock[] = [];

  blocks.push({
    id: `hero-${Date.now()}`,
    type: 'hero',
    visible: true,
    data: {
      badge: `${genre.toUpperCase()} · OFFIZIELLE PAGE`,
      headline: `${gameTitle}`,
      subheadline: prompt.trim()
        ? `Erstellt für ${gameTitle}: ${prompt.trim().slice(0, 140)}`
        : `Die offizielle Heimat für ${gameTitle} — Updates, Status und Features auf einen Blick.`,
      ctaLabel: 'Direkt losspielen',
    },
  });

  if (wantsAll || p.includes('status') || p.includes('server') || p.includes('live')) {
    blocks.push(createEmptyBlock('status', gameTitle));
  }

  if (wantsAll || p.includes('feature') || p.includes('überblick') || p.includes('highlights')) {
    blocks.push(createEmptyBlock('features', gameTitle));
  }

  if (wantsAll || p.includes('roadmap') || p.includes('plan') || p.includes('zukunft')) {
    blocks.push(createEmptyBlock('roadmap', gameTitle));
  }

  if (wantsAll || p.includes('blog') || p.includes('news') || p.includes('post') || p.includes('devlog')) {
    blocks.push(createEmptyBlock('blog', gameTitle));
  }

  if (p.includes('faq') || p.includes('frage') || p.includes('hilfe') || p.includes('steuerung')) {
    blocks.push(createEmptyBlock('faq', gameTitle));
  }

  return {
    enabled: true,
    themeStyle,
    accentColor,
    blocks,
    updatedAt: new Date().toISOString(),
  };
}
