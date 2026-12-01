import { NextRequest, NextResponse } from 'next/server';
import { isAdminRequestAuthenticated } from '@/lib/adminAuth';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const isAdmin = await isAdminRequestAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
  }

  const supabase = await createClient();
  const [{ data: profiles, error: profErr }, { data: games }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, is_pro, created_at')
      .order('created_at', { ascending: false }),
    supabase.from('games').select('id, creator_id'),
  ]);

  if (profErr) {
    return NextResponse.json({ error: profErr.message }, { status: 500 });
  }

  const counts = new Map<string, number>();
  (games || []).forEach((g: any) => {
    counts.set(g.creator_id, (counts.get(g.creator_id) || 0) + 1);
  });

  const enriched = (profiles || []).map((p: any) => ({
    ...p,
    games_count: counts.get(p.id) || 0,
  }));

  return NextResponse.json({ users: enriched });
}

export async function PATCH(req: NextRequest) {
  const isAdmin = await isAdminRequestAuthenticated();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Nicht autorisiert.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { userId, is_pro } = body;
    if (!userId || typeof is_pro !== 'boolean') {
      return NextResponse.json({ error: 'Ungültige Daten.' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_pro })
      .eq('id', userId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ user: data });
  } catch {
    return NextResponse.json({ error: 'Fehler beim Aktualisieren.' }, { status: 400 });
  }
}
