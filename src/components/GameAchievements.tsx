'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Achievement,
  ACHIEVEMENTS,
  RARITY_CONFIG,
} from '@/lib/achievements';
import {
  getAllAchievements,
  getUnlockedAchievements,
  unlockAchievement,
  fetchGameCustomAchievements,
} from '@/lib/achievementsStore';
import { Trophy, Lock, CheckCircle2, Sparkles, Plus, Code, HelpCircle } from 'lucide-react';

interface GameAchievementsProps {
  gameId?: string;
  gameSlug: string;
  gameTitle: string;
  accentColor?: string;
  isOwner?: boolean;
}

export default function GameAchievements({
  gameId,
  gameSlug,
  gameTitle,
  accentColor = '#fa5c5c',
  isOwner = false,
}: GameAchievementsProps) {
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [customAchievements, setCustomAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshUnlocked = () => {
    const list = getUnlockedAchievements();
    setUnlockedIds(list.map((u) => u.id));
  };

  useEffect(() => {
    refreshUnlocked();
    const handleUpdate = () => refreshUnlocked();
    window.addEventListener('mich-achievement-unlocked', handleUpdate);
    return () => {
      window.removeEventListener('mich-achievement-unlocked', handleUpdate);
    };
  }, []);

  // Fetch custom achievements for this game
  useEffect(() => {
    if (!gameId) return;
    setLoading(true);
    fetchGameCustomAchievements(gameId, gameSlug, gameTitle)
      .then((res) => {
        setCustomAchievements(res);
      })
      .catch((err) => {
        console.warn('Could not load custom game achievements:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [gameId, gameSlug, gameTitle]);

  // Combine static achievements with custom developer achievements for this game
  const staticForThisGame = ACHIEVEMENTS.filter(
    (a) => a.gameSlug === gameSlug || a.id === 'play-first-game' || a.id === 'fullscreen-master'
  );

  // Avoid duplicates between static and custom
  const combinedMap = new Map<string, Achievement>();
  staticForThisGame.forEach((a) => combinedMap.set(a.id, a));
  customAchievements.forEach((c) => combinedMap.set(c.id, c));

  const gameAchievements = Array.from(combinedMap.values());

  if (gameAchievements.length === 0 && !isOwner) return null;

  const unlockedCount = gameAchievements.filter((a) =>
    unlockedIds.includes(a.id)
  ).length;

  return (
    <div className="bg-black/25 backdrop-blur-md border border-white/10 rounded-2xl p-6 sm:p-8 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div
            style={{ backgroundColor: `${accentColor}20`, borderColor: `${accentColor}40` }}
            className="w-10 h-10 rounded-xl border flex items-center justify-center text-white shrink-0"
          >
            <Trophy className="w-5 h-5" style={{ color: accentColor }} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <span>Trophäen & Abzeichen</span>
              {customAchievements.length > 0 && (
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400/15 text-amber-400 border border-amber-400/30 px-2 py-0.5 rounded-full">
                  {customAchievements.length} Eigene Trophäen
                </span>
              )}
            </h3>
            <p className="text-xs text-zinc-400">
              Spiele {gameTitle} im Browser und schalte Trophäen frei.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-xs font-bold text-zinc-300 bg-white/5 border border-white/10 px-3 py-1 rounded-full">
            {unlockedCount} / {gameAchievements.length} Freigeschaltet
          </span>

          {isOwner && gameId && (
            <Link
              href={`/dashboard/edit/${gameId}#achievements`}
              className="text-xs font-bold text-white px-3 py-1 rounded-full border border-white/15 bg-white/10 hover:bg-white/20 transition-all flex items-center gap-1 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Erfolge verwalten</span>
            </Link>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {gameAchievements.map((ach) => {
          const isUnlocked = unlockedIds.includes(ach.id);
          const isHiddenSecret = ach.isSecret && !isUnlocked;
          const rarity = RARITY_CONFIG[ach.rarity];

          return (
            <div
              key={ach.id}
              className={`relative rounded-xl border p-3.5 transition-all flex items-center gap-3.5 ${
                isUnlocked
                  ? `bg-[#141422]/90 ${rarity.border} ${rarity.shadow} shadow-md`
                  : 'bg-[#0f0f18]/60 border-white/5 opacity-75 hover:opacity-95'
              }`}
            >
              {/* Icon */}
              <div
                style={{
                  borderColor: isUnlocked ? rarity.color : 'rgba(255,255,255,0.1)',
                }}
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 text-xl select-none ${
                  isUnlocked ? rarity.bg : 'bg-black/40 grayscale'
                }`}
              >
                {isUnlocked ? (
                  ach.icon
                ) : isHiddenSecret ? (
                  <HelpCircle className="w-5 h-5 text-zinc-500" />
                ) : (
                  <Lock className="w-4 h-4 text-zinc-500" />
                )}
              </div>

              {/* Text */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h4
                    className={`text-xs font-extrabold truncate ${
                      isUnlocked ? 'text-white' : 'text-zinc-300'
                    }`}
                  >
                    {isHiddenSecret ? '??? Geheimer Erfolg' : ach.title}
                  </h4>
                  <span
                    style={{ color: rarity.color }}
                    className="text-[9px] font-black uppercase shrink-0"
                  >
                    • {rarity.label}
                  </span>

                  {ach.isCustom && (
                    <span className="text-[8px] uppercase tracking-wider font-extrabold bg-blue-500/15 text-blue-300 border border-blue-500/30 px-1.5 py-0.2 rounded shrink-0">
                      Entwickler
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-zinc-400 line-clamp-1 mt-0.5">
                  {isHiddenSecret
                    ? 'Dieser Erfolg wird erst im Spiel enthüllt.'
                    : ach.description}
                </p>

                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] font-bold text-amber-400">
                    +{ach.xp} XP
                  </span>

                  {!isUnlocked ? (
                    <button
                      onClick={() => unlockAchievement(ach.id)}
                      className="text-[10px] text-zinc-400 hover:text-white underline cursor-pointer"
                    >
                      Freischalten
                    </button>
                  ) : (
                    <span className="text-[10px] text-emerald-400 flex items-center gap-0.5 font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      Erreicht
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
