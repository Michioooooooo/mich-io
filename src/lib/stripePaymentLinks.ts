/**
 * Stripe Payment Links (funktionieren direkt auf GitHub Pages ohne Server!)
 *
 * Rücksprung-URLs in Stripe ("Nach der Zahlung -> Auf Ihre Website weiterleiten"):
 * - PRO:             https://michioooooooo.github.io/mich-io/premium/?status=success&checkout=payment_link
 * - Studio VIP:      https://michioooooooo.github.io/mich-io/premium/?status=success&checkout=payment_link&plan=studio-vip
 * - Blitz-Pack:      https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&pack=pack-mini
 * - Starter-Beutel:  https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&pack=pack-starter
 * - Gamer-Truhe:     https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&pack=pack-chest
 * - Legendäre Kiste: https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&pack=pack-legend
 * - Mythischer Tresor: https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&pack=pack-emperor
 * - VIP-Truhe:       https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&real_item=rm-vip-box
 * - Diamant-Rahmen:  https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&real_item=rm-mythic-frame
 * - +1 Game-Slot:    https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&real_item=rm-game-slot
 * - Spotlight Boost: https://michioooooooo.github.io/mich-io/shop/?status=success&checkout=payment_link&real_item=rm-spotlight-boost
 */
export const STRIPE_PAYMENT_LINKS = {
  pro: process.env.NEXT_PUBLIC_STRIPE_LINK_PRO || 'https://buy.stripe.com/test_5kQaEZ3JIfnedhDaVRgrS07',
  studioVip: process.env.NEXT_PUBLIC_STRIPE_LINK_STUDIO_VIP || 'https://buy.stripe.com/test_00wfZj2FE1wob9v8NJgrS08',
  proGift: process.env.NEXT_PUBLIC_STRIPE_LINK_PRO_GIFT || '',
  coinPacks: {
    'pack-mini': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_MINI || 'https://buy.stripe.com/test_cNi7sNfsqa2U1yV1lhgrS02',
    'pack-starter': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_STARTER || 'https://buy.stripe.com/test_7sYbJ3dki6QIa5r2plgrS03',
    'pack-chest': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_CHEST || 'https://buy.stripe.com/test_4gMfZjgwu7UM2CZ0hdgrS04',
    'pack-legend': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_LEGEND || 'https://buy.stripe.com/test_00w8wR2FEejacdz3tpgrS05',
    'pack-emperor': process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_EMPEROR || 'https://buy.stripe.com/test_14AbJ3gwugria5rfc7grS06',
  } as Record<string, string>,
  realItems: {
    'rm-vip-box': process.env.NEXT_PUBLIC_STRIPE_LINK_VIP_BOX || '',
    'rm-mythic-frame': process.env.NEXT_PUBLIC_STRIPE_LINK_MYTHIC_FRAME || '',
    'rm-game-slot': process.env.NEXT_PUBLIC_STRIPE_LINK_GAME_SLOT || '',
    'rm-spotlight-boost': process.env.NEXT_PUBLIC_STRIPE_LINK_SPOTLIGHT || '',
  } as Record<string, string>,
};
