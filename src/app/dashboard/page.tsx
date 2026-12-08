'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { Game } from '@/types/database';
import { getGameAnalytics, isPremiumUser, isStudioVipUser } from '@/lib/premiumStore';
import { DevCoupon, getGameCoupons } from '@/lib/devCouponsStore';
import { GameDlc, fetchGameDlcs, getOwnedDlcIds } from '@/lib/dlcStore';
import { GameReport, getLocalGameReports, REPORT_REASONS } from '@/lib/reportsStore';
import {
  CreatorCodeRecord,
  fetchMyCreatorCode,
  claimCreatorEarnedCoins,
} from '@/lib/creatorCodeStore';
import {
  Gamepad2,
  BarChart3,
  Tag,
  PackagePlus,
  Bug,
  UploadCloud,
  ExternalLink,
  Pencil,
  Copy,
  Check,
  Crown,
  Sparkles,
  Loader2,
  ArrowLeft,
  Heart,
  Wrench,
} from 'lucide-react';

interface GameSummary {
  game: Game;
  plays: number;
  totalSeconds: number;
  coupons: DevCoupon[];
  dlcs: GameDlc[];
  reports: GameReport[];
}

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  return `${mins}m`;
}

export default function CreatorDashboardPage() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [summaries, setSummaries] = useState<GameSummary[]>([]);
  const [ownedDlcIds, setOwnedDlcIds] = useState<string[]>([]);
  const [isPro, setIsPro] = useState(false);
  const [isVip, setIsVip] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [creatorCode, setCreatorCode] = useState<CreatorCodeRecord | null>(null);
  const [creatorClaimMsg, setCreatorClaimMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsPro(isPremiumUser());
    setIsVip(isStudioVipUser());
    setOwnedDlcIds(getOwnedDlcIds());

    async function loadDashboard() {
      setLoading(true);
      try {
        const { data: authData } = await supabase.auth.getUser();
        const currentUser = authData?.user || null;
        setUser(currentUser);

        if (!currentUser) {
          setSummaries([]);
          return;
        }

        const { data: gamesData } = await supabase
          .from('games')
          .select('*')
          .eq('creator_id', currentUser.id)
          .order('created_at', { ascending: false });

        const games = (gamesData || []) as Game[];
        const allReports = getLocalGameReports();

        const nextSummaries: GameSummary[] = await Promise.all(
          games.map(async (game) => {
            const bySlug = getGameAnalytics(game.slug);
            const byId = getGameAnalytics(game.id);
            const plays = Math.max(bySlug.plays, byId.plays);
            const totalSeconds = Math.max(bySlug.totalSeconds, byId.totalSeconds);
            const coupons = getGameCoupons(game.id);
            const dlcs = await fetchGameDlcs(supabase, game.id);
            const reports = allReports.filter(
              (r) => r.game_id === game.id || r.game_slug === game.slug
            );
            return { game, plays, totalSeconds, coupons, dlcs, reports };
          })
        );

        setSummaries(nextSummaries);
        const myCode = await fetchMyCreatorCode(supabase, currentUser.id);
        setCreatorCode(myCode);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [supabase]);

  const totalPlays = summaries.reduce((sum, s) => sum + s.plays, 0);
  const totalSeconds = summaries.reduce((sum, s) => sum + s.totalSeconds, 0);
  const allCoupons = summaries.flatMap((s) =>
    s.coupons.map((c) => ({ ...c, gameTitle: s.game.title }))
  );
  const totalCouponUses = allCoupons.reduce((sum, c) => sum + c.usedCount, 0);
  const allDlcs = summaries.flatMap((s) =>
    s.dlcs.map((d) => ({ ...d, gameTitle: s.game.title }))
  );
  const allReports = summaries.flatMap((s) => s.reports);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 flex flex-col items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="w-8 h-8 animate-spin text-[#fa5c5c]" />
        <p className="text-sm font-bold">Lade Creator-Dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="rounded-3xl bg-[#141422] border border-white/10 p-8 space-y-4 shadow-2xl">
          <Gamepad2 className="w-10 h-10 text-[#fa5c5c] mx-auto" />
          <h1 className="text-2xl font-black text-white">Creator-Dashboard</h1>
          <p className="text-sm text-zinc-400">
            Bitte melde dich an, um deine Spiele, Plays, Dev-Coupons, DLCs und Meldungen zu verwalten.
          </p>
          <Link
            href="/auth"
            className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white font-black text-xs"
          >
            Jetzt anmelden
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-8">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-br from-[#1b1526] via-[#131524] to-[#101826] border border-white/12 p-6 sm:p-8 shadow-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-white bg-white/[0.06] border border-white/10 px-3 py-1.5 rounded-xl"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Startseite</span>
            </Link>
            {isVip ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-400/20 border border-cyan-300/40 text-cyan-200 text-[11px] font-black">
                <Sparkles className="w-3.5 h-3.5" />
                <span>💎 TEAM VIP CREATOR</span>
              </span>
            ) : isPro ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[11px] font-black">
                <Crown className="w-3.5 h-3.5" />
                <span>👑 PRO CREATOR</span>
              </span>
            ) : null}
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            🛠️ Creator-Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-zinc-300">
            Alle deine Spiele, Gesamt-Plays, Dev-Coupons, DLCs und Bug-Meldungen zentral an einem Ort.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/dashboard/upload"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white font-black text-xs shadow-lg shadow-[#fa5c5c]/20"
          >
            <UploadCloud className="w-4 h-4" />
            <span>+ Neues Spiel hochladen</span>
          </Link>
          <Link
            href="/creator-code"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/30 text-pink-200 font-bold text-xs"
          >
            <Heart className="w-4 h-4 text-pink-400" />
            <span>Creator-Code</span>
          </Link>
          <Link
            href="/dashboard/profile"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs"
          >
            <span>Profil &amp; Design</span>
          </Link>
        </div>
      </div>

      {/* Support-a-Creator Card */}
      <div className="rounded-3xl bg-gradient-to-r from-[#1f1328] via-[#171529] to-[#121c2c] border border-pink-400/30 p-6 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Heart className="w-5 h-5 text-pink-400 fill-pink-400/40" />
            <h2 className="text-lg font-black text-white">🌟 Support-a-Creator Code</h2>
            {creatorCode && (
              <span
                className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                  creatorCode.is_active
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                    : 'bg-zinc-500/20 text-zinc-300 border-zinc-400/30'
                }`}
              >
                {creatorCode.is_active ? 'AKTIV' : 'PAUSIERT'}
              </span>
            )}
          </div>
          {creatorCode ? (
            <p className="text-xs text-zinc-300">
              Dein Code: <strong className="font-mono text-pink-300">{creatorCode.code}</strong> ·{' '}
              <strong>{creatorCode.supporters_count}</strong> Unterstützer ·{' '}
              <strong>{creatorCode.purchases_count}</strong> Käufe ·{' '}
              Verdient: <strong className="text-amber-300">{creatorCode.earned_coins} 🪙</strong>
            </p>
          ) : (
            <p className="text-xs text-zinc-400">
              Du hast aktuell noch keinen Creator-Code. Creator-Codes werden zentral über Supabase (<code className="text-pink-300">creator_codes</code>) vergeben &amp; benannt.
            </p>
          )}
          {creatorClaimMsg && (
            <p className="text-xs font-bold text-emerald-300">{creatorClaimMsg}</p>
          )}
        </div>

        {creatorCode && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const url = `https://michioooooooo.github.io/mich-io/shop/?creator=${creatorCode.code}`;
                navigator.clipboard?.writeText(url);
                setCreatorClaimMsg(`🔗 Link kopiert: ${url}`);
              }}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Creator-Link kopieren</span>
            </button>
            <button
              type="button"
              disabled={creatorCode.earned_coins <= 0}
              onClick={async () => {
                const res = await claimCreatorEarnedCoins(supabase, creatorCode);
                if (res.success) {
                  setCreatorCode((prev) => (prev ? { ...prev, earned_coins: 0 } : prev));
                  setCreatorClaimMsg(`🎉 +${res.coinsClaimed} 🪙 Creator-Coins abgeholt!`);
                }
              }}
              className={`px-4 py-2.5 rounded-xl text-xs font-black cursor-pointer ${
                creatorCode.earned_coins > 0
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black hover:brightness-110'
                  : 'bg-white/5 text-zinc-500 border border-white/10 cursor-not-allowed'
              }`}
            >
              🪙 {creatorCode.earned_coins} Coins abholen
            </button>
          </div>
        )}
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#141422] border border-white/10 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
            <span>Eigene Spiele</span>
            <Gamepad2 className="w-4 h-4 text-[#fa5c5c]" />
          </div>
          <div className="text-3xl font-black text-white">{summaries.length}</div>
          <div className="text-[11px] text-zinc-400">
            {summaries.filter((s) => s.game.pricing_type === 'paid').length} kostenpflichtig ·{' '}
            {summaries.filter((s) => s.game.pricing_type !== 'paid').length} gratis/PWYW
          </div>
        </div>

        <div className="rounded-2xl bg-[#141422] border border-white/10 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
            <span>Gesamt-Plays</span>
            <BarChart3 className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-3xl font-black text-sky-300">{totalPlays}</div>
          <div className="text-[11px] text-zinc-400">
            Spielzeit gesamt: {formatDuration(totalSeconds)}
          </div>
        </div>

        <div className="rounded-2xl bg-[#141422] border border-white/10 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
            <span>Dev-Coupons &amp; DLCs</span>
            <Tag className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-emerald-300">
            {allCoupons.length} / {allDlcs.length}
          </div>
          <div className="text-[11px] text-zinc-400">
            {totalCouponUses} Coupon-Einlösungen gesamt
          </div>
        </div>

        <div className="rounded-2xl bg-[#141422] border border-white/10 p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-400">
            <span>Bug-Meldungen</span>
            <Bug className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-300">{allReports.length}</div>
          <div className="text-[11px] text-zinc-400">
            {allReports.filter((r) => r.status === 'open').length} offen
          </div>
        </div>
      </div>

      {/* Games Overview */}
      <div className="rounded-3xl bg-[#141422] border border-white/10 p-6 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-white flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-[#fa5c5c]" />
            <span>Deine Spiele ({summaries.length})</span>
          </h2>
        </div>

        {summaries.length === 0 ? (
          <div className="text-center py-10 bg-black/25 rounded-2xl border border-white/5 space-y-3">
            <p className="text-sm text-zinc-400">Du hast noch keine Spiele hochgeladen.</p>
            <Link
              href="/dashboard/upload"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fa5c5c] text-white font-bold text-xs"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Erstes Spiel hochladen</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summaries.map(({ game, plays, totalSeconds: secs, coupons, dlcs, reports }) => (
              <div
                key={game.id}
                className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {game.cover_url ? (
                    <img
                      src={game.cover_url}
                      alt={game.title}
                      className="w-16 h-12 rounded-xl object-cover border border-white/10 shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                      <Gamepad2 className="w-5 h-5 text-zinc-500" />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="font-black text-sm text-white truncate">{game.title}</div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                      <span className="font-bold text-amber-300">
                        {game.pricing_type === 'paid'
                          ? `${Number(game.min_price).toFixed(2).replace('.', ',')} €`
                          : game.pricing_type === 'pwyw'
                          ? 'PWYW'
                          : 'Gratis'}
                      </span>
                      <span>• {plays} Plays ({formatDuration(secs)})</span>
                      <span>• {coupons.length} Coupons</span>
                      <span>• {dlcs.length} DLCs</span>
                      {reports.length > 0 && (
                        <span className="text-red-300 font-bold">• {reports.length} Meldungen</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={async () => {
                      const nextDowntime = !game.is_downtime;
                      const { error } = await supabase
                        .from('games')
                        .update({
                          is_downtime: nextDowntime,
                          downtime_reason: nextDowntime ? 'Wartungsarbeiten aktiv' : null,
                        })
                        .eq('id', game.id);
                      if (!error) {
                        setSummaries((prev) =>
                          prev.map((item) =>
                            item.game.id === game.id
                              ? {
                                  ...item,
                                  game: {
                                    ...item.game,
                                    is_downtime: nextDowntime,
                                    downtime_reason: nextDowntime ? 'Wartungsarbeiten aktiv' : null,
                                  },
                                }
                              : item
                          )
                        );
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                      game.is_downtime
                        ? 'bg-amber-400/20 border-amber-400/40 text-amber-300'
                        : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                    }`}
                    title="Wartungsmodus umschalten"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{game.is_downtime ? 'Wartung AN' : 'Wartung'}</span>
                  </button>
                  <Link
                    href={`/dashboard/edit/${game.id}`}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-white"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Bearbeiten</span>
                  </Link>
                  <Link
                    href={`/games/${game.slug}`}
                    className="inline-flex items-center justify-center p-2 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-300"
                    title="Spieleseite öffnen"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom 2-Column Grid: Coupons + DLCs & Bug Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dev Coupons */}
        <div className="rounded-3xl bg-[#141422] border border-emerald-400/20 p-6 space-y-4">
          <h2 className="text-base font-black text-white flex items-center gap-2">
            <Tag className="w-4 h-4 text-emerald-400" />
            <span>Aktive Dev-Coupons ({allCoupons.length})</span>
          </h2>
          {allCoupons.length === 0 ? (
            <p className="text-xs text-zinc-400">
              Noch keine Dev-Coupons erstellt. Öffne ein Spiel über „Bearbeiten“, um Rabattcodes anzulegen.
            </p>
          ) : (
            <div className="space-y-2.5">
              {allCoupons.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl bg-black/35 border border-white/10 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-xs text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded">
                        {c.code}
                      </span>
                      <span className="text-xs font-bold text-white">
                        {c.discountPercent >= 100 ? '100 % GRATIS' : `-${c.discountPercent} %`}
                      </span>
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                      {c.gameTitle} · Eingelöst: {c.usedCount} / {c.maxUses > 0 ? c.maxUses : '∞'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(c.code);
                      setCopiedCode(c.id);
                      setTimeout(() => setCopiedCode(null), 1500);
                    }}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer shrink-0"
                  >
                    {copiedCode === c.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* DLCs & Bug Reports */}
        <div className="space-y-6">
          <div className="rounded-3xl bg-[#141422] border border-amber-400/20 p-6 space-y-3">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <PackagePlus className="w-4 h-4 text-amber-400" />
              <span>DLCs &amp; Season-Pässe ({allDlcs.length})</span>
            </h2>
            {allDlcs.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Noch keine DLCs angelegt.
              </p>
            ) : (
              <div className="space-y-2">
                {allDlcs.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-xl bg-black/35 border border-white/10 px-4 py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-white">
                        {d.icon} {d.title}
                      </span>
                      <span className="text-zinc-400"> · {d.gameTitle}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-black text-amber-300">{d.price_coins} 🪙</span>
                      {ownedDlcIds.includes(d.id) && (
                        <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                          Verkauft ✓
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl bg-[#141422] border border-red-400/20 p-6 space-y-3">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <Bug className="w-4 h-4 text-red-400" />
              <span>Bug-Meldungen &amp; Reports ({allReports.length})</span>
            </h2>
            {allReports.length === 0 ? (
              <p className="text-xs text-zinc-400">
                Keine offenen Meldungen für deine Spiele. Alles läuft sauber!
              </p>
            ) : (
              <div className="space-y-2.5">
                {allReports.map((r) => {
                  const reasonMeta = REPORT_REASONS.find((item) => item.id === r.reason);
                  return (
                    <div
                      key={r.id}
                      className="rounded-xl bg-black/35 border border-red-400/20 p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-black text-red-300">
                          {reasonMeta?.icon || '⚠️'} {reasonMeta?.label || r.reason}
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          {new Date(r.created_at).toLocaleDateString('de-DE')}
                        </span>
                      </div>
                      <div className="text-zinc-300">{r.details || 'Keine Details angegeben'}</div>
                      <div className="text-[11px] text-zinc-400 font-semibold">
                        Spiel: {r.game_title}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
