import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { COIN_PACKS } from '@/lib/coinPacks';
import { applySiteEventDiscountCents } from '@/lib/siteConfigStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { packId, quantity: rawQty } = body;
    const quantity = Math.max(1, Math.min(20, Math.round(Number(rawQty) || 1)));

    const pack = COIN_PACKS.find((p) => p.id === packId);
    if (!pack) {
      return NextResponse.json(
        { error: 'INVALID_PACK', message: 'Ungültiges Coin-Paket ausgewählt.' },
        { status: 400 }
      );
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey || !secretKey.startsWith('sk_')) {
      return NextResponse.json(
        {
          error: 'STRIPE_NOT_CONFIGURED',
          message:
            'Stripe ist noch nicht eingerichtet. Bitte trage deinen STRIPE_SECRET_KEY (z. B. sk_test_...) in .env.local und bei Netlify ein.',
        },
        { status: 400 }
      );
    }

    const stripe = new Stripe(secretKey);
    const origin = req.headers.get('origin') || req.nextUrl.origin;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: `${pack.icon} ${pack.name} (${pack.coins} MichCoins)`,
              description: pack.description,
            },
            unit_amount: applySiteEventDiscountCents(pack.priceCents),
          },
          quantity,
          adjustable_quantity: {
            enabled: true,
            minimum: 1,
            maximum: 20,
          },
        },
      ],
      metadata: {
        packId: pack.id,
        coins: String(pack.coins),
        quantity: String(quantity),
      },
      success_url: `${origin}/shop?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/shop?payment=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error('Stripe Checkout Error:', err);
    return NextResponse.json(
      { error: 'STRIPE_ERROR', message: err.message || 'Stripe Checkout konnte nicht gestartet werden.' },
      { status: 500 }
    );
  }
}
