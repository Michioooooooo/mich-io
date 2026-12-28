'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AGE_RATING_META,
  AgeRatingKey,
  fetchGameAgeRating,
  getLocalGameAgeRating,
} from '@/lib/ageRatingStore';
import { ArrowLeft, ShieldAlert, ShieldCheck } from 'lucide-react';

const REQUIRED_AGE: Record<AgeRatingKey, number> = {
  none: 0,
  usk0: 0,
  usk6: 6,
  usk12: 12,
  usk16: 16,
  usk18: 18,
};

function isAgeVerifiedFor(minAge: number): boolean {
  if (minAge <= 0) return true;
  if (typeof window === 'undefined') return false;
  try {
    const saved = Number(localStorage.getItem('mich_verified_age_max_v1') || '0');
    return Number.isFinite(saved) && saved >= minAge;
  } catch {
    return false;
  }
}

function saveVerifiedAge(age: number): void {
  if (typeof window === 'undefined') return;
  try {
    const prev = Number(localStorage.getItem('mich_verified_age_max_v1') || '0');
    if (age > prev) {
      localStorage.setItem('mich_verified_age_max_v1', String(Math.floor(age)));
    }
  } catch {}
}

function calculateAge(day: number, month: number, year: number): number | null {
  if (
    !Number.isInteger(day) ||
    !Number.isInteger(month) ||
    !Number.isInteger(year) ||
    day < 1 ||
    day > 31 ||
    month < 1 ||
    month > 12 ||
    year < 1900 ||
    year > new Date().getFullYear()
  ) {
    return null;
  }
  const today = new Date();
  let age = today.getFullYear() - year;
  const mDiff = today.getMonth() + 1 - month;
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
    age -= 1;
  }
  return age;
}

interface AgeVerificationGateProps {
  supabase: any;
  gameId: string;
  gameTitle: string;
}

export default function AgeVerificationGate({
  supabase,
  gameId,
  gameTitle,
}: AgeVerificationGateProps) {
  const [rating, setRating] = useState<AgeRatingKey>('none');
  const [verified, setVerified] = useState(true);
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    const evaluate = (r: AgeRatingKey) => {
      setRating(r);
      const req = REQUIRED_AGE[r] || 0;
      if (req >= 12) {
        setVerified(isAgeVerifiedFor(req));
      } else {
        setVerified(true);
      }
    };
    evaluate(getLocalGameAgeRating(gameId));
    fetchGameAgeRating(supabase, gameId).then(evaluate);

    const onUpdate = () => evaluate(getLocalGameAgeRating(gameId));
    window.addEventListener('mich-age-rating-updated', onUpdate);
    return () => window.removeEventListener('mich-age-rating-updated', onUpdate);
  }, [supabase, gameId]);

  const minAge = REQUIRED_AGE[rating] || 0;
  if (verified || minAge < 12) return null;

  const meta = AGE_RATING_META[rating];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const age = calculateAge(Number(day), Number(month), Number(year));
    if (age === null) {
      setError('Bitte gib ein gültiges Geburtsdatum ein (TT / MM / JJJJ).');
      return;
    }
    if (age < minAge) {
      setDenied(true);
      setError(
        `Zugriff verweigert: Du bist ${age} Jahre alt. Dieses Spiel ist erst ab ${meta.label} freigegeben.`
      );
      return;
    }
    saveVerifiedAge(age);
    setVerified(true);
  };

  return (
    <div className="fixed inset-0 z-[130] bg-[#070b12]/95 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#16202d] border-2 border-[#2a475e] shadow-[0_0_50px_rgba(0,0,0,0.85)] p-6 sm:p-8 space-y-5 text-center">
        {/* Big USK Square */}
        <div
          className={`w-20 h-20 mx-auto border-4 flex flex-col items-center justify-center font-black shadow-xl ${meta.badgeClass}`}
        >
          <span className="text-[10px] tracking-widest uppercase opacity-80">USK</span>
          <span className="text-3xl leading-none tabular-nums">{meta.shortLabel}</span>
        </div>

        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-widest text-amber-300">
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Altersprüfung erforderlich</span>
          </div>
          <h2 className="text-2xl font-black text-white leading-tight">{gameTitle}</h2>
          <p className="text-xs text-[#c7d5e0] leading-relaxed">
            Dieses Spiel hat die Einstufung <strong>{meta.label}</strong> ({meta.desc}).
            Bitte bestätige dein Geburtsdatum, um fortzufahren.
          </p>
        </div>

        {denied ? (
          <div className="space-y-4">
            <div className="p-3.5 bg-red-950/70 border border-red-400/70 text-xs font-bold text-red-200 leading-relaxed">
              {error}
            </div>
            <Link
              href="/"
              className="w-full py-3 bg-[#2a475e] hover:bg-[#3d6c8e] text-white font-black uppercase tracking-wider text-xs inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Zurück zum Store</span>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 text-left">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Tag
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  placeholder="TT"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 bg-[#0f1722] border border-[#2a475e] focus:border-[#66c0f4] text-white text-center font-mono font-bold text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Monat
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  placeholder="MM"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 bg-[#0f1722] border border-[#2a475e] focus:border-[#66c0f4] text-white text-center font-mono font-bold text-sm outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Jahr
                </label>
                <input
                  type="number"
                  min={1900}
                  max={new Date().getFullYear()}
                  placeholder="JJJJ"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 bg-[#0f1722] border border-[#2a475e] focus:border-[#66c0f4] text-white text-center font-mono font-bold text-sm outline-none"
                />
              </div>
            </div>

            {error && (
              <div className="p-2.5 bg-red-950/60 border border-red-400/60 text-[11px] font-bold text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-[#5c7e10] hover:bg-[#75a114] text-white font-black uppercase tracking-wider text-xs cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Alter bestätigen &amp; fortfahren</span>
            </button>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-[11px] text-[#8f98a0] hover:text-white"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Zurück zum Store</span>
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
