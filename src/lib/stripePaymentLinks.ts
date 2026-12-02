/**
 * Stripe Payment Links (funktionieren direkt auf GitHub Pages ohne Server!)
 *
 * So richtest du sie ein:
 * 1. Öffne https://dashboard.stripe.com/payment-links -> "+ Neu"
 * 2. Erstelle z. B. für mich.io PRO (11,99 €/Monat) einen Payment Link
 * 3. Stelle unter "Nach der Zahlung -> Auf Ihre Website weiterleiten" ein:
 *    https://michioooooooo.github.io/mich-io/premium/?status=success&checkout=payment_link
 * 4. Füge den Link (z. B. https://buy.stripe.com/...) unten ein.
 */
export const STRIPE_PAYMENT_LINKS = {
  pro: process.env.NEXT_PUBLIC_STRIPE_LINK_PRO || 'https://buy.stripe.com/test_4gMcN75RQ0skcdz1lhgrS01',
  proGift: process.env.NEXT_PUBLIC_STRIPE_LINK_PRO_GIFT || '',
  coinPacks: {
    'pack-handful': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_HANDFUL || '',
    'pack-pouch': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_POUCH || '',
    'pack-chest': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_CHEST || '',
    'pack-vault': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_VAULT || '',
    'pack-emperor': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_EMPEROR || '',
  } as Record<string, string>,
  realItems: {
    real_vip_box: process.env.NEXT_PUBLIC_STRIPE_LINK_VIP_BOX || '',
    real_mythic_frame: process.env.NEXT_PUBLIC_STRIPE_LINK_MYTHIC_FRAME || '',
    real_game_slot: process.env.NEXT_PUBLIC_STRIPE_LINK_GAME_SLOT || '',
    real_spotlight_boost: process.env.NEXT_PUBLIC_STRIPE_LINK_SPOTLIGHT || '',
  } as Record<string, string>,
};
