import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '@/lib/adminAuth';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const isAdmin = await isAdminRequestAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from('games')
    .select('id, title, slug, genre, pricing_type, min_price, is_published, is_verified, is_banned, ban_reason, warning_message, is_downtime, downtime_reason, created_at, creator:profiles(username, display_name)')
    .order('created_at', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ games: data || [] });
}

export async function PATCH(req: NextRequest) {
  const isAdmin = await isAdminRequestAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { gameId, updates } = body;
    if (!gameId || !updates || typeof updates !== 'object') {
      return NextResponse.json({ error: 'Ungültige Daten.' }, { status: 400 });
    }

    const allowedKeys = [
      'is_published',
      'is_verified',
      'is_banned',
      'ban_reason',
      'warning_message',
      'is_downtime',
      'downtime_reason',
    ];
    const cleanUpdates: Record<string, any> = {};
    for (const k of allowedKeys) {
      if (k in updates) cleanUpdates[k] = updates[k];
    }
    cleanUpdates.updated_at = new Date().toISOString();

    const supabase = await createClient();
    const { data, error } = await supabase
      .from('games')
      .update(cleanUpdates)
      .eq('id', gameId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ game: data });
  } catch {
    return NextResponse.json({ error: 'Fehler beim Aktualisieren.' }, { status: 400 });
  }
}
