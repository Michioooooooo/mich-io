'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  fetchAllPublicBankCards,
  getWeeklyInterestRate,
} from '@/lib/bankStore';
import { Activity, CreditCard, Gamepad2, Landmark, Sparkles, TrendingUp, ArrowRight } from 'lucide-react';

interface TelemetryState {
  totalGames: number | null;
  totalCards: number | null;
  vipCards: number | null;
  totalVault: number | null;
  interestPct: number;
  loading: boolean;
}

export default function OfficialTelemetryBox() {
  const [data, setData] = useState<TelemetryState>({
    totalGames: null,
    totalCards: null,
    vipCards: null,
    totalVault: null,
    interestPct: Math.round(getWeeklyInterestRate() * 100),
    loading: true,
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const supabase = createClient();
        const [gamesRes, cards] = await Promise.all([
          supabase
            .from('games')
            .select('id', { count: 'exact', head: true })
            .eq('is_published', true),
          fetchAllPublicBankCards(supabase),
        ]);
        if (!active) return;
        const totalVault = cards.reduce((sum, c) => sum + (Number(c.vaultBalance) || 0), 0);
        const vipCards = cards.filter((c) => c.tierId && c.tierId !== 'bronze').length;
        setData({
          totalGames: typeof gamesRes.count === 'number' ? gamesRes.count : 0,
          totalCards: cards.length,
          vipCards,
          totalVault,
          interestPct: Math.round(getWeeklyInterestRate() * 100),
          loading: false,
        });
      } catch {
        if (!active) return;
        setData((prev) => ({ ...prev, loading: false }));
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const fmt = (n: number | null) =>
    n === null ? '—' : n.toLocaleString('de-DE');

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#07111d] via-[#0c1d30] to-[#0a1420] border border-[#66c0f4]/50 shadow-[0_0_32px_rgba(102,192,244,0.12)]">
      {/* Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#66c0f4]/20 via-[#16202d] to-amber-400/15 border-b border-[#66c0f4]/30 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#66c0f4]" />
          <span className="text-xs font-black uppercase tracking-widest text-white">
            mich.io System-Zentrale · Live-Telemetrie
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-emerald-500/15 border border-emerald-400/50 text-emerald-300 text-[10px] font-black uppercase tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Echte Live-Daten
        </span>
      </div>

      {/* 4 Telemetry Cards */}
      <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-black/40 border border-[#2a475e] p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#8f98a0]">
            <span>Registrierte Spiele</span>
            <Gamepad2 className="w-3.5 h-3.5 text-[#66c0f4]" />
          </div>
          <div className="text-2xl font-black text-white tabular-nums">
            {data.loading ? '…' : fmt(data.totalGames)}
          </div>
          <div className="text-[10px] text-[#66c0f4]">Veröffentlicht auf mich.io</div>
        </div>

        <div className="bg-black/40 border border-[#2a475e] p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#8f98a0]">
            <span>Aktive VIP-Karten</span>
            <CreditCard className="w-3.5 h-3.5 text-amber-300" />
          </div>
          <div className="text-2xl font-black text-amber-300 tabular-nums">
            {data.loading ? '…' : fmt(data.vipCards)}
          </div>
          <div className="text-[10px] text-[#8f98a0]">
            {data.loading ? 'Lade…' : `${fmt(data.totalCards)} Karten gesamt`}
          </div>
        </div>

        <div className="bg-black/40 border border-[#2a475e] p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#8f98a0]">
            <span>Tresor-Gesamtguthaben</span>
            <Landmark className="w-3.5 h-3.5 text-[#beee11]" />
          </div>
          <div className="text-2xl font-black text-[#beee11] tabular-nums">
            {data.loading ? '…' : `${fmt(data.totalVault)} 🪙`}
          </div>
          <div className="text-[10px] text-[#8f98a0]">Alle Spieler-Tresore (/bank)</div>
        </div>

        <div className="bg-black/40 border border-[#2a475e] p-3.5 space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#8f98a0]">
            <span>Live-Zinssatz</span>
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-300 tabular-nums">
            +{data.interestPct.toLocaleString('de-DE')} %
          </div>
          <div className="text-[10px] text-emerald-400/90">pro Woche in der Bank</div>
        </div>
      </div>

      {/* Official Team Collab Announcement Strip */}
      <div className="mx-4 mb-4 p-3 bg-gradient-to-r from-emerald-500/15 via-[#102438] to-amber-500/15 border border-emerald-400/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Sparkles className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[10px] font-black uppercase tracking-widest text-emerald-300">
              ★ Offizielle Ankündigung · Kooperation
            </div>
            <div className="text-xs sm:text-sm font-bold text-white truncate">
              MineBlock × mich.io — Welle 3 startet!
            </div>
          </div>
        </div>
        <Link
          href="/news"
          className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black text-[11px] font-black uppercase tracking-wider"
        >
          <span>Zu den News</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
}
