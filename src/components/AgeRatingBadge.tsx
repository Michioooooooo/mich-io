'use client';

import { useEffect, useState } from 'react';
import {
  AGE_RATING_META,
  AgeRatingKey,
  fetchGameAgeRating,
  getLocalGameAgeRating,
} from '@/lib/ageRatingStore';

interface AgeRatingBadgeProps {
  rating: AgeRatingKey;
  size?: 'sm' | 'md';
}

export default function AgeRatingBadge({
  rating,
  size = 'sm',
}: AgeRatingBadgeProps) {
  if (!rating || rating === 'none') return null;
  const meta = AGE_RATING_META[rating];
  if (!meta) return null;

  if (size === 'md') {
    return (
      <div
        className={`inline-flex items-center gap-2 px-3 py-1.5 border-2 font-black shadow-md ${meta.badgeClass}`}
        title={meta.desc}
      >
        <span className="text-[10px] tracking-wider uppercase opacity-80">USK</span>
        <span className="text-lg leading-none tabular-nums">{meta.shortLabel}</span>
        <span className="text-[10px] font-bold hidden sm:inline opacity-90">
          · {meta.desc}
        </span>
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 border text-[9px] font-black uppercase tracking-tight leading-none ${meta.badgeClass}`}
      title={`${meta.label} — ${meta.desc}`}
    >
      <span>USK</span>
      <span className="tabular-nums">{meta.shortLabel}</span>
    </span>
  );
}

export function GameAgeRatingStrip({
  supabase,
  gameId,
}: {
  supabase: any;
  gameId: string;
}) {
  const [rating, setRating] = useState<AgeRatingKey>('none');

  useEffect(() => {
    setRating(getLocalGameAgeRating(gameId));
    fetchGameAgeRating(supabase, gameId).then((r) => setRating(r));
    const onUpdate = () => setRating(getLocalGameAgeRating(gameId));
    window.addEventListener('mich-age-rating-updated', onUpdate);
    return () => window.removeEventListener('mich-age-rating-updated', onUpdate);
  }, [supabase, gameId]);

  if (!rating || rating === 'none') return null;
  return (
    <div className="my-3 flex items-center">
      <AgeRatingBadge rating={rating} size="md" />
    </div>
  );
}
