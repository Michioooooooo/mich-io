'use client';

export interface GameReview {
  id: string;
  game_id: string;
  user_id: string | null;
  author_name: string;
  author_badge?: 'creator' | 'vip' | 'pro' | null;
  rating: number;
  content: string;
  creator_reply?: string | null;
  creator_replied_at?: string | null;
  created_at: string;
}

const REVIEWS_PREFIX = 'mich_game_reviews_v1_';

function readLocalReviews(gameId: string): GameReview[] {
  if (typeof window === 'undefined' || !gameId) return [];
  try {
    const raw = localStorage.getItem(REVIEWS_PREFIX + gameId);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalReviews(gameId: string, list: GameReview[]) {
  if (typeof window === 'undefined' || !gameId) return;
  try {
    localStorage.setItem(REVIEWS_PREFIX + gameId, JSON.stringify(list));
  } catch {}
}

export async function fetchGameReviews(supabase: any, gameId: string): Promise<GameReview[]> {
  const local = readLocalReviews(gameId);
  try {
    const { data, error } = await supabase
      .from('game_reviews')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      const seen = new Set(data.map((r: GameReview) => r.id));
      const merged = [...data, ...local.filter((l) => !seen.has(l.id))];
      return merged;
    }
  } catch {}
  return local;
}

export async function submitGameReview(
  supabase: any,
  input: {
    gameId: string;
    userId: string | null;
    authorName: string;
    authorBadge: 'creator' | 'vip' | 'pro' | null;
    rating: number;
    content: string;
  }
): Promise<GameReview> {
  const review: GameReview = {
    id: crypto.randomUUID ? crypto.randomUUID() : `rev_${Date.now()}`,
    game_id: input.gameId,
    user_id: input.userId,
    author_name: input.authorName,
    author_badge: input.authorBadge,
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    content: input.content.trim(),
    creator_reply: null,
    creator_replied_at: null,
    created_at: new Date().toISOString(),
  };

  const local = readLocalReviews(input.gameId);
  writeLocalReviews(input.gameId, [review, ...local]);

  try {
    const { data, error } = await supabase
      .from('game_reviews')
      .insert({
        id: review.id,
        game_id: review.game_id,
        user_id: review.user_id,
        author_name: review.author_name,
        author_badge: review.author_badge,
        rating: review.rating,
        content: review.content,
      })
      .select()
      .single();
    if (!error && data) return data as GameReview;
  } catch {}

  return review;
}

export async function replyToGameReview(
  supabase: any,
  gameId: string,
  reviewId: string,
  replyText: string
) {
  const now = new Date().toISOString();
  const local = readLocalReviews(gameId);
  writeLocalReviews(
    gameId,
    local.map((r) =>
      r.id === reviewId ? { ...r, creator_reply: replyText.trim(), creator_replied_at: now } : r
    )
  );

  try {
    await supabase
      .from('game_reviews')
      .update({ creator_reply: replyText.trim(), creator_replied_at: now })
      .eq('id', reviewId);
  } catch {}
}

export async function deleteGameReview(supabase: any, gameId: string, reviewId: string) {
  const local = readLocalReviews(gameId);
  writeLocalReviews(
    gameId,
    local.filter((r) => r.id !== reviewId)
  );

  try {
    await supabase.from('game_reviews').delete().eq('id', reviewId);
  } catch {}
}
