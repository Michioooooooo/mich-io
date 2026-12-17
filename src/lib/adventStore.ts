'use client';

import { addCoins, playCoinSound, SHOP_ITEMS } from './coinsStore';

export interface AdventDoor {
  day: number;
  icon: string;
  chocoEmoji: string;
  chocoName: string;
  insideQuote: string;
  title: string;
  rewardText: string;
  coins?: number;
  itemId?: string;
  xpBoostHours?: number;
  isSpecial?: boolean;
  doorSize?: 'normal' | 'tall' | 'wide';
}

export const ADVENT_DOORS: AdventDoor[] = [
  { day: 1, icon: '🕯️', chocoEmoji: '🍫', chocoName: 'Schoko-Kerze', insideQuote: 'Die erste Kerze brennt!', title: '1. Advent Spezial', rewardText: '+100 🪙 MichCoins', coins: 100, isSpecial: true },
  { day: 2, icon: '❄️', chocoEmoji: '❄️', chocoName: 'Schneeflocken-Taler', insideQuote: 'Leise rieselt der Schnee...', title: 'Wintergruß', rewardText: '+35 🪙 MichCoins', coins: 35 },
  { day: 3, icon: '🍪', chocoEmoji: '🍪', chocoName: 'Knusper-Keks-Schoko', insideQuote: 'Frisch aus der Weihnachtsbäckerei', title: 'Plätzchen-Pause', rewardText: '+40 🪙 MichCoins', coins: 40 },
  { day: 4, icon: '🕯️', chocoEmoji: '⭐', chocoName: 'Goldener Zimtstern', insideQuote: 'Funkelnde Sternennacht', title: 'Vorfreude', rewardText: 'Titel: 1. Advent Pionier', itemId: 'title-advent' },
  { day: 5, icon: '🧦', chocoEmoji: '🥾', chocoName: 'Schoko-Stiefelchen', insideQuote: 'Heute Abend Stiefel rausstellen!', title: 'Stiefel putzen', rewardText: '+50 🪙 MichCoins', coins: 50 },
  { day: 6, icon: '🎅', chocoEmoji: '🎅', chocoName: 'Großer Schoko-Nikolaus', insideQuote: 'Ho Ho Ho! Frohen Nikolaus!', title: 'Nikolaus-Tag!', rewardText: 'Nikolaus-Rahmen + 75 🪙', coins: 75, itemId: 'frame-santa', isSpecial: true, doorSize: 'tall' },
  { day: 7, icon: '⚡', chocoEmoji: '🚀', chocoName: 'Karamell-Blitz', insideQuote: 'Extra Power fürs Wochenende!', title: 'Schneesturm-Boost', rewardText: '24h 2x XP-Booster', xpBoostHours: 24 },
  { day: 8, icon: '🕯️', chocoEmoji: '🕯️', chocoName: 'Advents-Praline', insideQuote: 'Zwei Lichter leuchten hell', title: '2. Advent', rewardText: '+75 🪙 MichCoins', coins: 75, isSpecial: true },
  { day: 9, icon: '🦌', chocoEmoji: '🦌', chocoName: 'Rudolf-Vollmilch', insideQuote: 'Mit der roten Nase voraus!', title: 'Rentier-Express', rewardText: '+45 🪙 MichCoins', coins: 45 },
  { day: 10, icon: '🔔', chocoEmoji: '🔔', chocoName: 'Nougat-Glöckchen', insideQuote: 'Klingelingeling!', title: 'Glöckchen-Klang', rewardText: '+50 🪙 MichCoins', coins: 50 },
  { day: 11, icon: '⛄', chocoEmoji: '⛄', chocoName: 'Weiße Schoko-Schneemann', insideQuote: 'Cool bleiben im Winter!', title: 'Schneemann-Tag', rewardText: 'Eis-Kristall-Rahmen', itemId: 'frame-snowman' },
  { day: 12, icon: '🎁', chocoEmoji: '🎁', chocoName: 'Überraschungs-Päckchen', insideQuote: 'Schon Halbzeit bis Heiligabend!', title: 'Halbzeit-Geschenk', rewardText: '+80 🪙 MichCoins', coins: 80 },
  { day: 13, icon: '🌟', chocoEmoji: '🌠', chocoName: 'Sternschnuppen-Tafel', insideQuote: 'Wünsch dir was!', title: 'Sternschnuppe', rewardText: '+55 🪙 MichCoins', coins: 55 },
  { day: 14, icon: '☕', chocoEmoji: '🍫', chocoName: 'Kakao-Trüffel', insideQuote: 'Warm einmummeln & zocken', title: 'Heiße Schokolade', rewardText: '+60 🪙 MichCoins', coins: 60 },
  { day: 15, icon: '🕯️', chocoEmoji: '🎄', chocoName: 'Zimt-Tannenbaum', insideQuote: 'Drei Kerzen im Adventskranz', title: '3. Advent', rewardText: '+100 🪙 MichCoins', coins: 100, isSpecial: true },
  { day: 16, icon: '🎄', chocoEmoji: '✨', chocoName: 'Glitzer-Kugel', insideQuote: 'Die Lichter am Baum funkeln', title: 'Tannenbaum-Glanz', rewardText: 'Weihnachts-Stern Name', itemId: 'glow-xmas' },
  { day: 17, icon: '🎿', chocoEmoji: '🏂', chocoName: 'Alpenmilch-Schlitten', insideQuote: 'Ab auf die Piste!', title: 'Winter-Arcade', rewardText: '+65 🪙 MichCoins', coins: 65 },
  { day: 18, icon: '⚡', chocoEmoji: '🍬', chocoName: 'Zuckerstangen-Crunch', insideQuote: 'Doppelte XP für alle Trophäen!', title: 'Turbo-Schlitten', rewardText: '24h 2x XP-Booster', xpBoostHours: 24 },
  { day: 19, icon: '🧣', chocoEmoji: '🧸', chocoName: 'Schoko-Teddy', insideQuote: 'Bald ist Bescherung!', title: 'Kuschel-Abend', rewardText: '+70 🪙 MichCoins', coins: 70 },
  { day: 20, icon: '❄️', chocoEmoji: '💎', chocoName: 'Eiskristall-Praline', insideQuote: 'Klirrende Winternacht', title: 'Eiszauber', rewardText: '+85 🪙 MichCoins', coins: 85 },
  { day: 21, icon: '🏔️', chocoEmoji: '🏔️', chocoName: 'Gipfel-Schokolade', insideQuote: 'Wintersonnenwende!', title: 'Winterwende', rewardText: '+90 🪙 MichCoins', coins: 90 },
  { day: 22, icon: '🕯️', chocoEmoji: '🕯️', chocoName: 'Festtags-Goldtaler', insideQuote: 'Alle 4 Kerzen leuchten!', title: '4. Advent', rewardText: '+120 🪙 MichCoins', coins: 120, isSpecial: true },
  { day: 23, icon: '🛷', chocoEmoji: '🛷', chocoName: 'Schlitten-Tafel', insideQuote: 'Morgen kommt der Weihnachtsmann!', title: 'Endspurt', rewardText: '+100 🪙 MichCoins', coins: 100 },
  { day: 24, icon: '🎄', chocoEmoji: '🎅', chocoName: 'Riesen-Weihnachtsmann', insideQuote: 'Frohe Weihnachten wünscht mich.io!', title: 'Heiligabend Mega-Geschenk!', rewardText: '+250 🪙 + 24h 2x XP!', coins: 250, xpBoostHours: 24, isSpecial: true, doorSize: 'wide' },
];

