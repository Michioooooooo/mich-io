import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { applySiteEventDiscountCents } from '@/lib/siteConfigStore';

export async function POST(req: NextRequest) {
  try {
    let isGift = false;
    try {
      const body = await req.json();
      isGift = Boolean(body?.isGift);
    } catch {}

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey || !secretKey.startsWith('sk_')) {
      return NextResponse.json(
        {
          error: 'STRIPE_NOT_CONFIGURED',
          message:
            'Der Stripe Secret Key (STRIPE_SECRET_KEY) ist noch nicht in .env.local oder Netlify hinterlegt.',
        },
        { status: 400 }
      );
    }

    const stripe = new Stripe(secretKey);
    const origin = req.headers.get('origin') || req.nextUrl.origin;

    const session = await stripe.checkout.sessions.create({
      mode: isGift ? 'payment' : 'subscription',
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: isGift
                ? '🎁 Geschenk: 1 Monat mich.io PRO'
                : '👑 mich.io PRO Mitgliedschaft',
              description: isGift
                ? 'Einlösbarer Geschenk-Link für 1 Monat mich.io PRO.'
                : 'Monatliches Premium-Abo: Pro Creator Analytics, Trailer & Screenshot-Galerie, 2x MichCoins & goldenes PRO-Badge.',
            },
            unit_amount: applySiteEventDiscountCents(1199), // 11,99 € (oder Event-Rabatt) pro Monat
            ...(isGift
              ? {}
              : {
                  recurring: {
                    interval: 'month' as const,
                  },
                }),
          },
          quantity: 1,
        },
      ],
      metadata: {
        type: isGift ? 'premium_gift' : 'premium_subscription',
        plan: isGift ? 'mich_pro_1m_gift' : 'mich_pro_monthly',
        isGift: isGift ? 'true' : 'false',
      },
      success_url: isGift
        ? `${origin}/gift?session_id={CHECKOUT_SESSION_ID}`
        : `${origin}/premium?status=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/premium?status=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error('Stripe Premium Checkout Error:', err);
    return NextResponse.json(
      {
        error: 'STRIPE_ERROR',
        message: err.message || 'Stripe Premium-Checkout konnte nicht gestartet werden.',
      },
      { status: 500 }
    );
  }
}
