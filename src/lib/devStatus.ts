export type DevStatus =
  | 'released'
  | 'in_development'
  | 'prototype'
  | 'on_hold'
  | 'canceled';

export interface DevStatusConfig {
  id: DevStatus;
  label: string;
  shortLabel: string;
  icon: string;
  description: string;
  badgeClass: string;
  textColor: string;
}

export const DEV_STATUS_OPTIONS: DevStatusConfig[] = [
  {
    id: 'released',
    label: 'Veröffentlicht',
    shortLabel: 'Veröffentlicht',
    icon: '✅',
    description: 'Das Spiel ist fertig und regulär veröffentlicht.',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    textColor: 'text-emerald-400',
  },
  {
    id: 'in_development',
    label: 'In Entwicklung',
    shortLabel: 'In Entwicklung',
    icon: '🔨',
    description: 'Es wird aktiv an neuen Updates und Inhalten gearbeitet.',
    badgeClass: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/50',
    textColor: 'text-indigo-400',
  },
  {
    id: 'prototype',
    label: 'Prototyp / Alpha',
    shortLabel: 'Prototyp',
    icon: '🧪',
    description: 'Frühe Testversion oder Tech-Demo zum Ausprobieren.',
    badgeClass: 'bg-purple-500/25 text-purple-200 border-purple-400/50',
    textColor: 'text-purple-400',
  },
  {
    id: 'on_hold',
    label: 'Pausiert (On Hold)',
    shortLabel: 'Pausiert',
    icon: '⏸️',
    description: 'Die Weiterentwicklung ruht vorübergehend.',
    badgeClass: 'bg-zinc-500/25 text-zinc-200 border-zinc-400/40',
    textColor: 'text-zinc-300',
  },
  {
    id: 'canceled',
    label: 'Eingestellt',
    shortLabel: 'Eingestellt',
    icon: '❌',
    description: 'Die Entwicklung an diesem Spiel wurde beendet.',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    textColor: 'text-rose-400',
  },
];

export function getDevStatusConfig(status?: string | null): DevStatusConfig {
  return (
    DEV_STATUS_OPTIONS.find((s) => s.id === status) || DEV_STATUS_OPTIONS[0]
  );
}
