'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  ADVENT_DOORS,
  AdventDoor,
  canOpenAdventDay,
  getOpenedAdventDays,
  openAdventDoor,
} from '@/lib/adventStore';
import { Gift, Lock, Check, Sparkles, ArrowLeft, ShoppingBag } from 'lucide-react';

type DoorFilter = 'all' | 'available' | 'opened' | 'locked';

export default function AdventCalendarPage() {
  const [openedDays, setOpenedDays] = useState<number[]>([]);
  const [filter, setFilter] = useState<DoorFilter>('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [lastOpenedDoor, setLastOpenedDoor] = useState<AdventDoor | null>(null);

  const refresh = () => {
    setOpenedDays(getOpenedAdventDays());
  };

  useEffect(() => {
    refresh();
    window.addEventListener('mich-coins-updated', refresh);
    return () => window.removeEventListener('mich-coins-updated', refresh);
  }, []);

  const handleOpen = (day: number) => {
    const res = openAdventDoor(day);
    if (res.success && res.door) {
      setLastOpenedDoor(res.door);
      setFeedback({
        type: 'success',
        text: `🎄 Türchen ${day} geöffnet: ${res.door.rewardText}!`,
      });
      refresh();
    } else {
      setFeedback({
        type: 'error',
        text: res.error || 'Türchen kann noch nicht geöffnet werden.',
      });
    }
  };

  const availableCount = useMemo(
    () => ADVENT_DOORS.filter((d) => !openedDays.includes(d.day) && canOpenAdventDay(d.day)).length,
    [openedDays]
  );

  const filteredDoors = useMemo(() => {
    return ADVENT_DOORS.filter((door) => {
      const isOpened = openedDays.includes(door.day);
      const isUnlocked = canOpenAdventDay(door.day);
      if (filter === 'available') return !isOpened && isUnlocked;
      if (filter === 'opened') return isOpened;
      if (filter === 'locked') return !isOpened && !isUnlocked;
      return true;
    });
  }, [filter, openedDays]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Festive Bento Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#2b1019] via-[#161626] to-[#0f2220] border border-amber-400/25 p-6 sm:p-8 shadow-2xl flex flex-col justify-between">
          <div className="absolute -right-12 -top-12 w-64 h-64 bg-red-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -left-12 -bottom-12 w-56 h-56 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Startseite</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/20 border border-red-400/35 text-red-200 text-[11px] font-black uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>1. bis 24. Dezember</span>
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
              Der <span className="text-amber-300">mich.io</span> Adventskalender
            </h1>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl">
              Öffne jeden Tag ein Türchen und sichere dir{' '}
              <strong className="text-emerald-300">2x XP-Booster</strong> und exklusive{' '}
              <strong className="text-red-300">Weihnachts-Cosmetics</strong>!
            </p>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2.5">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 bg-sky-400/15 hover:bg-sky-400/25 border border-sky-400/30 px-3.5 py-2 rounded-xl transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Zum Weihnachts-<span className="line-through opacity-75">Shop</span></span>
            </Link>
            <Link
              href="/gift"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-200 bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/30 px-3.5 py-2 rounded-xl transition-colors"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Geschenk-Codes einlösen</span>
            </Link>
          </div>
        </div>

        {/* Right Progress Bento Card */}
        <div className="lg:col-span-4 rounded-3xl bg-[#141422]/90 border border-white/10 p-6 shadow-2xl flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-black uppercase tracking-wider text-zinc-400">
              Dein Kalender-Fortschritt
            </div>
            <div className="flex items-baseline gap-2 mt-2">
              <span className="text-4xl font-black text-amber-300">{openedDays.length}</span>
              <span className="text-sm font-bold text-zinc-400">/ 24 Türchen</span>
            </div>
            <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${(openedDays.length / 24) * 100}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
              <div className="text-[11px] font-bold text-zinc-400">Heute bereit</div>
              <div className="text-2xl font-black text-emerald-300 mt-0.5">{availableCount}</div>
            </div>
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
              <div className="text-[11px] font-bold text-zinc-400">Noch verschlossen</div>
              <div className="text-2xl font-black text-zinc-200 mt-0.5">
                {Math.max(0, 24 - openedDays.length - availableCount)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-sm font-bold flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              : 'bg-amber-500/15 border-amber-400/35 text-amber-200'
          }`}
        >
          <span>{feedback.text}</span>
          {lastOpenedDoor?.itemId && (
            <Link
              href="/shop"
              className="text-xs font-black underline text-white whitespace-nowrap"
            >
              Im <span className="line-through opacity-75">Shop</span> ausrüsten →
            </Link>
          )}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#141422]/80 border border-white/10 rounded-2xl p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all' as const, label: 'Alle (24)' },
            { id: 'available' as const, label: `Verfügbar (${availableCount})` },
            { id: 'opened' as const, label: `Geöffnet (${openedDays.length})` },
            { id: 'locked' as const, label: 'Gesperrt' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filter === tab.id
                  ? 'bg-amber-400 text-black shadow-sm'
                  : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="text-[11px] text-zinc-400 px-2">
          Klicke auf ein leuchtendes Türchen, um es zu öffnen.
        </span>
      </div>

      {/* 24 Doors Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {filteredDoors.map((door) => {
          const isOpened = openedDays.includes(door.day);
          const isUnlocked = canOpenAdventDay(door.day);

          return (
            <button
              key={door.day}
              type="button"
              onClick={() => handleOpen(door.day)}
              disabled={isOpened}
              className={`relative rounded-2xl p-4 min-h-[150px] flex flex-col justify-between text-left border transition-all ${
                isOpened
                  ? 'bg-emerald-500/10 border-emerald-400/35 cursor-default'
                  : isUnlocked
                  ? door.isSpecial
                    ? 'bg-gradient-to-br from-[#3a121e] to-[#1e152b] border-amber-400/60 hover:scale-[1.03] shadow-lg shadow-amber-400/15 cursor-pointer'
                    : 'bg-[#171726] border-red-400/40 hover:border-amber-300 hover:scale-[1.03] shadow-lg cursor-pointer'
                  : 'bg-[#101018]/85 border-white/10 opacity-75 hover:opacity-95 cursor-pointer'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm font-black ${
                    isOpened
                      ? 'bg-emerald-400 text-black'
                      : isUnlocked
                      ? 'bg-gradient-to-br from-red-500 to-amber-500 text-white'
                      : 'bg-white/10 text-zinc-400'
                  }`}
                >
                  {door.day}
                </span>

                {isOpened ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : isUnlocked ? (
                  <Gift className="w-4 h-4 text-amber-300 animate-bounce" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-zinc-500" />
                )}
              </div>

              <div className="my-2 text-center">
                <div className="text-3xl">{isOpened || isUnlocked ? door.icon : '🎁'}</div>
              </div>

              <div>
                <div className="text-[11px] font-extrabold text-white truncate">
                  {door.title}
                </div>
                <div className="text-[10px] font-bold text-amber-300 mt-0.5 line-clamp-2">
                  {isOpened ? door.rewardText : isUnlocked ? 'Jetzt öffnen!' : `${door.day}. Dezember`}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
