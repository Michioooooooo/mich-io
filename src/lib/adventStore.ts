'use client';

import { addCoins, playCoinSound, SHOP_ITEMS } from './coinsStore';

export interface AdventDoor {
  day: number;
  icon: string;
  title: string;
  rewardText: string;
  coins?: number;
  itemId?: string;
  xpBoostHours?: number;
  isSpecial?: boolean;
}

export const ADVENT_DOORS: AdventDoor[] = [
  { day: 1, icon: '🕯️', title: '1. Advent Spezial', rewardText: '+100 🪙 MichCoins', coins: 100, isSpecial: true },
  { day: 2, icon: '❄️', title: 'Wintergruß', rewardText: '+35 🪙 MichCoins', coins: 35 },
  { day: 3, icon: '🍪', title: 'Plätzchen-Pause', rewardText: '+40 🪙 MichCoins', coins: 40 },
  { day: 4, icon: '🕯️', title: 'Vorfreude', rewardText: 'Titel: 1. Advent Pionier', itemId: 'title-advent' },
  { day: 5, icon: '🧦', title: 'Stiefel putzen', rewardText: '+50 🪙 MichCoins', coins: 50 },
  { day: 6, icon: '🎅', title: 'Nikolaus-Tag!', rewardText: 'Nikolaus-Rahmen + 75 🪙', coins: 75, itemId: 'frame-santa', isSpecial: true },
  { day: 7, icon: '⚡', title: 'Schneesturm-Boost', rewardText: '24h 2x XP-Booster', xpBoostHours: 24 },
  { day: 8, icon: '🕯️', title: '2. Advent', rewardText: '+75 🪙 MichCoins', coins: 75, isSpecial: true },
  { day: 9, icon: '🦌', title: 'Rentier-Express', rewardText: '+45 🪙 MichCoins', coins: 45 },
  { day: 10, icon: '🔔', title: 'Glöckchen-Klang', rewardText: '+50 🪙 MichCoins', coins: 50 },
  { day: 11, icon: '⛄', title: 'Schneemann-Tag', rewardText: 'Eis-Kristall-Rahmen', itemId: 'frame-snowman' },
  { day: 12, icon: '🎁', title: 'Halbzeit-Geschenk', rewardText: '+80 🪙 MichCoins', coins: 80 },
  { day: 13, icon: '🌟', title: 'Sternschnuppe', rewardText: '+55 🪙 MichCoins', coins: 55 },
  { day: 14, icon: '☕', title: 'Heiße Schokolade', rewardText: '+60 🪙 MichCoins', coins: 60 },
  { day: 15, icon: '🕯️', title: '3. Advent', rewardText: '+100 🪙 MichCoins', coins: 100, isSpecial: true },
  { day: 16, icon: '🎄', title: 'Tannenbaum-Glanz', rewardText: 'Weihnachts-Stern Name', itemId: 'glow-xmas' },
  { day: 17, icon: '🎿', title: 'Winter-Arcade', rewardText: '+65 🪙 MichCoins', coins: 65 },
  { day: 18, icon: '⚡', title: 'Turbo-Schlitten', rewardText: '24h 2x XP-Booster', xpBoostHours: 24 },
  { day: 19, icon: '🧣', title: 'Kuschel-Abend', rewardText: '+70 🪙 MichCoins', coins: 70 },
  { day: 20, icon: '❄️', title: 'Eiszauber', rewardText: '+85 🪙 MichCoins', coins: 85 },
  { day: 21, icon: '🏔️', title: 'Winterwende', rewardText: '+90 🪙 MichCoins', coins: 90 },
  { day: 22, icon: '🕯️', title: '4. Advent', rewardText: '+120 🪙 MichCoins', coins: 120, isSpecial: true },
  { day: 23, icon: '🛷', title: 'Endspurt', rewardText: '+100 🪙 MichCoins', coins: 100 },
  { day: 24, icon: '🎄', title: 'Heiligabend Mega-Geschenk!', rewardText: '+250 🪙 + 24h 2x XP!', coins: 250, xpBoostHours: 24, isSpecial: true },
];

const OPENED_KEY = 'mich_advent_opened_v1';

export function getOpenedAdventDays(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(OPENED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function canOpenAdventDay(day: number): boolean {
  // Day 1 (1. Advent Spezial) is unlocked immediately so users can try it right away!
  if (day === 1) return true;
  const now = new Date();
  const month = now.getMonth() + 1; // 12 = December
  const date = now.getDate();
  if (month === 12) {
    return date >= day;
  }
  return false;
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
      error: `Dieses Türchen öffnet sich erst am ${day}. Dezember!`,
    };
  }

  const opened = getOpenedAdventDays();
  if (opened.includes(day)) {
    return { success: false, error: 'Dieses Türchen hast du bereits geöffnet.' };
  }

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
        // Fallback coins if already owned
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
