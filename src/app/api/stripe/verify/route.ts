import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { COIN_PACKS } from '@/lib/coinPacks';

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();

    if (!sessionId || typeof sessionId !== 'string') {
      return NextResponse.json({ paid: false, error: 'Keine Session-ID angegeben.' }, { status: 400 });
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey || !secretKey.startsWith('sk_')) {
      return NextResponse.json({ paid: false, error: 'Stripe nicht konfiguriert.' }, { status: 400 });
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return NextResponse.json({ paid: false, error: 'Zahlung wurde noch nicht abgeschlossen.' });
    }

    // Check if this is a Premium Gift
    if (session.metadata?.type === 'premium_gift') {
      return NextResponse.json({
        paid: true,
        isGift: true,
        giftType: 'pro',
        sessionId: session.id,
      });
    }

    // Check if this is a Premium Subscription
    if (session.mode === 'subscription' || session.metadata?.type === 'premium_subscription') {
      return NextResponse.json({
        paid: true,
        isPremium: true,
        plan: session.metadata?.plan || 'mich_pro_monthly',
      });
    }

    // Check if this is a Paid / PWYW Game Purchase (or Game Gift)
    if (session.metadata?.type === 'game_purchase') {
      if (session.metadata?.isGift === 'true') {
        return NextResponse.json({
          paid: true,
          isGift: true,
          giftType: 'game',
          gameId: session.metadata.gameId,
          gameSlug: session.metadata.gameSlug,
          gameTitle: session.metadata.gameTitle || 'Indie-Spiel',
          sessionId: session.id,
        });
      }
      return NextResponse.json({
        paid: true,
        isGamePurchase: true,
        gameId: session.metadata.gameId,
        gameSlug: session.metadata.gameSlug,
      });
    }

    // Check if this is a Real-Money Shop Item or Game Slot
    if (session.metadata?.type === 'real_money_shop_item') {
      return NextResponse.json({
        paid: true,
        isShopItem: true,
        itemId: session.metadata.itemId,
        gameSlug: session.metadata.gameSlug || '',
      });
    }

    const packId = session.metadata?.packId;
    const pack = COIN_PACKS.find((p) => p.id === packId);
    const unitCoins = pack ? pack.coins : Number(session.metadata?.coins) || 0;

    // Read actual purchased quantity from Stripe line_items (in case user adjusted it on Stripe page)
    let quantity = Math.max(1, Number(session.metadata?.quantity) || 1);
    try {
      const lineItems = await stripe.checkout.sessions.listLineItems(sessionId, { limit: 1 });
      if (lineItems.data[0]?.quantity) {
        quantity = lineItems.data[0].quantity;
      }
    } catch {}

    const coins = unitCoins * quantity;

    return NextResponse.json({
      paid: true,
      coins,
      quantity,
      packId,
      packName: pack?.name || 'MichCoins Paket',
    });
  } catch (err: any) {
    console.error('Stripe Verify Error:', err);
    return NextResponse.json(
      { paid: false, error: err.message || 'Fehler beim Überprüfen der Zahlung.' },
      { status: 500 }
    );
  }
}
