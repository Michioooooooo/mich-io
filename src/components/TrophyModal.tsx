'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Achievement,
  RARITY_CONFIG,
} from '@/lib/achievements';
import {
  getAllAchievements,
  getUnlockedAchievements,
  getUserAchievementStats,
  unlockAchievement,
  resetAchievements,
} from '@/lib/achievementsStore';
import {
  Trophy,
  X,
  Lock,
  CheckCircle2,
  Zap,
  RotateCcw,
} from 'lucide-react';

interface TrophyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function TrophyModal({ isOpen, onClose }: TrophyModalProps) {
  const [mounted, setMounted] = useState(false);
  const [stats, setStats] = useState(getUserAchievementStats());
  const [unlockedList, setUnlockedList] = useState(getUnlockedAchievements());
  const [filter, setFilter] = useState<'all' | 'platform' | 'games' | 'unlocked' | 'locked'>('all');

  useEffect(() => {
    setMounted(true);
  }, []);

  const refreshData = () => {
    setStats(getUserAchievementStats());
    setUnlockedList(getUnlockedAchievements());
  };

  useEffect(() => {
    refreshData();
    const handleUpdate = () => refreshData();
    window.addEventListener('mich-achievement-unlocked', handleUpdate);
    return () => {
      window.removeEventListener('mich-achievement-unlocked', handleUpdate);
    };
  }, []);

  if (!isOpen || !mounted) return null;

  const allAchievementsList = getAllAchievements();

  const filteredAchievements = allAchievementsList.filter((ach) => {
    const isUnlocked = unlockedList.some((u) => u.id === ach.id);
    if (filter === 'platform') return !ach.gameSlug;
    if (filter === 'games') return !!ach.gameSlug;
    if (filter === 'unlocked') return isUnlocked;
    if (filter === 'locked') return !isUnlocked;
    return true;
  });

  const handleTestUnlock = () => {
    const nextLocked = allAchievementsList.find(
      (ach) => !unlockedList.some((u) => u.id === ach.id)
    );
    if (nextLocked) {
      unlockAchievement(nextLocked.id);
    } else {
      alert('Alle Trophäen sind bereits freigeschaltet!');
    }
  };

  const handleReset = () => {
    if (confirm('Möchtest du wirklich alle freigeschalteten Trophäen zurücksetzen?')) {
      resetAchievements();
      refreshData();
    }
  };

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md overflow-y-auto p-4 sm:p-6 flex items-center justify-center animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-2xl bg-[#141422] border border-white/15 rounded-3xl p-5 sm:p-7 shadow-2xl my-auto flex flex-col max-h-[85vh] text-white overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-[#fa5c5c] flex items-center justify-center text-white shadow-lg shadow-amber-400/20 shrink-0">
              <Trophy className="w-5 h-5 fill-white" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-white tracking-tight flex items-center gap-2">
                Trophäen-Kabinett & Gamer-Level
              </h3>
              <p className="text-xs text-zinc-400">
                Schalte Erfolge frei und steigere deinen mich.io Gamer-Rang.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Level & Stats Banner */}
        <div className="mt-4 p-4 rounded-2xl bg-[#1a1a2b] border border-white/10 shrink-0 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Level Badge & XP */}
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-amber-400/15 border border-amber-400/40 flex flex-col items-center justify-center shadow-inner shrink-0">
                <span className="text-[9px] font-black uppercase text-amber-400 tracking-wider">
                  LEVEL
                </span>
                <span className="text-xl font-black text-white leading-none">
                  {stats.level}
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-white text-sm">
                    Gamer Rang #{stats.level}
                  </span>
                  <span className="text-[11px] bg-amber-400/20 text-amber-300 font-bold px-2 py-0.5 rounded-full border border-amber-400/30">
                    {stats.totalXp} XP
                  </span>
                </div>
                <div className="w-44 sm:w-56 bg-black/60 h-1.5 rounded-full overflow-hidden mt-1.5 border border-white/10">
                  <div
                    style={{ width: `${stats.progressPercent}%` }}
                    className="h-full bg-gradient-to-r from-amber-400 to-[#fa5c5c] rounded-full transition-all duration-500"
                  />
                </div>
                <span className="text-[10px] text-zinc-400 block mt-0.5">
                  {stats.currentLevelXp} / {stats.nextLevelXp} XP bis Level {stats.level + 1}
                </span>
              </div>
            </div>

