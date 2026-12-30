'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import AgeRatingBadge from '@/components/AgeRatingBadge';
import { AgeRatingKey, getLocalGameAgeRating } from '@/lib/ageRatingStore';
import {
  DEFAULT_GAME_CARD_STYLE,
  GameCardStyle,
  fetchGameCardStyle,
  getCardStyleCss,
  getLocalGameCardStyle,
} from '@/lib/gameCardStyleStore';
import { createClient } from '@/lib/supabase/client';
import { Game } from '@/types/database';
import { Monitor, Apple, Terminal, Globe, Tag, CheckCircle2, Wrench, Rocket, Ban, AlertTriangle, Key, Clock, Crown } from 'lucide-react';
import { isGameBoosted } from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';
import { getDevStatusConfig } from '@/lib/devStatus';
import { getGameBetaConfig } from '@/lib/betaKeysStore';
import { getGameDiscount, calculateDiscountedPrice } from '@/lib/discountStore';
import { getGameReleaseAt, getCountdownParts, getGameDemoOnlyComingSoon } from '@/lib/releaseScheduleStore';
import { isFileMarkedDemo } from '@/lib/demoUpgradeStore';
import { euroToMichCoins } from '@/lib/gamePurchasesStore';
import { getLocalFreeWeekend, isFreeWeekendActive } from '@/lib/freeWeekendStore';
import {
  formatBuildRelativeTime,
  getLocalGameBuildUpdate,
  isBuildFresh,
} from '@/lib/buildUpdateStore';
import { getLocalPatchNotes } from '@/lib/patchNotesStore';
import { getLocalGameDlcs } from '@/lib/dlcStore';
import { getLocalWorkshopItems } from '@/lib/workshopStore';
import { getLocalCurrencyPacks } from '@/lib/inGameCurrencyStore';
import { getLocalTournamentsForGame } from '@/lib/tournamentsStore';
import {
  DEFAULT_VIP_DISCOUNT,
  getLocalGameVipDiscount,
} from '@/lib/vipCardDiscountStore';
import { isOfficialMichTeam } from '@/lib/officialAccounts';

interface GameCardProps {
  game: Game;
}

