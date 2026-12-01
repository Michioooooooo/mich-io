export interface CoinPack {
  id: string;
  name: string;
  coins: number;
  bonusCoins: number;
  priceCents: number;
  priceDisplay: string;
  originalPriceDisplay?: string;
  icon: string;
  badge?: string;
  description: string;
}

export const COIN_PACKS: CoinPack[] = [
  {
    id: 'pack-mini',
    name: 'Blitz-Pack',
    coins: 200,
    bonusCoins: 0,
    priceCents: 99,
    priceDisplay: '0,99 €',
    icon: '⚡',
    badge: 'Einstieg',
    description: 'Der günstige Mini-Boost für eine Glücks-Truhe oder deinen ersten Titel.',
  },
  {
    id: 'pack-starter',
    name: 'Starter-Beutel',
    coins: 500,
    bonusCoins: 0,
    priceCents: 199,
    priceDisplay: '1,99 €',
    icon: '🪙',
    description: 'Perfekt für deinen ersten Avatar-Rahmen oder Gamer-Titel.',
  },
  {
    id: 'pack-chest',
    name: 'Gamer-Truhe',
    coins: 1500,
    bonusCoins: 200,
    priceCents: 499,
    priceDisplay: '4,99 €',
    icon: '💰',
    badge: 'Beliebt • +200 Bonus',
    description: '1.300 + 200 Gratis-Coins für mehrere Cosmetics & Game-Boosts.',
  },
  {
    id: 'pack-legend',
    name: 'Legendäre Schatzkiste',
    coins: 4000,
    bonusCoins: 1000,
    priceCents: 999,
    priceDisplay: '9,99 €',
    icon: '👑',
    badge: 'Bester Wert • +1.000 Bonus',
    description: '3.000 + 1.000 Gratis-Coins. Genug für VIP-Rahmen & Boosts!',
  },
  {
    id: 'pack-emperor',
    name: 'Mythischer Tresor',
    coins: 10000,
    bonusCoins: 2500,
    priceCents: 1999,
    priceDisplay: '19,99 €',
    icon: '💎',
    badge: 'MEGA-DEAL • +2.500 Bonus',
    description: '7.500 + 2.500 Gratis-Coins. Das ultimative Paket für Sammler & Creator!',
  },
];
