'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  CREATOR_SHARE_PERCENT,
  DEFAULT_DOUBLE_CREATOR_EVENT,
  fetchDoubleCreatorEvent,
  getActiveCreatorCode,
  getEffectiveCreatorSharePercent,
  isChristmasCreatorShareActive,
  isDoubleCreatorEventActive,
  validateAndSetCreatorCode,
  clearActiveCreatorCode,
  type DoubleCreatorEventConfig,
} from '@/lib/creatorCodeStore';
import { Heart, Check, Loader2, X, Zap } from 'lucide-react';

export default function SupportCreatorBar() {
  const supabase = createClient();
  const [active, setActive] = useState<{
    code: string;
    creatorName: string;
    daysLeft: number;
  } | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [inputCode, setInputCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [creatorEvent, setCreatorEvent] = useState<DoubleCreatorEventConfig>(
    DEFAULT_DOUBLE_CREATOR_EVENT
  );

  const sync = () => {
    const cur = getActiveCreatorCode();
    setActive(cur ? { code: cur.code, creatorName: cur.creatorName, daysLeft: cur.daysLeft } : null);
  };

  useEffect(() => {
    sync();
    window.addEventListener('mich-creator-code-updated', sync);
    fetchDoubleCreatorEvent(supabase).then(setCreatorEvent);
    const onEventUpdate = (e: Event) => {
      const detail = (e as CustomEvent<DoubleCreatorEventConfig>).detail;
      if (detail) setCreatorEvent(detail);
      else fetchDoubleCreatorEvent(supabase).then(setCreatorEvent);
    };
    window.addEventListener('mich-creator-event-updated', onEventUpdate);

    const params = new URLSearchParams(window.location.search);
    const creatorParam = params.get('creator');
    if (creatorParam) {
      validateAndSetCreatorCode(supabase, creatorParam).then((res) => {
        if (res.success && res.support) {
          sync();
          setMessage({
            type: 'success',
            text: `🌟 Creator-Code "${res.support.code}" automatisch aktiviert!`,
          });
        }
      });
    }

    return () => {
      window.removeEventListener('mich-creator-code-updated', sync);
      window.removeEventListener('mich-creator-event-updated', onEventUpdate);
    };
  }, [supabase]);

  const eventActive = isDoubleCreatorEventActive(creatorEvent);
  const christmasActive = isChristmasCreatorShareActive();
  const effectivePercent = getEffectiveCreatorSharePercent(creatorEvent);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await validateAndSetCreatorCode(supabase, inputCode);
      if (!res.success || !res.support) {
        setMessage({ type: 'error', text: res.error || 'Ungültiger Creator-Code.' });
        return;
      }
      setInputCode('');
      setIsEditing(false);
      sync();
      setMessage({
        type: 'success',
        text: `🌟 Du unterstützt jetzt ${res.support.creatorName} (14 Tage aktiv)!`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl bg-gradient-to-r from-[#1a1529] via-[#15182b] to-[#13202e] border border-pink-400/30 px-4 py-3.5 shadow-lg space-y-2">
      {christmasActive && (
        <div className="rounded-xl bg-gradient-to-r from-red-500/20 via-amber-400/15 to-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-black text-white">
          <span className="inline-flex items-center gap-1.5 text-emerald-200">
            <span>🎄</span>
            <span>
              Weihnachts-Special: {effectivePercent} % Creator-Anteil auf alle Käufe!
            </span>
          </span>
          <span className="text-[10px] text-amber-200 font-bold">
            21.12. – 24.12.2026 (23:59 Uhr)
          </span>
        </div>
      )}
      {eventActive && (
        <div className="rounded-xl bg-gradient-to-r from-pink-500/20 via-amber-400/15 to-emerald-500/20 border border-pink-400/40 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-black text-white">
          <span className="inline-flex items-center gap-1.5 text-amber-200">
            <Zap className="w-3.5 h-3.5 text-amber-300" />
            <span>
              {creatorEvent.title}: {creatorEvent.multiplier}× Creator-Coins ({effectivePercent} % Anteil)!
            </span>
          </span>
          {creatorEvent.endsAt && (
            <span className="text-[10px] text-zinc-300 font-bold">
              Bis {new Date(creatorEvent.endsAt).toLocaleString('de-DE')}
            </span>
          )}
        </div>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-pink-500/20 border border-pink-400/35 text-pink-300 flex items-center justify-center shrink-0">
            <Heart className="w-4 h-4 fill-pink-400/40" />
          </div>
          {active && !isEditing ? (
            <div className="min-w-0">
              <div className="text-xs font-black text-white flex items-center gap-1.5 flex-wrap">
                <span>Du unterstützt:</span>
                <span className="text-pink-300">{active.creatorName}</span>
                <span className="font-mono text-[11px] bg-pink-500/20 border border-pink-400/35 px-2 py-0.5 rounded text-pink-200">
                  {active.code}
                </span>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="text-[11px] text-zinc-400">
                Noch {active.daysLeft} Tage aktiv · {effectivePercent} % Creator-Anteil in 🪙 Coins bei Käufen
                {eventActive ? ` (⚡ ${creatorEvent.multiplier}× Event!)` : ''}
              </div>
            </div>
          ) : (
            <div>
              <div className="text-xs font-black text-white">
                🌟 Support-a-Creator (Creator-Code)
              </div>
              <div className="text-[11px] text-zinc-400">
                Unterstütze deinen Lieblings-Creator 14 Tage lang kostenlos bei jedem Kauf!
              </div>
            </div>
          )}
        </div>

        {active && !isEditing ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsEditing(true);
                setMessage(null);
              }}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white cursor-pointer"
            >
              Ändern
            </button>
            <button
              type="button"
              onClick={() => {
                clearActiveCreatorCode();
                sync();
                setMessage(null);
              }}
              className="p-1.5 rounded-xl bg-white/5 hover:bg-red-500/15 text-zinc-400 hover:text-red-300 cursor-pointer"
              title="Creator-Code entfernen"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex items-center gap-2 shrink-0">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => {
                setInputCode(e.target.value.toUpperCase());
                setMessage(null);
              }}
              placeholder="Creator-Code..."
              className="w-40 sm:w-44 bg-black/45 border border-white/15 rounded-xl px-3 py-1.5 text-xs font-mono font-black text-white uppercase focus:outline-none focus:border-pink-400"
            />
            <button
              type="submit"
              disabled={loading || !inputCode.trim()}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 hover:brightness-110 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <span>Unterstützen</span>}
            </button>
            {isEditing && (
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="p-1.5 rounded-xl bg-white/5 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>
        )}
      </div>

      {message && (
        <div
          className={`text-[11px] font-bold px-3 py-1.5 rounded-lg ${
            message.type === 'success'
              ? 'bg-emerald-500/15 text-emerald-300'
              : 'bg-red-500/15 text-red-300'
          }`}
        >
          {message.text}
        </div>
      )}
    </div>
  );
}