export default function GameCard({ game }: GameCardProps) {
  const [boosted, setBoosted] = useState(false);
  const [devStatus, setDevStatus] = useState<string>(game.dev_status || 'released');
  const [isBetaLocked, setIsBetaLocked] = useState<boolean>(!!game.is_beta_locked);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [releaseAt, setReleaseAt] = useState<string | null>(null);
  const [demoDuringComingSoon, setDemoDuringComingSoon] = useState(false);
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [viewerIsPro, setViewerIsPro] = useState(false);
  const [isFreeWeekend, setIsFreeWeekend] = useState(false);
  const [extraUpdatedAt, setExtraUpdatedAt] = useState<string | null>(null);
  const [extraVersion, setExtraVersion] = useState<string | null>(null);
  const [customCardStyle, setCustomCardStyle] = useState<GameCardStyle>(DEFAULT_GAME_CARD_STYLE);
  const [featureFlags, setFeatureFlags] = useState({
    dlcs: 0,
    mods: 0,
    coins: 0,
    cups: 0,
    patches: 0,
    vipDiscount: DEFAULT_VIP_DISCOUNT,
    ageRating: 'none' as AgeRatingKey,
  });

  useEffect(() => {
    const checkBoost = () => {
      setBoosted(isGameBoosted(game.slug));
      setViewerIsPro(isPremiumUser());
      setIsFreeWeekend(
        game.pricing_type === 'paid' && isFreeWeekendActive(getLocalFreeWeekend(game.id))
      );
      const discCfg = getGameDiscount(game.id, (game as any).discount_percent);
      setDiscountPercent(discCfg.discountPercent);
      setReleaseAt(getGameReleaseAt(game.id, (game as any).release_at));
      setDemoDuringComingSoon(
        getGameDemoOnlyComingSoon(game.id, (game as any).demo_during_coming_soon)
      );
    };
    checkBoost();
    setCustomCardStyle(getLocalGameCardStyle(game.id));
    try {
      fetchGameCardStyle(createClient(), game.id).then((st) => setCustomCardStyle(st));
    } catch {}
    const onCardStyle = () => setCustomCardStyle(getLocalGameCardStyle(game.id));
    window.addEventListener('mich-card-style-updated', onCardStyle);

    try {
      const localStatus = localStorage.getItem(`mich_game_dev_status_${game.id}`);
      if (localStatus) setDevStatus(localStatus);
      const betaCfg = getGameBetaConfig(game.id, game.is_beta_locked, game.beta_keys);
      setIsBetaLocked(betaCfg.isBetaLocked);
      const bUp = getLocalGameBuildUpdate(game.id);
      const pNotes = getLocalPatchNotes(game.id);
      const pNote = pNotes[0];
      const cands = [bUp?.updatedAt, pNote?.published_at].filter(Boolean) as string[];
      if (cands.length > 0) {
        cands.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
        setExtraUpdatedAt(cands[0]);
      }
      if (bUp?.version && /[a-z0-9]/i.test(bUp.version)) {
        setExtraVersion(bUp.version);
      } else if (pNote?.version && /[a-z0-9]/i.test(pNote.version)) {
        setExtraVersion(pNote.version);
      }
      setFeatureFlags({
        dlcs: getLocalGameDlcs(game.id).length,
        mods: getLocalWorkshopItems().filter(
          (w) => w.gameSlug.toLowerCase() === game.slug.toLowerCase()
        ).length,
        coins: getLocalCurrencyPacks(game.id).length,
        cups: getLocalTournamentsForGame(game.slug).length,
        patches: pNotes.length,
        vipDiscount: getLocalGameVipDiscount(game.id),
        ageRating:
          getLocalGameAgeRating(game.id) !== 'none'
            ? getLocalGameAgeRating(game.id)
            : game.slug === 'michbank-tycoon'
            ? 'usk6'
            : game.slug === 'silvester-sky-show' || game.slug === 'silvester-sky-show-2027'
            ? 'usk0'
            : 'none',
      });
    } catch {}

    window.addEventListener('mich-coins-updated', checkBoost);
    window.addEventListener('mich-release-updated', checkBoost);
    window.addEventListener('mich-premium-updated', checkBoost);
    return () => {
      window.removeEventListener('mich-coins-updated', checkBoost);
      window.removeEventListener('mich-release-updated', checkBoost);
      window.removeEventListener('mich-premium-updated', checkBoost);
    window.removeEventListener('mich-card-style-updated', onCardStyle);
    };
  }, [game.slug, game.id, game.is_beta_locked, game.beta_keys]);

  const countdown = getCountdownParts(releaseAt, nowMs);

  useEffect(() => {
    if (!releaseAt || countdown.isLive) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [releaseAt, countdown.isLive]);

  const statusConfig = getDevStatusConfig(devStatus);

  const platforms = Array.from(new Set(game.files?.map((f) => f.platform) || []));
  const hasWebPlay = game.files?.some((f) => f.is_web_playable);
  const hasDemoBuild = game.files?.some((f) => isFileMarkedDemo(f, game.id));
  const latestBuildFile = [...(game.files || [])].sort(
    (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
  )[0];
  const updateCandidates = [
    game.updated_at,
    latestBuildFile?.created_at,
    extraUpdatedAt,
    game.created_at,
  ].filter(Boolean) as string[];
  updateCandidates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  const lastUpdatedIso = updateCandidates[0] || game.created_at;
  const recentlyUpdated = isBuildFresh(lastUpdatedIso, 72);
  const updatedLabel = formatBuildRelativeTime(lastUpdatedIso);
  const rawVer = (extraVersion || latestBuildFile?.version || '').trim().replace(/^v/i, '');
  const cleanVersion = /[a-z0-9]/i.test(rawVer) ? rawVer : '';

  const basePrice = Number(game.min_price) || 0;
  const hasDiscount = game.pricing_type === 'paid' && discountPercent > 0;
  const discountedBase = hasDiscount
    ? calculateDiscountedPrice(basePrice, discountPercent)
    : basePrice;
  const finalPrice =
    game.pricing_type === 'paid' && viewerIsPro
      ? Math.max(0.5, Number((discountedBase * 0.9).toFixed(2)))
      : discountedBase;

  const priceLabel =
    game.pricing_type === 'free'
      ? 'Free'
      : game.pricing_type === 'pwyw'
      ? 'Pay what you want'
      : isFreeWeekend
      ? '🎉 FREE WEEKEND'
      : `${finalPrice.toFixed(2).replace('.', ',')} € · ${euroToMichCoins(finalPrice).toLocaleString('de-DE')} 🪙`;

  const isMichBankExclusive = game.slug === 'michbank-tycoon';
  const isSilvesterExclusive =
    game.slug === 'silvester-sky-show' || game.slug === 'silvester-sky-show-2027';
  const hasCustomStyle = !isMichBankExclusive && !isSilvesterExclusive && customCardStyle.enabled;
  const customCss = hasCustomStyle ? getCardStyleCss(customCardStyle) : null;

  return (
    <Link
      href={`/games/${game.slug}`}
      style={customCss?.inlineStyle}
      className={`group flex flex-col overflow-hidden transition-all duration-300 ${
        isMichBankExclusive
          ? 'hover:-translate-y-1 bg-gradient-to-b from-[#0f2438] via-[#101c28] to-[#1a1506] border border-amber-300/85 hover:border-[#66c0f4] rounded-md shadow-[0_0_32px_rgba(251,191,36,0.28),0_0_16px_rgba(102,192,244,0.22)]'
          : isSilvesterExclusive
          ? 'hover:-translate-y-1 bg-gradient-to-b from-[#1e0a3c] via-[#0e1028] to-[#261605] border border-fuchsia-400/85 hover:border-amber-300 rounded-md shadow-[0_0_34px_rgba(232,121,249,0.28),0_0_18px_rgba(251,191,36,0.22)]'
          : customCss
          ? customCss.className
          : 'hover:-translate-y-1 xmas-snow-cap bg-[#12121e]/95 backdrop-blur-sm border border-white/10 hover:border-[#fa5c5c]/55 rounded-3xl hover:shadow-[0_14px_40px_rgba(250,92,92,0.14)]'
      }`}
    >
      {/* Cover Image */}
      <div className="relative aspect-[16/10] bg-[#0e0e16] overflow-hidden">
        {isMichBankExclusive ? (
          <div className="relative w-full h-full flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_38%,#2b4a68_0%,#102030_52%,#090e14_100%)] overflow-hidden">
            <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-amber-400/25 blur-2xl animate-pulse" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-[#66c0f4]/20 blur-2xl animate-pulse" />
            <div className="relative z-10 w-16 h-16 rounded-full border-[3px] border-amber-300 bg-gradient-to-br from-amber-300/95 via-amber-500 to-amber-900 flex items-center justify-center text-3xl shadow-[0_0_30px_rgba(251,191,36,0.7)] group-hover:scale-110 transition-transform duration-300">
              🏦
            </div>
            <div className="relative z-10 mt-2.5 text-center px-3">
              <div className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-cyan-300">
                MichBank Tycoon
              </div>
              <div className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-200/85">
                OFFICIAL ZENTRALBANK EDITION
              </div>
            </div>
          </div>
        ) : isSilvesterExclusive ? (
          <div className="relative w-full h-full flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_35%,#4a126e_0%,#130a2b_55%,#070512_100%)] overflow-hidden">
            <div className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full bg-amber-300/25 blur-2xl animate-pulse" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-fuchsia-400/25 blur-2xl animate-pulse" />
            <div className="relative z-10 w-16 h-16 rounded-full border-[3px] border-amber-300 bg-gradient-to-br from-amber-300 via-fuchsia-500 to-cyan-400 flex items-center justify-center text-3xl shadow-[0_0_32px_rgba(232,121,249,0.75)] group-hover:scale-110 transition-transform duration-300">
              🎆
            </div>
            <div className="relative z-10 mt-2.5 text-center px-3">
              <div className="text-lg font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-fuchsia-300 to-cyan-300">
                Silvester Sky-Show 2027
              </div>
              <div className="text-[9px] font-black uppercase tracking-[0.2em] text-amber-200/90">
                OFFICIAL 2027 EVENT EDITION
              </div>
            </div>
          </div>
        ) : game.cover_url ? (
          <img
            src={game.cover_url}
            alt={game.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#232338] to-[#12121b] text-zinc-500">
            <span className="font-bold text-lg text-zinc-300">{game.title}</span>
            <span className="text-xs text-zinc-500 mt-1">Kein Cover hochgeladen</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#141420] via-transparent to-black/20 opacity-80 pointer-events-none" />

        {/* Badges Overlay */}
        <div className="absolute top-2 left-2 flex flex-wrap items-center gap-1.5">
          {hasCustomStyle && customCardStyle.badgeText.trim() && (
            <span
              className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow"
              style={{
                backgroundColor: customCardStyle.badgeBg,
                color: customCardStyle.badgeTextColor,
              }}
            >
              {customCardStyle.badgeText}
            </span>
          )}
          {game.is_banned ? (
            <span className="bg-red-600 text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow flex items-center gap-1 backdrop-blur-sm">
              <Ban className="w-3 h-3" />
              Gebannt
            </span>
          ) : game.is_downtime ? (
            <span className="bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow flex items-center gap-1 backdrop-blur-sm">
              <Wrench className="w-3 h-3" />
              Wartung
            </span>
          ) : hasWebPlay ? (
            <span className="bg-[#fa5c5c] text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow">
              Browser
            </span>
          ) : null}
          {isOfficialMichTeam(game.creator?.username) && (
            <span className="bg-gradient-to-r from-[#66c0f4] to-amber-300 text-[#0e141b] text-[10px] font-black uppercase tracking-wider px-2 py-0.5 shadow">
              ★ Original
            </span>
          )}
          {hasDemoBuild && (
            <span className="bg-emerald-500/90 text-black text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow">
              🎮 Demo
            </span>
          )}
          {recentlyUpdated && (
            <span className="bg-[#5c7e10] text-[#beee11] border border-[#a4d007]/80 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 shadow">
              ↻ Aktualisiert
            </span>
          )}
          {game.is_verified && (
            <span className="bg-sky-500/90 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow flex items-center gap-1 backdrop-blur-sm">
              <CheckCircle2 className="w-3 h-3" />
              Verified
            </span>
          )}
          {!game.is_banned && game.warning_message && (
            <span className="bg-yellow-400 text-black text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" />
              Verwarnung
            </span>
          )}
          {boosted && (
            <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-black text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-lg flex items-center gap-1 animate-pulse">
              <Rocket className="w-3 h-3" />
              BOOSTED
            </span>
          )}
          {devStatus !== 'released' && (
            <span
              className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border backdrop-blur-sm shadow flex items-center gap-1 ${statusConfig.badgeClass}`}
            >
              <span>{statusConfig.icon}</span>
              <span>{statusConfig.shortLabel}</span>
            </span>
          )}
          {isBetaLocked && (
            <span className="bg-amber-400/90 text-black text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow flex items-center gap-1">
              <Key className="w-3 h-3" />
              Beta-Key
            </span>
          )}
          {!countdown.isLive && (
            <span className="bg-indigo-600/95 text-white text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow flex items-center gap-1 backdrop-blur-sm">
              <Clock className="w-3 h-3" />
              <span>
                {demoDuringComingSoon
                  ? `Demo · Vollversion in ${countdown.shortLabel}`
                  : `Coming Soon · ${countdown.shortLabel}`}
              </span>
            </span>
          )}
        </div>

        {/* Genre Pill Bottom Left */}
        <span className="absolute bottom-2.5 left-2.5 bg-black/70 backdrop-blur-md text-zinc-200 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg border border-white/10">
          {game.genre}
        </span>

        {/* Price Tag */}
        <div
          className={`absolute bottom-2.5 right-2.5 backdrop-blur-md text-xs font-extrabold px-2.5 py-1 rounded-lg border shadow-md flex items-center gap-1.5 ${
            game.pricing_type === 'free'
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
              : hasDiscount
              ? 'bg-rose-600/90 text-white border-rose-400/50'
              : 'bg-black/80 text-white border-white/15'
          }`}
        >
          {hasDiscount && (
            <>
              <span className="bg-black/40 text-amber-300 text-[10px] font-black px-1.5 py-0.5 rounded">
                -{discountPercent}%
              </span>
              <span className="line-through text-white/65 text-[10px] font-semibold">
                {basePrice.toFixed(2).replace('.', ',')} €
              </span>
            </>
          )}
          <span>{priceLabel}</span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <h3
              style={hasCustomStyle ? { color: customCardStyle.titleColor } : undefined}
              className={`font-extrabold text-base transition-colors line-clamp-1 ${
                isMichBankExclusive
                  ? 'text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-yellow-300 to-cyan-300'
                  : 'text-white group-hover:text-[#fa5c5c]'
              }`}
            >
              {game.title}
            </h3>
            {isMichBankExclusive && (
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-amber-300 text-black shrink-0">
                VIP
              </span>
            )}
            {game.is_verified && (
              <span title="mich.io Verified Game">
                <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-1.5 line-clamp-2 leading-relaxed">
            {game.tagline || game.description || 'Keine Beschreibung vorhanden.'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
            <span
              className={
                recentlyUpdated ? 'text-[#beee11]' : 'text-[#8f98a0]'
              }
            >
              ↻ Aktualisiert: {updatedLabel}
            </span>
            {cleanVersion && (
              <span className="text-[#66c0f4] font-mono">
                · v{cleanVersion}
              </span>
            )}
          </div>

          {isMichBankExclusive && (
            <div className="mt-2 flex flex-wrap gap-1">
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-[#5c7e10]/40 border border-[#a4d007]/70 text-[#beee11]">
                🎁 +250 / +500 🪙 Bonus
              </span>
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-rose-500/25 border border-rose-400/60 text-rose-200">
                🚨 Räuber-Alarm
              </span>
            </div>
          )}

          {/* Real Feature Mini-Icons */}
          {(featureFlags.dlcs > 0 ||
            featureFlags.mods > 0 ||
            featureFlags.coins > 0 ||
            featureFlags.cups > 0 ||
            featureFlags.patches > 0 ||
            hasDemoBuild ||
            featureFlags.ageRating !== 'none' ||
            (game.pricing_type === 'paid' && featureFlags.vipDiscount.enabled)) && (
            <div className="mt-2 flex flex-wrap items-center gap-1">
              <AgeRatingBadge rating={featureFlags.ageRating} size="sm" />
              {featureFlags.dlcs > 0 && (
                <span
                  title={`${featureFlags.dlcs} DLC(s)`}
                  className="text-[9px] font-bold px-1.5 py-0.5 bg-[#0f1722] border border-[#a4d007]/50 text-[#beee11]"
                >
                  🧩 DLC {featureFlags.dlcs}
                </span>
              )}
              {featureFlags.mods > 0 && (
                <span
                  title={`${featureFlags.mods} Workshop-Objekt(e)`}
                  className="text-[9px] font-bold px-1.5 py-0.5 bg-[#0f1722] border border-[#66c0f4]/50 text-[#66c0f4]"
                >
                  🔧 Mods {featureFlags.mods}
                </span>
              )}
              {featureFlags.coins > 0 && (
                <span
                  title={`${featureFlags.coins} In-Game-Währungspaket(e)`}
                  className="text-[9px] font-bold px-1.5 py-0.5 bg-[#0f1722] border border-amber-400/50 text-amber-300"
                >
                  🪙 Coins
                </span>
              )}
              {featureFlags.cups > 0 && (
                <span
                  title={`${featureFlags.cups} Turnier(e) / Cup(s)`}
                  className="text-[9px] font-bold px-1.5 py-0.5 bg-[#0f1722] border border-purple-400/50 text-purple-300"
                >
                  🏆 Cup
                </span>
              )}
              {featureFlags.patches > 0 && (
                <span
                  title={`${featureFlags.patches} Patch-Note(s)`}
                  className="text-[9px] font-bold px-1.5 py-0.5 bg-[#0f1722] border border-[#2a475e] text-[#c7d5e0]"
                >
                  ⚡ Patch
                </span>
              )}
              {hasDemoBuild && (
                <span
                  title="Kostenlose Demo verfügbar"
                  className="text-[9px] font-bold px-1.5 py-0.5 bg-[#0f1722] border border-emerald-400/50 text-emerald-300"
                >
                  🎮 Demo
                </span>
              )}
              {game.pricing_type === 'paid' && featureFlags.vipDiscount.enabled && (
                <span
                  title={`Extra -${featureFlags.vipDiscount.discountPercent}% mit ${featureFlags.vipDiscount.minTier} Card`}
                  className="text-[9px] font-bold px-1.5 py-0.5 bg-[#0f1722] border border-amber-400/60 text-amber-300"
                >
                  💳 -{featureFlags.vipDiscount.discountPercent}% {featureFlags.vipDiscount.minTier}+
                </span>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full bg-white/10 overflow-hidden text-[10px] font-black text-zinc-200 flex items-center justify-center shrink-0 border border-white/10">
              {game.creator?.avatar_url ? (
                <img
                  src={game.creator.avatar_url}
                  alt={game.creator.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                (game.creator?.display_name || game.creator?.username || 'D').charAt(0).toUpperCase()
              )}
            </span>
            <span className="font-semibold truncate max-w-[100px] text-zinc-300">
              {game.creator?.display_name || game.creator?.username || 'Unknown Developer'}
            </span>
            {isOfficialMichTeam(game.creator?.username) && (
              <span
                title="Offizieller mich.io Team Account"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[9px] font-black uppercase shrink-0"
              >
                ✓ mich.io Team
              </span>
            )}
            {game.creator?.is_pro && (
              <span
                title="mich.io PRO Creator"
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[9px] font-black shrink-0"
              >
                <Crown className="w-2.5 h-2.5" />
                PRO
              </span>
            )}
          </div>

          {/* Platforms Icons */}
          <div className="flex items-center gap-1.5 text-zinc-400">
            {platforms.includes('windows') && (
              <span title="Windows">
                <Monitor className="w-3.5 h-3.5" />
              </span>
            )}
            {platforms.includes('mac') && (
              <span title="macOS">
                <Apple className="w-3.5 h-3.5" />
              </span>
            )}
            {platforms.includes('linux') && (
              <span title="Linux">
                <Terminal className="w-3.5 h-3.5" />
              </span>
            )}
            {hasWebPlay && (
              <span title="HTML5 Web">
                <Globe className="w-3.5 h-3.5 text-[#fa5c5c]" />
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