export const CLASSIC_MIXED_ORDER = [
  14, 3, 21, 8, 19, 6,
  11, 1, 23, 16, 4, 12,
  24, 9, 17, 2, 20, 7,
  15, 22, 5, 13, 18, 10,
];

const OPENED_KEY = 'mich_advent_opened_v1';
const FLAPPED_KEY = 'mich_advent_flapped_v1';

export function getOpenedAdventDays(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OPENED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getFlappedAdventDays(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(FLAPPED_KEY);
    if (raw === null) {
      const opened = getOpenedAdventDays();
      localStorage.setItem(FLAPPED_KEY, JSON.stringify(opened));
      return opened;
    }
    const flapped = JSON.parse(raw);
    return Array.isArray(flapped) ? flapped : [];
  } catch {
    return [];
  }
}

export function markAdventFlapOpened(day: number): number[] {
  const current = getFlappedAdventDays();
  if (!current.includes(day)) {
    const next = [...current, day];
    try {
      localStorage.setItem(FLAPPED_KEY, JSON.stringify(next));
    } catch {}
    return next;
  }
  return current;
}

export function closeAdventFlap(day: number): number[] {
  const next = getFlappedAdventDays().filter((d) => d !== day);
  try {
    localStorage.setItem(FLAPPED_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function setAllFlappedDays(days: number[]): number[] {
  const unique = Array.from(new Set(days));
  try {
    localStorage.setItem(FLAPPED_KEY, JSON.stringify(unique));
  } catch {}
  return unique;
}

export function canOpenAdventDay(day: number): boolean {
  if (day === 1) return true;
  const now = new Date();
  const month = now.getMonth() + 1;
  const date = now.getDate();
  if (month === 12) {
    return date >= day;
  }
  return false;
}

export function playCardboardPopSound() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const bufferSize = ctx.sampleRate * 0.08;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  } catch {}
}

export function playLockedTapSound() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  } catch {}
}

export function openAdventDoor(day: number): {
  success: boolean;
  error?: string;
  door?: AdventDoor;
} {
  if (typeof window === 'undefined') return { success: false };
  const door = ADVENT_DOORS.find((d) => d.day === day);
  if (!door) return { success: false, error: 'Türchen nicht gefunden.' };

  if (!canOpenAdventDay(day)) {
    return {
      success: false,
      error: `Dieses Papp-Türchen ist noch fest zugeklebt — öffnet erst am ${day}. Dezember!`,
    };
  }

  const opened = getOpenedAdventDays();
  if (opened.includes(day)) {
    return { success: false, error: 'Die Schokolade aus diesem Fach hast du schon genascht!' };
  }

  markAdventFlapOpened(day);
  localStorage.setItem(OPENED_KEY, JSON.stringify([...opened, day]));

  if (door.coins) {
    addCoins(door.coins);
  }

  if (door.itemId) {
    try {
      const invRaw = localStorage.getItem('mich_inventory_v1');
      const inv: string[] = invRaw ? JSON.parse(invRaw) : [];
      if (!inv.includes(door.itemId)) {
        localStorage.setItem('mich_inventory_v1', JSON.stringify([...inv, door.itemId]));
      } else {
        const item = SHOP_ITEMS.find((i) => i.id === door.itemId);
        addCoins(item?.price || 100);
      }
    } catch {}
  }

  if (door.xpBoostHours) {
    try {
      const cur = parseInt(localStorage.getItem('mich_2xp_until_v1') || '0', 10) || 0;
      const base = Math.max(Date.now(), cur);
      localStorage.setItem(
        'mich_2xp_until_v1',
        String(base + door.xpBoostHours * 3600 * 1000)
      );
    } catch {}
  }

  playCoinSound();
  window.dispatchEvent(new CustomEvent('mich-coins-updated'));
  return { success: true, door };
}
