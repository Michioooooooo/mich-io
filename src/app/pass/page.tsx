'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ScrambleText from '@/components/ScrambleText';
import {
  DAILY_SEASON_QUESTS,
  MAX_TIER,
  SEASON_1_TIERS,
  SEASON_END_ISO,
  SEASON_NAME,
  SEASON_PASS_PRICE_COINS,
  SEASON_PRICE_LABEL,
  SeasonPassState,
  SeasonReward,
  XP_PER_TIER,
  addSeasonXp,
  claimAllAvailableRewards,
  claimTierReward,
  completeDailyQuest,
  getCurrentTier,
  getSeasonPassState,
  unlockSeasonPass,
} from '@/lib/seasonPassStore';
import { getCoinsBalance } from '@/lib/coinsStore';
import { isDoomsdayEventExpired } from '@/lib/creatorCodeStore';
import {
  Crown,
  Lock,
  Check,
  Sparkles,
  ArrowLeft,
  Zap,
  Gift,
  LayoutGrid,
  SlidersHorizontal,
} from 'lucide-react';

function getRarityClasses(rarity: SeasonReward['rarity'], isPremiumTrack: boolean) {
  if (rarity === 'legendary') {
    return isPremiumTrack
      ? 'border-[#facc15] bg-gradient-to-b from-amber-500/25 via-[#1c1506] to-[#0d0a04]'
      : 'border-amber-300/70 bg-amber-500/15';
  }
  if (rarity === 'epic') {
    return 'border-purple-400/70 bg-purple-500/15';
  }
  if (rarity === 'rare') {
    return 'border-sky-400/60 bg-sky-500/15';
  }
  return isPremiumTrack
    ? 'border-amber-400/40 bg-[#1a160c]'
    : 'border-white/20 bg-[#12121d]';
}

