'use client';

import { useEffect, useState } from 'react';
import {
  AGE_RATING_META,
  AGE_RATING_OPTIONS,
  AgeRatingKey,
  fetchGameAgeRating,
  getLocalGameAgeRating,
  saveGameAgeRating,
} from '@/lib/ageRatingStore';
import { Check, ShieldAlert } from 'lucide-react';

interface GameAgeRatingEditorProps {
  supabase: any;
  gameId: string;
}

export default function GameAgeRatingEditor({
  supabase,
  gameId,
}: GameAgeRatingEditorProps) {
  const [rating, setRating] = useState<AgeRatingKey>('none');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    setRating(getLocalGameAgeRating(gameId));
    fetchGameAgeRating(supabase, gameId).then((remote) => {
      setRating(remote);
    });
  }, [supabase, gameId]);

  const handleSelect = async (next: AgeRatingKey) => {
    setRating(next);
    setSaving(true);
    setSavedMsg(false);
    await saveGameAgeRating(supabase, gameId, next);
    setSaving(false);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2200);
  };

  return (
    <div className="bg-[#0f1722] border border-[#2a475e] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-300" />
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider">
              Altersstufe (USK-Freigabe)
            </h3>
            <p className="text-[11px] text-[#8f98a0]">
              Wird als farbiges USK-Badge auf der Spielkarte &amp; Spieleseite angezeigt.
            </p>
          </div>
        </div>
        {savedMsg && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[11px] font-bold">
            <Check className="w-3.5 h-3.5" />
            <span>Gespeichert!</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2.5">
        {AGE_RATING_OPTIONS.map((key) => {
          const meta = AGE_RATING_META[key];
          const active = rating === key;
          return (
            <button
              key={key}
              type="button"
              disabled={saving}
              onClick={() => handleSelect(key)}
              className={`p-3 rounded-xl border-2 text-center transition-all cursor-pointer disabled:opacity-60 flex flex-col items-center justify-center gap-1 ${
                active
                  ? `${meta.badgeClass} scale-[1.03] shadow-lg ring-2 ring-white/70`
                  : 'bg-[#16202d] border-[#2a475e] text-[#c7d5e0] hover:border-white/50'
              }`}
            >
              <span className="text-lg font-black leading-none">
                {key === 'none' ? '—' : `USK ${meta.shortLabel}`}
              </span>
              <span className="text-[9px] font-bold leading-tight opacity-85">
                {key === 'none' ? 'Keine' : meta.shortLabel === '0' ? 'Ab 0 J.' : `Ab ${meta.shortLabel} J.`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
