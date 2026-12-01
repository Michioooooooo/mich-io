export interface RealMoneyShopItem {
  id: string;
  name: string;
  description: string;
  priceEur: string;
  originalPriceEur?: string;
  priceCents: number;
  icon: string;
  badge: string;
  kind: 'vip_box' | 'mythic_frame' | 'game_slot' | 'spotlight_boost';
}

export const FREE_GAME_SLOT_LIMIT = 2;

export const REAL_MONEY_ITEMS: RealMoneyShopItem[] = [
  {
    id: 'rm-vip-box',
    name: 'VIP-Glücks-Truhe',
    description:
      'Garantiert 1 seltenes oder legendäres Cosmetic-Item + sofort +250 🪙 Bonus-MichCoins!',
    priceEur: '2,99 €',
    priceCents: 299,
    icon: '👑',
    badge: 'ECHTGELD · GARANTIERT',
    kind: 'vip_box',
  },
  {
    id: 'rm-mythic-frame',
    name: 'Diamant-Mythic-Rahmen',
    description:
      'Exklusiver strahlender Diamant-Avatar-Rahmen (nur für Echtgeld) + 150 🪙 Bonus-Coins.',
    priceEur: '3,99 €',
    priceCents: 399,
    icon: '💎',
    badge: 'EXKLUSIV',
    kind: 'mythic_frame',
  },
  {
    id: 'rm-game-slot',
    name: '+1 Entwickler Game-Slot',
    description:
      'Schaltet dauerhaft 1 zusätzlichen Upload-Slot für ein weiteres Spiel auf mich.io frei.',
    priceEur: '2,99 €',
    priceCents: 299,
    icon: '🎮',
    badge: 'CREATOR UPGRADE',
    kind: 'game_slot',
  },
  {
    id: 'rm-spotlight-boost',
    name: 'Startseiten-Spotlight Boost',
    description:
      'Pusht dein gewähltes Spiel sofort als leuchtendes Community-Spotlight auf die Startseite.',
    priceEur: '4,99 €',
    priceCents: 499,
    icon: '🚀',
    badge: 'CREATOR PROMO',
    kind: 'spotlight_boost',
  },
];
