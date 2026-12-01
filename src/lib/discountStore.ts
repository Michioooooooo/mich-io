export interface GameDiscountConfig {
  discountPercent: number; // 0 to 90
  discountLabel?: string;
}

const PREFIX = 'mich_game_discount_';

export function getGameDiscount(
  gameId: string,
  dbDiscountPercent?: number | null
): GameDiscountConfig {
  let localPercent = 0;
  let hasLocal = false;
  let localLabel = 'SALE';

  if (typeof window !== 'undefined' && gameId) {
    try {
      const raw = localStorage.getItem(PREFIX + gameId);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.discountPercent === 'number') {
          localPercent = parsed.discountPercent;
          hasLocal = true;
        }
        if (parsed.discountLabel) {
          localLabel = parsed.discountLabel;
        }
      }
    } catch {}
  }

  const dbVal = typeof dbDiscountPercent === 'number' ? dbDiscountPercent : 0;
  const chosen = hasLocal ? localPercent : dbVal;
  const effective = Math.max(0, Math.min(90, Math.round(chosen || 0)));
  return {
    discountPercent: effective,
    discountLabel: localLabel,
  };
}

export function saveGameDiscount(
  gameId: string,
  discountPercent: number,
  discountLabel = 'SALE'
): void {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    const clamped = Math.max(0, Math.min(90, Math.round(discountPercent)));
    localStorage.setItem(
      PREFIX + gameId,
      JSON.stringify({ discountPercent: clamped, discountLabel })
    );
    window.dispatchEvent(new CustomEvent('mich-coins-updated'));
  } catch {}
}

export function calculateDiscountedPrice(
  originalPrice: number,
  discountPercent: number
): number {
  const base = Math.max(0, Number(originalPrice) || 0);
  const pct = Math.max(0, Math.min(90, Math.round(discountPercent || 0)));
  if (pct <= 0) return base;
  const discounted = base * (1 - pct / 100);
  // Keep minimum 0.50 € for paid Stripe items if original >= 0.50
  if (base >= 0.5 && discounted < 0.5) return 0.5;
  return Math.round(discounted * 100) / 100;
}
