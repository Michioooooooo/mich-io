'use client';

export type ReportReason =
  | 'malware'
  | 'fake_download'
  | 'copyright'
  | 'inappropriate'
  | 'spam'
  | 'other';

export interface GameReport {
  id: string;
  game_id: string;
  game_slug: string;
  game_title: string;
  reason: ReportReason;
  details: string;
  created_at: string;
  status: 'open' | 'reviewed';
}

export const REPORT_REASONS: { id: ReportReason; icon: string; label: string; desc: string }[] = [
  {
    id: 'malware',
    icon: '🦠',
    label: 'Malware / Virus-Verdacht',
    desc: 'Schädliche Datei, Trojaner oder verdächtiger Installer',
  },
  {
    id: 'fake_download',
    icon: '🚫',
    label: 'Fake-Download / Betrug',
    desc: 'Download führt ins Leere, Phishing oder irreführender Kauf',
  },
  {
    id: 'copyright',
    icon: '©️',
    label: 'Urheberrechtsverletzung',
    desc: 'Gestohlenes Spiel oder unerlaubte Assets',
  },
  {
    id: 'inappropriate',
    icon: '⚠️',
    label: 'Unangemessener Inhalt',
    desc: 'Beleidigend, NSFW ohne Kennzeichnung oder illegal',
  },
  {
    id: 'spam',
    icon: '📢',
    label: 'Spam / Werbung',
    desc: 'Reine Werbeseite oder kaputter Platzhalter',
  },
];

const STORAGE_KEY = 'mich_game_reports_v1';

export function getLocalGameReports(): GameReport[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function submitGameReport(
  supabase: any,
  input: {
    gameId: string;
    gameSlug: string;
    gameTitle: string;
    reason: ReportReason;
    details: string;
  }
): Promise<{ ok: boolean }> {
  const report: GameReport = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    game_id: input.gameId,
    game_slug: input.gameSlug,
    game_title: input.gameTitle,
    reason: input.reason,
    details: input.details.trim(),
    created_at: new Date().toISOString(),
    status: 'open',
  };

  if (typeof window !== 'undefined') {
    try {
      const existing = getLocalGameReports();
      localStorage.setItem(STORAGE_KEY, JSON.stringify([report, ...existing].slice(0, 100)));
    } catch {}
  }

  try {
    await supabase.from('game_reports').insert({
      game_id: input.gameId,
      game_slug: input.gameSlug,
      game_title: input.gameTitle,
      reason: input.reason,
      details: input.details.trim(),
    });
  } catch {
    // Fallback to localStorage already persisted above
  }

  return { ok: true };
}