export default function SeasonPassPage() {
  const [state, setState] = useState<SeasonPassState>(() => getSeasonPassState());
  const [coins, setCoins] = useState(0);
  const [viewMode, setViewMode] = useState<'track' | 'grid'>('track');
  const [countdown, setCountdown] = useState('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const sync = () => {
      setState(getSeasonPassState());
      setCoins(getCoinsBalance());
    };
    sync();
    window.addEventListener('mich-season-pass-updated', sync);
    window.addEventListener('mich-coins-updated', sync);
    window.addEventListener('mich-premium-updated', sync);

    const endMs = new Date(SEASON_END_ISO).getTime();
    const tick = () => {
      const diff = Math.max(0, endMs - Date.now());
      const days = Math.floor(diff / 86_400_000);
      const hrs = Math.floor((diff % 86_400_000) / 3_600_000);
      const mins = Math.floor((diff % 3_600_000) / 60_000);
      setCountdown(`${days}T ${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`);
    };
    tick();
    const timer = window.setInterval(tick, 30_000);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('mich-season-pass-updated', sync);
      window.removeEventListener('mich-coins-updated', sync);
      window.removeEventListener('mich-premium-updated', sync);
    };
  }, []);

  const currentTier = getCurrentTier(state.xp);
  const maxXp = MAX_TIER * XP_PER_TIER;
  const xpIntoTier = state.xp % XP_PER_TIER;
  const overallPercent = Math.min(100, Math.round((state.xp / maxXp) * 100));

  const unclaimedCount = SEASON_1_TIERS.reduce((sum, t) => {
    if (state.xp < t.xpRequired) return sum;
    let c = 0;
    if (!state.claimedFree.includes(t.tier)) c++;
    if (state.hasPass && !state.claimedPremium.includes(t.tier)) c++;
    return sum + c;
  }, 0);

  const handleClaim = (tier: number, track: 'free' | 'premium') => {
    const res = claimTierReward(tier, track);
    setState(res.state);
    if (res.success && res.reward) {
      showToast('success', `${res.reward.icon} Stufe ${tier} abgeholt: ${res.reward.label}!`);
    } else {
      showToast('error', res.error || 'Belohnung noch nicht verfügbar.');
    }
  };

  const handleClaimAll = () => {
    const res = claimAllAvailableRewards();
    setState(res.state);
    if (res.claimedCount > 0) {
      showToast(
        'success',
        `🎉 ${res.claimedCount} Belohnung(en) abgeholt! (+${res.coinsGained} 🪙 MichCoins)`
      );
    } else {
      showToast('error', 'Aktuell keine neuen Belohnungen zum Abholen verfügbar.');
    }
  };

  const handleQuest = (questId: string) => {
    const res = completeDailyQuest(questId);
    setState(res.state);
    if (res.success) {
      showToast('success', `⚡ +${res.xpAdded} Season-XP erhalten!`);
    } else {
      showToast('error', 'Quest heute schon erledigt!');
    }
  };

  const handleUnlockPass = () => {
    const res = unlockSeasonPass();
    setState(res.state);
    setCoins(getCoinsBalance());
    if (res.success) {
      showToast(
        'success',
        `👑 mich.io PASS (Season 1) für ${SEASON_PRICE_LABEL} freigeschaltet! Alle Gold-Belohnungen sind jetzt abholbar!`
      );
    } else {
      showToast('error', res.error || `Du brauchst ${SEASON_PRICE_LABEL} MichCoins!`);
    }
  };

  const handleTestXp = () => {
    const next = addSeasonXp(400);
    setState(next);
    showToast('success', '⚡ +400 Test-XP hinzugefügt (+2 Stufen)!');
  };

  return (
    <div className="min-h-screen bg-[#07070c] bg-[radial-gradient(rgba(250,204,21,0.08)_1px,transparent_1px)] [background-size:24px_24px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-7">
        {/* Toast */}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-5 py-3 border-2 font-black text-xs sm:text-sm shadow-[5px_5px_0_0_#000] ${
              toast.type === 'success'
                ? 'bg-[#facc15] text-black border-black'
                : 'bg-red-600 text-white border-white'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* HERO BANNER */}
        <header className="relative overflow-hidden bg-gradient-to-br from-[#1d1606] via-[#0f0f19] to-[#1a1026] border-[3px] border-[#facc15] shadow-[10px_10px_0_0_#facc15]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 bg-[#facc15] text-black border-b-[3px] border-black font-mono text-[11px] font-black uppercase tracking-widest">
            <span className="inline-flex items-center gap-2">
              <Crown className="w-3.5 h-3.5" />
              <span>MICH.IO PASS · {SEASON_NAME}</span>
            </span>
            <span>⏰ ENDET IN {countdown || '...'}</span>
          </div>

          <div className="p-6 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 hover:bg-white/20 border-2 border-white/20 text-[11px] font-black uppercase text-white"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Start</span>
                </Link>
                <span
                  className={`px-3 py-1 text-[11px] font-black uppercase border-2 ${
                    state.hasPass
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400'
                      : 'bg-black text-[#facc15] border-[#facc15]'
                  }`}
                >
                  {state.hasPass ? '★ GOLD PASS AKTIV' : `FREE TRACK · UPGRADE ${SEASON_PRICE_LABEL}`}
                </span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter text-white leading-[0.95]">
                <ScrambleText text="SEASON 1" />{' '}
                <span className="text-[#facc15]">
                  <ScrambleText text="PASS" speedMs={36} />
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-zinc-200 max-w-2xl leading-relaxed">
                <strong>30 Stufen</strong> voller MichCoins, exklusiver Rahmen, Partikel-Effekte, Sound-Packs, Game-Boosts &amp; dem legendären{' '}
                <strong className="text-[#facc15]">★ PASS S1</strong> Titel!
              </p>

              {/* Progress Bar */}
              <div className="space-y-2 pt-2 max-w-xl">
                <div className="flex items-baseline justify-between font-mono text-xs font-black">
                  <span className="text-white">
                    STUFE <span className="text-xl text-[#facc15]">{currentTier}</span> / {MAX_TIER}
                  </span>
                  <span className="text-zinc-300">
                    {state.xp.toLocaleString('de-DE')} / {maxXp.toLocaleString('de-DE')} XP ({overallPercent}%)
                  </span>
                </div>
                <div className="w-full h-5 bg-black border-2 border-white overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#fa5c5c] via-[#facc15] to-emerald-400 transition-all duration-300"
                    style={{ width: `${overallPercent}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono text-zinc-400">
                  {currentTier >= MAX_TIER
                    ? '🏆 MAX-LEVEL ERREICHT!'
                    : `Noch ${XP_PER_TIER - xpIntoTier} XP bis Stufe ${currentTier + 1}`}
                </div>
              </div>
            </div>

            {/* Right CTA Box */}
            <div className="lg:col-span-4 bg-black/60 border-2 border-[#facc15] p-5 space-y-3 shadow-[5px_5px_0_0_#fa5c5c]">
              <div className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                {state.hasPass ? 'Dein Pass-Status' : 'Exklusiver Gold-Track'}
              </div>
              <div className="text-3xl font-black text-white">
                {state.hasPass ? '✓ FREIGESCHALTET' : SEASON_PRICE_LABEL}
                {!state.hasPass && (
                  <span className="text-xs font-bold text-zinc-400 ml-1.5">MichCoins</span>
                )}
              </div>
              {!state.hasPass && (
                <div className="text-[11px] font-mono text-zinc-300">
                  Dein Guthaben: <strong className={coins >= SEASON_PASS_PRICE_COINS ? 'text-emerald-300' : 'text-red-300'}>{coins.toLocaleString('de-DE')} 🪙</strong>
                </div>
              )}
              <ul className="space-y-1 text-xs text-zinc-200">
                <li>✓ Alle <strong>30 Gold-Belohnungen</strong></li>
                <li>✓ Über <strong>2.500 🪙 MichCoins</strong> zurück</li>
                <li>✓ Exklusive Rahmen, Effekte &amp; Sounds</li>
              </ul>

              {!state.hasPass && (
                <button
                  type="button"
                  onClick={handleUnlockPass}
                  className="w-full py-3 bg-[#facc15] hover:bg-amber-300 text-black font-black uppercase tracking-wider text-xs border-2 border-black shadow-[4px_4px_0_0_#fff] cursor-pointer"
                >
                  ★ Pass kaufen ({SEASON_PRICE_LABEL})
                </button>
              )}

              <button
                type="button"
                onClick={handleClaimAll}
                disabled={unclaimedCount === 0}
                className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-white/10 disabled:text-zinc-500 text-black font-black uppercase tracking-wider text-xs border-2 border-black cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
              >
                <Gift className="w-4 h-4" />
                <span>
                  {unclaimedCount > 0
                    ? `Alle abholen (${unclaimedCount})`
                    : 'Nichts offen'}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* DAILY SEASON QUESTS */}
        <section className="bg-[#0f0f19] border-[3px] border-white shadow-[7px_7px_0_0_#22d3ee] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-black uppercase text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#22d3ee]" />
              <span>Tägliche Season-Quests (XP sammeln)</span>
            </h2>
            <button
              type="button"
              onClick={handleTestXp}
              className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-black text-amber-300 cursor-pointer"
            >
              +400 XP testen
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DAILY_SEASON_QUESTS.filter(
              (q) =>
                !q.id.includes('doomsday') ||
                !isDoomsdayEventExpired() ||
                state.completedQuests.includes(q.id)
            ).map((q) => {
              const done = state.completedQuests.includes(q.id);
              const isDoomQuest = q.id.includes('doomsday');
              return (
                <div
                  key={q.id}
                  className={`border-2 p-4 flex flex-col justify-between gap-3 ${
                    done
                      ? 'bg-emerald-500/10 border-emerald-400/50'
                      : isDoomQuest
                      ? 'bg-emerald-950/35 border-emerald-400/80 shadow-[0_0_18px_rgba(16,185,129,0.28)]'
                      : 'bg-black/45 border-white/20'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{q.icon}</span>
                        {isDoomQuest && (
                          <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-emerald-500 text-black border border-emerald-200">
                            DOOM
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-xs font-black px-2 py-0.5 bg-[#facc15] text-black border border-black">
                        +{q.xp} XP
                      </span>
                    </div>
                    <div className="font-black text-white text-sm">{q.label}</div>
                    <div className="text-xs text-zinc-400">{q.desc}</div>
                  </div>
                  <button
                    type="button"
                    disabled={done}
                    onClick={() => handleQuest(q.id)}
                    className={`w-full py-2 font-black uppercase tracking-wider text-[11px] border-2 cursor-pointer ${
                      done
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50 cursor-default'
                        : 'bg-[#22d3ee] hover:bg-sky-300 text-black border-black'
                    }`}
                  >
                    {done ? '✓ Erledigt' : 'Abschließen & XP holen'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* TRACK CONTROLS */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#facc15]" />
            <h2 className="text-xl font-black uppercase text-white tracking-tight">
              Stufen 1 – {MAX_TIER} Belohnungen
            </h2>
          </div>

          <div className="flex items-center gap-2 font-mono">
            <button
              type="button"
              onClick={() => setViewMode('track')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black uppercase border-2 cursor-pointer ${
                viewMode === 'track'
                  ? 'bg-[#facc15] text-black border-black'
                  : 'bg-black text-zinc-300 border-white/25 hover:border-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Track-Ansicht</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-black uppercase border-2 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#facc15] text-black border-black'
                  : 'bg-black text-zinc-300 border-white/25 hover:border-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Alle 30</span>
            </button>
          </div>
        </div>

        {/* 30-TIER BATTLEPASS */}
        <div
          className={
            viewMode === 'track'
              ? 'overflow-x-auto pb-4'
              : ''
          }
        >
          <div
            className={
              viewMode === 'track'
                ? 'flex gap-3 min-w-max'
                : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4'
            }
          >
            {SEASON_1_TIERS.map((t) => {
              const unlocked = state.xp >= t.xpRequired;
              const freeClaimed = state.claimedFree.includes(t.tier);
              const premClaimed = state.claimedPremium.includes(t.tier);

              return (
                <div
                  key={t.tier}
                  className={`${
                    viewMode === 'track' ? 'w-44 shrink-0' : 'w-full'
                  } flex flex-col gap-2`}
                >
                  {/* FREE REWARD */}
                  <div
                    className={`border-2 p-3 flex flex-col justify-between gap-2 min-h-[124px] ${getRarityClasses(
                      t.free.rarity,
                      false
                    )} ${unlocked ? '' : 'opacity-65'}`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-black uppercase">
                      <span className="text-zinc-400">FREE</span>
                      {!unlocked && <Lock className="w-3 h-3 text-zinc-500" />}
                    </div>
                    <div className="text-center space-y-1">
                      <div className="text-2xl">{t.free.icon}</div>
                      <div className="text-[11px] font-black text-white leading-tight">
                        {t.free.label}
                      </div>
                    </div>
                    {freeClaimed ? (
                      <div className="py-1 text-center text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/50">
                        ✓ ABGEHOLT
                      </div>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(t.tier, 'free')}
                        className="py-1 text-[10px] font-black uppercase bg-white hover:bg-zinc-200 text-black border border-black cursor-pointer"
                      >
                        Abholen
                      </button>
                    ) : (
                      <div className="py-1 text-center text-[10px] font-mono text-zinc-500">
                        {t.xpRequired} XP
                      </div>
                    )}
                  </div>

                  {/* TIER NUMBER RAIL */}
                  <div
                    className={`py-1.5 text-center font-mono text-xs font-black border-2 ${
                      unlocked
                        ? 'bg-[#facc15] text-black border-black'
                        : 'bg-black text-zinc-500 border-white/20'
                    }`}
                  >
                    LV.{t.tier}
                  </div>

                  {/* GOLD PASS 9,99 € REWARD */}
                  <div
                    className={`relative border-2 p-3 flex flex-col justify-between gap-2 min-h-[136px] ${getRarityClasses(
                      t.premium.rarity,
                      true
                    )} ${unlocked && state.hasPass ? 'shadow-[3px_3px_0_0_#facc15]' : 'opacity-75'}`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-black uppercase">
                      <span className="text-[#facc15] inline-flex items-center gap-1">
                        <Crown className="w-3 h-3" />
                        PASS
                      </span>
                      {(!state.hasPass || !unlocked) && (
                        <Lock className="w-3 h-3 text-amber-400/70" />
                      )}
                    </div>
                    <div className="text-center space-y-1">
                      <div className="text-2xl">{t.premium.icon}</div>
                      <div className="text-[11px] font-black text-amber-100 leading-tight">
                        {t.premium.label}
                      </div>
                    </div>
                    {premClaimed ? (
                      <div className="py-1 text-center text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 inline-flex items-center justify-center gap-1">
                        <Check className="w-3 h-3" />
                        <span>ABGEHOLT</span>
                      </div>
                    ) : unlocked && state.hasPass ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(t.tier, 'premium')}
                        className="py-1 text-[10px] font-black uppercase bg-[#facc15] hover:bg-amber-300 text-black border border-black cursor-pointer"
                      >
                        Abholen
                      </button>
                    ) : !state.hasPass ? (
                      <button
                        type="button"
                        onClick={handleUnlockPass}
                        className="py-1 text-[10px] font-black uppercase bg-black/70 hover:bg-[#facc15] hover:text-black text-[#facc15] border border-[#facc15]/60 cursor-pointer"
                      >
                        {SEASON_PRICE_LABEL} Pass
                      </button>
                    ) : (
                      <div className="py-1 text-center text-[10px] font-mono text-amber-300/60">
                        {t.xpRequired} XP
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
