'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Achievement,
  RARITY_CONFIG,
} from '@/lib/achievements';
import {
  getAllAchievements,
  getUnlockedAchievements,
  getUserAchievementStats,
  unlockAchievement,
} from '@/lib/achievementsStore';
import {
  getCoinsBalance,
  getEquippedTitleItem,
  ShopItem,
} from '@/lib/coinsStore';
import { Trophy, Award, Sparkles, CheckCircle2, ShoppingBag } from 'lucide-react';
import TrophyModal from '@/components/TrophyModal';

interface ProfileTrophyShowcaseProps {
  accentColor?: string;
  isOwner?: boolean;
}

export default function ProfileTrophyShowcase({
  accentColor = '#fa5c5c',
  isOwner = false,
}: ProfileTrophyShowcaseProps) {
  const [stats, setStats] = useState(getUserAchievementStats());
  const [unlockedList, setUnlockedList] = useState(getUnlockedAchievements());
  const [coins, setCoins] = useState(0);
  const [equippedTitle, setEquippedTitle] = useState<ShopItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    // If visiting another user's profile, unlock 'creator-fan' achievement
    if (!isOwner) {
      unlockAchievement('creator-fan');
    }

    const refresh = () => {
      setStats(getUserAchievementStats());
      setUnlockedList(getUnlockedAchievements());
      setCoins(getCoinsBalance());
      setEquippedTitle(getEquippedTitleItem());
    };
    refresh();

    window.addEventListener('mich-achievement-unlocked', refresh);
    window.addEventListener('mich-coins-updated', refresh);
    return () => {
      window.removeEventListener('mich-achievement-unlocked', refresh);
      window.removeEventListener('mich-coins-updated', refresh);
    };
  }, [isOwner]);

  const unlockedAchievements = getAllAchievements().filter((a) =>
    unlockedList.some((u) => u.id === a.id)
  );

  return (
    <div className="bg-[#181826]/90 backdrop-blur-md border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl mt-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shadow-md">
            <Trophy className="w-5 h-5 fill-amber-400" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-tight flex flex-wrap items-center gap-2">
              <span>Trophäen-Vitrine & Gamer-Rang</span>
              {equippedTitle && (
                <span
                  style={{
                    color: equippedTitle.badgeColor || '#fbbf24',
                    borderColor: `${equippedTitle.badgeColor || '#fbbf24'}50`,
                    backgroundColor: `${equippedTitle.badgeColor || '#fbbf24'}15`,
                  }}
                  className="text-[11px] font-black px-2.5 py-0.5 rounded-full border flex items-center gap-1"
                >
                  <span>{equippedTitle.icon}</span>
                  <span>{equippedTitle.name}</span>
                </span>
              )}
            </h3>
            <p className="text-xs text-zinc-400">
              Freigeschaltete Auszeichnungen und Erfolge auf mich.io
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-xl border border-white/10 text-xs">
            <span className="text-amber-400 font-extrabold">Level {stats.level}</span>
            <span className="text-zinc-500">•</span>
            <span className="text-zinc-300 font-semibold">{stats.totalXp} XP</span>
          </div>

          {isOwner && (
            <Link
              href="/shop"
              className="flex items-center gap-1.5 bg-sky-400/15 hover:bg-sky-400/25 border border-sky-400/30 text-sky-300 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span className="line-through opacity-75">Shop</span>
            </Link>
          )}

          <button
            onClick={() => setIsModalOpen(true)}
            style={{ backgroundColor: accentColor }}
            className="px-4 py-1.5 rounded-xl text-xs font-bold text-white shadow-md hover:scale-105 transition-all cursor-pointer"
          >
            Alle ansehen ({unlockedAchievements.length})
          </button>
        </div>
      </div>

      {/* Badges Carousel / Grid */}
      <div className="mt-5">
        {unlockedAchievements.length === 0 ? (
          <div className="text-center py-8 text-zinc-400 text-xs bg-black/20 rounded-xl border border-white/5 p-4">
            <Award className="w-8 h-8 text-zinc-600 mx-auto mb-2 opacity-50" />
            <p className="font-semibold text-zinc-300">Noch keine Trophäen errungen</p>
            <p className="mt-0.5">Spiele ein Spiel im Browser, um dein erstes Abzeichen freizuschalten!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {unlockedAchievements.slice(0, 6).map((ach) => {
              const rarity = RARITY_CONFIG[ach.rarity];
              return (
                <div
                  key={ach.id}
                  onClick={() => setIsModalOpen(true)}
                  className={`relative p-3 rounded-xl border ${rarity.border} ${rarity.bg} flex flex-col items-center text-center group cursor-pointer hover:scale-105 transition-all shadow-sm`}
                >
                  <span className="text-2xl select-none mb-1 group-hover:scale-110 transition-transform">
                    {ach.icon}
                  </span>
                  <span className="text-xs font-bold text-white truncate max-w-full">
                    {ach.title}
                  </span>
                  <span
                    style={{ color: rarity.color }}
                    className="text-[9px] font-black uppercase mt-0.5"
                  >
                    {rarity.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <TrophyModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}
