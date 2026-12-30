'use client';

import { useEffect, useRef, useState } from 'react';
import { addCoins, getCoinsBalance, playCoinSound } from '@/lib/coinsStore';
import { getBankState, getBankVipTier } from '@/lib/bankStore';
import { getUserAchievementStats, unlockAchievement } from '@/lib/achievementsStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import type { OsWallpaperId } from '@/components/OsWallpaperCanvas';

export interface OsSimpleGame {
  id: string;
  slug: string;
  title: string;
  genre: string;
  cover_url?: string | null;
}

interface OsTerminalAppProps {
  username: string;
  games: OsSimpleGame[];
  onOpenApp: (appId: string) => void;
  onPlayGame: (game: OsSimpleGame) => void;
  onChangeWallpaper: (wp: OsWallpaperId) => void;
}

interface TermLine {
  id: number;
  kind: 'cmd' | 'out' | 'ok' | 'err' | 'ascii';
  text: string;
}

const BONUS_FLAG = 'mich_os_terminal_bonus_v1';

export default function OsTerminalApp({
  username,
  games,
  onOpenApp,
  onPlayGame,
  onChangeWallpaper,
}: OsTerminalAppProps) {
  const [lines, setLines] = useState<TermLine[]>([
    {
      id: 1,
      kind: 'ascii',
      text: ' __  __ ___ ____ _   _   ___ ___    ___  ____ \n|  \\/  |_ _/ ___| | | | |_ _/ _ \\  / _ \\/ ___|\n| |\\/| || | |   | |_| |  | | | | || | | \\___ \\\n| |  | || | |___|  _  |  | | |_| || |_| |___) |\n|_|  |_|___\\____|_| |_| |___\\___(_)___/|____/ ',
    },
    { id: 2, kind: 'ok', text: 'mich.io OS Kernel v3.0 bereit. Tippe "help" für alle Befehle!' },
  ]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const push = (entries: Omit<TermLine, 'id'>[]) => {
    setLines((prev) => {
      let nextId = prev.length > 0 ? prev[prev.length - 1].id + 1 : 1;
      return [...prev, ...entries.map((e) => ({ ...e, id: nextId++ }))].slice(-120);
    });
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    setHistory((prev) => [trimmed, ...prev].slice(0, 40));
    setHistIdx(-1);

    const [cmdRaw, ...rest] = trimmed.split(/\s+/);
    const cmd = cmdRaw.toLowerCase();
    const arg = rest.join(' ').trim();

    push([{ kind: 'cmd', text: `${username || 'guest'}@mich-os:~$ ${trimmed}` }]);

    if (cmd === 'help' || cmd === '?') {
      push([
        { kind: 'out', text: 'Verfügbare Befehle:' },
        { kind: 'out', text: '  neofetch / status   — Zeigt System- & Account-Daten' },
        { kind: 'out', text: '  games               — Listet alle Spiele auf mich.io auf' },
        { kind: 'out', text: '  play <name>         — Startet ein Spiel im eigenen OS-Fenster' },
        { kind: 'out', text: '  open <app>          — Öffnet App (store, bank, tv, shop, locker, sites, tycoon, sky, notes, settings)' },
        { kind: 'out', text: '  wallpaper <id>      — cyber | matrix | fireworks | nullpunkt | aurora' },
        { kind: 'out', text: '  matrix / fireworks  — Schneller Wallpaper-Wechsel' },
        { kind: 'out', text: '  calc <2+2*5>        — Taschenrechner' },
        { kind: 'out', text: '  bonus               — Geheimer Terminal-Code (+500 🪙 einmalig)' },
        { kind: 'out', text: '  clear               — Konsole leeren' },
      ]);
      return;
    }

    if (cmd === 'clear' || cmd === 'cls') {
      setLines([]);
      return;
    }

    if (cmd === 'neofetch' || cmd === 'status' || cmd === 'coins') {
      const coins = getCoinsBalance();
      const bank = getBankState();
      const vip = getBankVipTier(bank.vaultBalance).current;
      const ach = getUserAchievementStats();
      push([
        { kind: 'ok', text: `USER:      @${username || 'Gast'}` },
        { kind: 'out', text: `OS:        mich.io Gaming OS v3.0 (Multi-Window Web Kernel)` },
        { kind: 'out', text: `WALLET:    ${coins.toLocaleString('de-DE')} 🪙 MichCoins` },
        { kind: 'out', text: `TRESOR:    ${bank.vaultBalance.toLocaleString('de-DE')} 🪙 (${vip.name})` },
        { kind: 'out', text: `LEVEL:     Lv.${ach.level} (${ach.totalXp.toLocaleString('de-DE')} XP · ${ach.unlockedCount}/${ach.totalAchievements} Trophäen)` },
        { kind: 'out', text: `KATALOG:   ${games.length} veröffentlichte Spiele verfügbar` },
      ]);
      return;
    }

    if (cmd === 'games' || cmd === 'ls') {
      if (games.length === 0) {
        push([{ kind: 'out', text: 'Keine Spiele geladen. Probiere "open tycoon" oder "open sky".' }]);
      } else {
        push([
          { kind: 'ok', text: `Spiele auf mich.io (${games.length}):` },
          ...games.map((g) => ({
            kind: 'out' as const,
            text: `  • ${g.title}  [slug: ${g.slug}] (${g.genre})`,
          })),
          { kind: 'out', text: 'Tipp: Tippe "play <slug>" um ein Spiel direkt im Fenster zu öffnen!' },
        ]);
      }
      return;
    }

    if (cmd === 'play') {
      if (!arg) {
        push([{ kind: 'err', text: 'Bitte Spielnamen angeben, z. B. "play mineblock" oder "play tycoon".' }]);
        return;
      }
      const q = arg.toLowerCase();
      if (q.includes('tycoon') || q.includes('bank')) {
        onOpenApp('tycoon');
        push([{ kind: 'ok', text: '▶ Starte MichBank Tycoon 2D im eigenen Fenster...' }]);
        return;
      }
      if (q.includes('silvester') || q.includes('sky')) {
        onOpenApp('sky');
        push([{ kind: 'ok', text: '▶ Starte Silvester Sky-Show 2027 im eigenen Fenster...' }]);
        return;
      }
      const found = games.find(
        (g) => g.slug.toLowerCase().includes(q) || g.title.toLowerCase().includes(q)
      );
      if (found) {
        onPlayGame(found);
        push([{ kind: 'ok', text: `▶ Starte "${found.title}" in neuem OS-Fenster...` }]);
      } else {
        push([{ kind: 'err', text: `Spiel "${arg}" nicht gefunden. Tippe "games" für die Liste.` }]);
      }
      return;
    }

    if (cmd === 'open') {
      const valid = [
        'store', 'bank', 'tv', 'shop', 'locker', 'sites', 'tycoon', 'sky',
        'notes', 'settings', 'launcher', 'library', 'pass', 'news',
        'tournaments', 'workshop', 'friends', 'dashboard', 'upload', 'auth',
      ];
      const target = arg.toLowerCase();
      if (valid.includes(target)) {
        onOpenApp(target);
        push([{ kind: 'ok', text: `✓ Fenster "${target}" geöffnet.` }]);
      } else {
        push([{ kind: 'err', text: `Unbekannte App "${arg}". Verfügbar: ${valid.join(', ')}` }]);
      }
      return;
    }

    if (cmd === 'matrix' || cmd === 'fireworks' || cmd === 'cyber' || cmd === 'nullpunkt' || cmd === 'aurora') {
      onChangeWallpaper(cmd);
      push([{ kind: 'ok', text: `🎨 Live-Wallpaper gewechselt auf "${cmd}"!` }]);
      return;
    }

    if (cmd === 'wallpaper' || cmd === 'wp') {
      const wp = arg.toLowerCase() as OsWallpaperId;
      if (['cyber', 'matrix', 'fireworks', 'nullpunkt', 'aurora'].includes(wp)) {
        onChangeWallpaper(wp);
        push([{ kind: 'ok', text: `🎨 Live-Wallpaper aktiv: ${wp}` }]);
      } else {
        push([{ kind: 'err', text: 'Gültig: cyber, matrix, fireworks, nullpunkt, aurora' }]);
      }
      return;
    }

    if (cmd === 'calc') {
      if (!arg || !/^[0-9+\-*/().\s%]+$/.test(arg)) {
        push([{ kind: 'err', text: 'Ungültiger Ausdruck. Beispiel: calc (120 + 80) * 3' }]);
        return;
      }
      try {
        // Safe numeric expression evaluation after strict character whitelist above
        const result = Function(`"use strict"; return (${arg});`)();
        push([{ kind: 'ok', text: `= ${result}` }]);
      } catch {
        push([{ kind: 'err', text: 'Rechenfehler.' }]);
      }
      return;
    }

    if (cmd === 'bonus' || cmd === 'hack') {
      try {
        if (localStorage.getItem(BONUS_FLAG) === '1') {
          push([{ kind: 'err', text: 'Du hast den geheimen OS-Terminal-Bonus (+500 🪙) bereits abgeholt!' }]);
          return;
        }
        localStorage.setItem(BONUS_FLAG, '1');
      } catch {}
      addCoins(500);
      playCoinSound();
      syncStateToSupabaseAccount().catch(() => {});
      unlockAchievement('mich_os_hacker', {
        title: 'mich.io OS Hacker',
        description: 'Geheimen Terminal-Bonus in mich.io OS entdeckt!',
        icon: '💻',
        rarity: 'gold',
        xp: 200,
      });
      push([
        { kind: 'ok', text: '🔓 ROOT-ACCESS GEWÄHRT! +500 🪙 MichCoins + Trophäe "mich.io OS Hacker" freigeschaltet!' },
      ]);
      return;
    }

    push([{ kind: 'err', text: `Unbekannter Befehl: "${cmd}". Tippe "help" für Hilfe.` }]);
  };

  return (
    <div className="h-full flex flex-col bg-[#04080f] text-emerald-300 font-mono text-xs p-3 select-text">
      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
        {lines.map((l) => (
          <div
            key={l.id}
            className={
              l.kind === 'ascii'
                ? 'text-[#66c0f4] whitespace-pre leading-tight text-[10px] sm:text-[11px] mb-2'
                : l.kind === 'cmd'
                ? 'text-white font-bold pt-1'
                : l.kind === 'ok'
                ? 'text-[#beee11]'
                : l.kind === 'err'
                ? 'text-rose-400'
                : 'text-emerald-200/90 whitespace-pre-wrap'
            }
          >
            {l.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runCommand(input);
          setInput('');
        }}
        className="mt-2 pt-2 border-t border-emerald-500/25 flex items-center gap-2 shrink-0"
      >
        <span className="text-[#66c0f4] font-bold shrink-0">{username || 'guest'}@mich-os:~$</span>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' && history.length > 0) {
              e.preventDefault();
              const next = Math.min(history.length - 1, histIdx + 1);
              setHistIdx(next);
              setInput(history[next] || '');
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              const next = histIdx - 1;
              setHistIdx(next);
              setInput(next >= 0 ? history[next] || '' : '');
            }
          }}
          autoFocus
          placeholder="help, neofetch, play mineblock, matrix, bonus..."
          className="flex-1 bg-transparent text-white outline-none placeholder:text-emerald-500/40"
        />
      </form>
    </div>
  );
}
