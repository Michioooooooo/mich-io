'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  GameReview,
  fetchGameReviews,
  submitGameReview,
  replyToGameReview,
  deleteGameReview,
} from '@/lib/reviewsStore';
import { isPremiumUser, isStudioVipUser } from '@/lib/premiumStore';
import { Star, MessageSquare, Send, Reply, Trash2, Crown, Sparkles } from 'lucide-react';

interface GameReviewsSectionProps {
  gameId: string;
  isOwner: boolean;
  accentColor: string;
}

export default function GameReviewsSection({
  gameId,
  isOwner,
  accentColor,
}: GameReviewsSectionProps) {
  const supabase = createClient();
  const [reviews, setReviews] = useState<GameReview[]>([]);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [authorName, setAuthorName] = useState('Spieler');

  useEffect(() => {
    fetchGameReviews(supabase, gameId).then(setReviews);

    supabase.auth.getUser().then(async ({ data }) => {
      const u = data?.user;
      if (!u) return;
      setCurrentUserId(u.id);
      const { data: prof } = await supabase
        .from('profiles')
        .select('display_name, username')
        .eq('id', u.id)
        .single();
      setAuthorName(prof?.display_name || prof?.username || u.email?.split('@')[0] || 'Spieler');
    });
  }, [gameId, supabase]);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / reviews.length).toFixed(1)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    try {
      const badge: GameReview['author_badge'] = isOwner
        ? 'creator'
        : isStudioVipUser()
        ? 'vip'
        : isPremiumUser()
        ? 'pro'
        : null;

      const created = await submitGameReview(supabase, {
        gameId,
        userId: currentUserId,
        authorName,
        authorBadge: badge,
        rating,
        content,
      });
      setReviews((prev) => [created, ...prev]);
      setContent('');
      setRating(5);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="game-card-theme bg-[#13131f]/80 backdrop-blur-md border border-white/10 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div>
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5" style={{ color: accentColor }} />
            <span>Bewertungen &amp; Kommentare ({reviews.length})</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Bewerte das Spiel mit 1–5 Sternen und hinterlasse Feedback für den Creator.
          </p>
        </div>

        {avgRating && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-300 font-black text-sm shrink-0">
            <Star className="w-4 h-4 fill-amber-300" />
            <span>{avgRating} / 5.0</span>
          </div>
        )}
      </div>

      {/* Write Review Form */}
      <form onSubmit={handleSubmit} className="bg-black/35 border border-white/10 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-bold text-zinc-300">Deine Bewertung:</span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = star <= (hoverRating || rating);
              return (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  onClick={() => setRating(star)}
                  className="p-1 cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-5 h-5 ${
                      active ? 'text-amber-300 fill-amber-300' : 'text-zinc-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Wie gefällt dir das Spiel? Schreibe einen Kommentar..."
          className="w-full bg-[#0e0e18] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-amber-400 resize-none"
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-zinc-400">
            Posten als <strong className="text-zinc-200">{authorName}</strong>
          </span>
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            style={{ backgroundColor: accentColor }}
            className="px-4 py-2 rounded-xl text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Sende...' : 'Kommentar posten'}</span>
          </button>
        </div>
      </form>

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-6 text-xs text-zinc-400 bg-black/20 rounded-2xl border border-white/5">
          Noch keine Bewertungen. Sei der Erste!
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-white">{rev.author_name}</span>
                    {rev.author_badge === 'creator' && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/35">
                        👑 CREATOR
                      </span>
                    )}
                    {rev.author_badge === 'vip' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-400/20 text-cyan-200 border border-cyan-300/35">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>💎 VIP</span>
                      </span>
                    )}
                    {rev.author_badge === 'pro' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/15 text-amber-200 border border-amber-400/30">
                        <Crown className="w-2.5 h-2.5" />
                        <span>PRO</span>
                      </span>
                    )}
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3 h-3 ${
                            s <= rev.rating ? 'text-amber-300 fill-amber-300' : 'text-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {new Date(rev.created_at).toLocaleDateString('de-DE')}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isOwner && !rev.creator_reply && (
                    <button
                      type="button"
                      onClick={() => {
                        setReplyingId(replyingId === rev.id ? null : rev.id);
                        setReplyText('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Reply className="w-3 h-3" />
                      <span>Antworten</span>
                    </button>
                  )}
                  {(isOwner || (currentUserId && rev.user_id === currentUserId)) && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteGameReview(supabase, gameId, rev.id);
                        setReviews((prev) => prev.filter((item) => item.id !== rev.id));
                      }}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      title="Löschen"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-zinc-200 leading-relaxed whitespace-pre-line">
                {rev.content}
              </p>

              {/* Creator Reply */}
              {rev.creator_reply && (
                <div className="ml-3 pl-3 border-l-2 border-amber-400/50 bg-amber-400/5 rounded-r-xl p-2.5 space-y-1">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                    👑 Antwort vom Creator
                  </div>
                  <p className="text-xs text-zinc-200">{rev.creator_reply}</p>
                </div>
              )}

              {/* Inline Creator Reply Form */}
              {isOwner && replyingId === rev.id && (
                <div className="pt-2 flex items-center gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Offizielle Creator-Antwort schreiben..."
                    className="flex-1 bg-[#0e0e18] border border-amber-400/35 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={!replyText.trim()}
                    onClick={async () => {
                      await replyToGameReview(supabase, gameId, rev.id, replyText);
                      setReviews((prev) =>
                        prev.map((item) =>
                          item.id === rev.id
                            ? {
                                ...item,
                                creator_reply: replyText.trim(),
                                creator_replied_at: new Date().toISOString(),
                              }
                            : item
                        )
                      );
                      setReplyingId(null);
                      setReplyText('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer disabled:opacity-50"
                  >
                    Senden
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
