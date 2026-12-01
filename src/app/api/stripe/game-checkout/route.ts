import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { createClient } from '@/lib/supabase/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { gameId, customAmountEuro, discountPercent, isGift } = body;

    if (!gameId) {
      return NextResponse.json(
        { error: 'INVALID_GAME', message: 'Keine Spiel-ID angegeben.' },
        { status: 400 }
      );
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey || !secretKey.startsWith('sk_')) {
      return NextResponse.json(
        {
          error: 'STRIPE_NOT_CONFIGURED',
          message:
            'Stripe ist noch nicht eingerichtet. Bitte hinterlege STRIPE_SECRET_KEY in .env.local oder Netlify.',
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: game, error: gameErr } = await supabase
      .from('games')
      .select('id, title, slug, tagline, pricing_type, min_price, suggested_price')
      .eq('id', gameId)
      .single();

    if (gameErr || !game) {
      return NextResponse.json(
        { error: 'GAME_NOT_FOUND', message: 'Spiel wurde nicht gefunden.' },
        { status: 404 }
      );
    }

    let unitAmountCents = 0;
    let productDesc = game.tagline || `Vollzugriff auf ${game.title} auf mich.io`;

    if (game.pricing_type === 'paid') {
      const baseCents = Math.max(50, Math.round(Number(game.min_price || 1) * 100));
      const pct = Math.max(
        0,
        Math.min(90, Math.round(Number(discountPercent ?? (game as any).discount_percent ?? 0) || 0))
      );
      if (pct > 0) {
        unitAmountCents = Math.max(50, Math.round(baseCents * (1 - pct / 100)));
        productDesc = `🔥 SALE (-${pct}% Rabatt) · ${productDesc}`;
      } else {
        unitAmountCents = baseCents;
      }
    } else if (game.pricing_type === 'pwyw') {
      const euroVal = Number(customAmountEuro || game.suggested_price || 2);
      if (isNaN(euroVal) || euroVal < 1) {
        return NextResponse.json(
          { error: 'INVALID_AMOUNT', message: 'Der Mindestbetrag für Stripe beträgt 1,00 €.' },
          { status: 400 }
        );
      }
      unitAmountCents = Math.round(euroVal * 100);
      productDesc = `Freiwillige Unterstützung für den Entwickler von ${game.title}`;
    } else {
      return NextResponse.json(
        { error: 'FREE_GAME', message: 'Dieses Spiel ist kostenlos spielbar.' },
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
              name: isGift ? `🎁 Geschenk: ${game.title}` : `🎮 ${game.title}`,
              description: isGift
                ? `Geschenk-Code für ${game.title} auf mich.io`
                : productDesc,
            },
            unit_amount: unitAmountCents,
          },
          quantity: 1,
        },
      ],
      metadata: {
        type: 'game_purchase',
        gameId: game.id,
        gameSlug: game.slug,
        gameTitle: game.title,
        isGift: isGift ? 'true' : 'false',
      },
      success_url: isGift
        ? `${origin}/gift?session_id={CHECKOUT_SESSION_ID}`
        : `${origin}/games/${game.slug}?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/games/${game.slug}?purchase=cancelled`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err: any) {
    console.error('Stripe Game Checkout Error:', err);
    return NextResponse.json(
      {
        error: 'STRIPE_ERROR',
        message: err.message || 'Stripe Checkout konnte nicht gestartet werden.',
      },
      { status: 500 }
    );
  }
}
