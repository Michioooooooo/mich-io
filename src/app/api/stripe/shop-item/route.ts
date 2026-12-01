import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { REAL_MONEY_ITEMS } from '@/lib/realMoneyItems';
import { applySiteEventDiscountCents } from '@/lib/siteConfigStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { itemId, gameSlug, returnPath } = body;

    const item = REAL_MONEY_ITEMS.find((i) => i.id === itemId);
    if (!item) {
      return NextResponse.json(
        { error: 'INVALID_ITEM', message: 'Ungültiges Echtgeld-Item ausgewählt.' },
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
    const safeReturn =
      returnPath === '/dashboard/upload' ? '/dashboard/upload' : '/shop';

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: `${item.icon} ${item.name}`,
              description: item.description,
            },
            unit_amount: applySiteEventDiscountCents(item.priceCents),
          },
          quantity: 1,
        },
      ],
      metadata: {
        type: 'real_money_shop_item',
        itemId: item.id,
        gameSlug: typeof gameSlug === 'string' ? gameSlug : '',
      },
      success_url: `${origin}${safeReturn}?shop_payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${safeReturn}?shop_payment=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error('Stripe Shop Item Checkout Error:', err);
    return NextResponse.json(
      {
        error: 'STRIPE_ERROR',
        message: err.message || 'Stripe Checkout konnte nicht gestartet werden.',
      },
      { status: 500 }
    );
  }
}
