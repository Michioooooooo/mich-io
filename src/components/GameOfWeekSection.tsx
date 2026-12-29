'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game } from '@/types/database';
import {
  castGotwVote,
  fetchGotwState,
  getCurrentWeekKey,
  getMyGotwVote,
} from '@/lib/gameOfWeekStore';
import { ArrowRight, Check, Crown, Trophy, Vote } from 'lucide-react';

interface GameOfWeekSectionProps {
  games: Game[];
}

export default function GameOfWeekSection({ games }: GameOfWeekSectionProps) {
  const supabase = useMemo(() => createClient(), []);
  const [weekKey, setWeekKey] = useState(getCurrentWeekKey());
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [myVote, setMyVote] = useState<string | null>(null);
  const [voting, setVoting] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const wk = getCurrentWeekKey();
    setWeekKey(wk);
    setMyVote(getMyGotwVote(wk));
    fetchGotwState(supabase).then((st) => {
      setWeekKey(st.weekKey);
      setVotes(st.votes || {});
      setMyVote(getMyGotwVote(st.weekKey));
    });
  }, [supabase]);

  if (!games || games.length === 0) return null;

  const totalVotes = games.reduce((sum, g) => sum + (Number(votes[g.id]) || 0), 0);
  const ranked = [...games].sort(
    (a, b) => (Number(votes[b.id]) || 0) - (Number(votes[a.id]) || 0)
  );
  const leader = ranked[0];
  const leaderVotes = leader ? Number(votes[leader.id]) || 0 : 0;

  const handleVote = async (gameId: string, title: string) => {
    if (myVote || voting) return;
    setVoting(true);
    const res = await castGotwVote(supabase, gameId);
    setVotes(res.state.votes || {});
    if (res.ok) {
      setMyVote(gameId);
      setFeedback(`✓ Deine Stimme für „${title}“ wurde gezählt!`);
    } else {
      setFeedback(res.error || 'Bereits abgestimmt.');
    }
    setVoting(false);
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#1f1606] via-[#0e1626] to-[#1a0f2e] border-2 border-amber-300/80 shadow-[0_0_40px_rgba(251,191,36,0.2)] p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-amber-300/30 pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-amber-300 text-black text-[10px] font-black uppercase tracking-wider">
            <Trophy className="w-3 h-3" />
            <span>Community-Wahl · {weekKey}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">
            🏆 Spiel der Woche (Live-Voting)
          </h2>
          <p className="text-xs text-[#cbd5e1]">
            Stimme <strong>1× pro Woche</strong> für dein Lieblings-Spiel ab —{' '}
            <strong className="text-amber-300">{totalVotes}</strong> Stimme{totalVotes === 1 ? '' : 'n'} abgegeben!
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="shrink-0 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-black text-xs font-black uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-1.5"
        >
          <Vote className="w-3.5 h-3.5" />
          <span>{expanded ? 'Ausblenden' : myVote ? 'Ergebnisse ansehen' : 'Jetzt abstimmen'}</span>
        </button>
      </div>

      {/* Leader Spotlight */}
      {leader && (
        <div className="bg-black/45 border border-amber-300/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-12 rounded overflow-hidden bg-[#111b2c] border border-amber-300/60 shrink-0 flex items-center justify-center">
              {leader.cover_url ? (
                <img
                  src={leader.cover_url}
                  alt={leader.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Crown className="w-6 h-6 text-amber-300" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                🥇 Aktuell Platz #1
              </div>
              <div className="text-base sm:text-lg font-black text-white truncate">
                {leader.title}
              </div>
              <div className="text-[11px] font-mono text-[#94a3b8]">
                {leaderVotes} Stimme{leaderVotes === 1 ? '' : 'n'}
                {totalVotes > 0 ? ` · ${Math.round((leaderVotes / totalVotes) * 100)} %` : ''}
              </div>
            </div>
          </div>

          <Link
            href={`/games/${leader.slug}`}
            className="shrink-0 px-4 py-2 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5"
          >
            <span>Jetzt spielen</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {feedback && (
        <div className="px-3.5 py-2 bg-emerald-500/20 border border-emerald-400/60 text-emerald-200 text-xs font-bold">
          {feedback}
        </div>
      )}

      {/* Voting List */}
      {expanded && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ranked.map((g, idx) => {
            const count = Number(votes[g.id]) || 0;
            const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            const isPicked = myVote === g.id;
            return (
              <div
                key={g.id}
                className={`bg-black/45 border p-3.5 flex flex-col justify-between gap-3 ${
                  isPicked ? 'border-emerald-400' : idx === 0 && count > 0 ? 'border-amber-300/70' : 'border-white/15'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-black text-white truncate">
                      #{idx + 1} {g.title}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-amber-300 shrink-0">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-black/70 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        idx === 0 && count > 0
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-200'
                          : 'bg-[#66c0f4]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={Boolean(myVote) || voting}
                  onClick={() => handleVote(g.id, g.title)}
                  className={`w-full py-2 text-[11px] font-black uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-1 ${
                    isPicked
                      ? 'bg-emerald-500/25 border border-emerald-400 text-emerald-200 cursor-default'
                      : myVote
                      ? 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
                      : 'bg-amber-400 hover:bg-amber-300 text-black'
                  }`}
                >
                  {isPicked ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Gewählt</span>
                    </>
                  ) : myVote ? (
                    <span>Bereits abgestimmt</span>
                  ) : (
                    <span>Abstimmen</span>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