            {/* Trophies breakdown */}
            <div className="flex items-center gap-2 bg-black/40 px-3 py-2 rounded-xl border border-white/5 shrink-0 self-start sm:self-auto">
              <div className="text-center px-1.5">
                <span className="block text-xs font-black text-[#00e5ff]">
                  {stats.platinum}
                </span>
                <span className="text-[9px] uppercase font-bold text-zinc-400">
                  Platin
                </span>
              </div>
              <div className="w-px h-5 bg-white/10" />
              <div className="text-center px-1.5">
                <span className="block text-xs font-black text-[#ffd700]">
                  {stats.gold}
                </span>
                <span className="text-[9px] uppercase font-bold text-zinc-400">
                  Gold
                </span>
              </div>
              <div className="w-px h-5 bg-white/10" />
              <div className="text-center px-1.5">
                <span className="block text-xs font-black text-[#c0c0c0]">
                  {stats.silver}
                </span>
                <span className="text-[9px] uppercase font-bold text-zinc-400">
                  Silber
                </span>
              </div>
              <div className="w-px h-5 bg-white/10" />
              <div className="text-center px-1.5">
                <span className="block text-xs font-black text-[#cd7f32]">
                  {stats.bronze}
                </span>
                <span className="text-[9px] uppercase font-bold text-zinc-400">
                  Bronze
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Tabs & Test Tools */}
        <div className="flex items-center justify-between gap-2 mt-4 pb-1 shrink-0">
          <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/10 text-xs">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                filter === 'all'
                  ? 'bg-[#fa5c5c] text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Alle ({allAchievementsList.length})
            </button>
            <button
              onClick={() => setFilter('platform')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                filter === 'platform'
                  ? 'bg-[#fa5c5c] text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Plattform
            </button>
            <button
              onClick={() => setFilter('games')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                filter === 'games'
                  ? 'bg-[#fa5c5c] text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Spiele
            </button>
            <button
              onClick={() => setFilter('unlocked')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                filter === 'unlocked'
                  ? 'bg-emerald-500 text-black shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Freigeschaltet
            </button>
            <button
              onClick={() => setFilter('locked')}
              className={`px-3 py-1 rounded-lg font-bold transition-all ${
                filter === 'locked'
                  ? 'bg-white/15 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Offen
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTestUnlock}
              title="Schalte die nächste gesperrte Trophäe testweise frei"
              className="text-xs bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 px-3 py-1 rounded-xl font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Test-Freischaltung</span>
            </button>
            <button
              onClick={handleReset}
              title="Alle Trophäen zurücksetzen"
              className="p-1 text-zinc-500 hover:text-red-400 hover:bg-white/5 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Achievements List */}
        <div className="mt-3 overflow-y-auto pr-2 space-y-2.5 flex-1">
          {filteredAchievements.map((achievement) => {
            const unlockedItem = unlockedList.find((u) => u.id === achievement.id);
            const isUnlocked = !!unlockedItem;
            const rarity = RARITY_CONFIG[achievement.rarity];

            return (
              <div
                key={achievement.id}
                className={`relative rounded-xl border p-3.5 transition-all flex items-center justify-between gap-3.5 ${
                  isUnlocked
                    ? `bg-[#18182b] ${rarity.border} ${rarity.shadow} shadow-md`
                    : 'bg-[#151522] border-white/10 hover:border-white/20'
                }`}
              >
                {/* Left: Icon & Info */}
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    style={{
                      borderColor: isUnlocked ? rarity.color : 'rgba(255,255,255,0.1)',
                    }}
                    className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center shrink-0 text-xl select-none ${
                      isUnlocked ? rarity.bg : 'bg-black/40 text-zinc-500'
                    }`}
                  >
                    {isUnlocked ? achievement.icon : <Lock className="w-4 h-4 text-zinc-500" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4
                        className={`text-sm font-bold ${
                          isUnlocked ? 'text-white' : 'text-zinc-200'
                        }`}
                      >
                        {achievement.title}
                      </h4>
                      <span
                        style={{ color: rarity.color }}
                        className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-black/40 border border-white/10"
                      >
                        {rarity.label}
                      </span>
                      {achievement.gameTitle && (
                        <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-zinc-300 font-semibold">
                          {achievement.gameTitle}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-zinc-400 mt-0.5 leading-snug line-clamp-2">
                      {achievement.description}
                    </p>

                    {isUnlocked && unlockedItem?.unlockedAt && (
                      <span className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1 font-semibold">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                        Freigeschaltet am{' '}
                        {new Date(unlockedItem.unlockedAt).toLocaleDateString()}{' '}
                        {new Date(unlockedItem.unlockedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </div>
                </div>

                {/* Right: XP / Status */}
                <div className="shrink-0 text-right">
                  <span
                    className={`inline-block text-xs font-black px-2.5 py-1 rounded-lg border ${
                      isUnlocked
                        ? 'bg-amber-400/15 border-amber-400/30 text-amber-300'
                        : 'bg-white/5 border-white/10 text-zinc-400'
                    }`}
                  >
                    +{achievement.xp} XP
                  </span>

                  {!isUnlocked && (
                    <button
                      onClick={() => unlockAchievement(achievement.id)}
                      className="block mt-1 text-[10px] font-semibold text-zinc-400 hover:text-amber-300 hover:underline cursor-pointer"
                    >
                      Freischalten
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}
