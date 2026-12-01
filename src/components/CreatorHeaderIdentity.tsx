'use client';

import { useState, useEffect } from 'react';
import { Profile } from '@/types/database';
import {
  getEquippedCosmetics,
  getEquippedNameGlowItem,
  getShopItemById,
  ShopItem,
  syncCosmeticsToProfile,
} from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';
import { Calendar, Gamepad2, Sparkles, Crown } from 'lucide-react';

interface CreatorHeaderIdentityProps {
  profile: Profile;
  isOwner: boolean;
  accentColor: string;
  gamesCount: number;
}

export default function CreatorHeaderIdentity({
  profile,
  isOwner,
  accentColor,
  gamesCount,
}: CreatorHeaderIdentityProps) {
  const [frameItem, setFrameItem] = useState<ShopItem | null>(
    getShopItemById(profile.equipped_frame)
  );
  const [titleItem, setTitleItem] = useState<ShopItem | null>(
    getShopItemById(profile.equipped_title)
  );
  const [glowItem, setGlowItem] = useState<ShopItem | null>(null);
  const [isPro, setIsPro] = useState<boolean>(!!profile.is_pro);

  useEffect(() => {
    const refresh = () => {
      let fId = profile.equipped_frame || null;
      let tId = profile.equipped_title || null;
      let pro = !!profile.is_pro;

      // Check per-profile local cache
      try {
        const cached = localStorage.getItem(`mich_profile_cosmetics_${profile.id}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.frameId !== undefined) fId = parsed.frameId;
          if (parsed.titleId !== undefined) tId = parsed.titleId;
        }
      } catch {}

      // If viewing own profile, always reflect live equipped cosmetics & PRO status
      if (isOwner) {
        const liveEq = getEquippedCosmetics();
        if (liveEq.frameId) fId = liveEq.frameId;
        if (liveEq.titleId) tId = liveEq.titleId;
        if (isPremiumUser()) pro = true;

        // Ensure synced to profile cache/Supabase
        if (liveEq.frameId || liveEq.titleId) {
          syncCosmeticsToProfile(liveEq.frameId, liveEq.titleId);
        }
      }

      setFrameItem(getShopItemById(fId));
      setTitleItem(getShopItemById(tId));
      setGlowItem(isOwner ? getEquippedNameGlowItem() : null);
      setIsPro(pro);
    };

    refresh();
    window.addEventListener('mich-coins-updated', refresh);
    window.addEventListener('mich-premium-updated', refresh);
    return () => {
      window.removeEventListener('mich-coins-updated', refresh);
      window.removeEventListener('mich-premium-updated', refresh);
    };
  }, [profile, isOwner]);

  return (
    <div className="flex items-center gap-5">
      {/* Avatar with Equipped Shop Frame */}
      <div className="relative shrink-0">
        <div
          className={`w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-[#12121b] overflow-hidden shadow-xl flex items-center justify-center transition-all ${
            frameItem?.frameClass || 'border-2 border-white/20'
          }`}
        >
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.username}
              className="w-full h-full object-cover"
            />
          ) : (
            <span
              style={{ color: accentColor }}
              className="font-black text-3xl uppercase"
            >
              {profile.username.charAt(0)}
            </span>
          )}
        </div>

        {/* Corner Frame Badge */}
        {frameItem && (
          <span
            title={`Rahmen: ${frameItem.name}`}
            className="absolute -bottom-2 -right-2 w-8 h-8 rounded-xl bg-[#141422] border border-white/20 shadow-lg flex items-center justify-center text-base select-none"
          >
            {frameItem.icon}
          </span>
        )}
      </div>

      {/* Names, Badges & Title */}
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className={`text-2xl sm:text-3xl font-extrabold ${glowItem?.glowClass || 'text-white'}`}>
            {profile.display_name || profile.username}
          </h1>

          <span
            style={{ backgroundColor: `${accentColor}25`, color: accentColor }}
            className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-white/10 flex items-center gap-1"
          >
            <Sparkles className="w-3 h-3" /> Creator
          </span>

          {isPro && (
            <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-orange-500 text-black shadow-md flex items-center gap-1">
              <Crown className="w-3 h-3 fill-black" />
              PRO
            </span>
          )}

          {titleItem && (
            <span
              style={{
                color: titleItem.badgeColor || '#fbbf24',
                borderColor: `${titleItem.badgeColor || '#fbbf24'}50`,
                backgroundColor: `${titleItem.badgeColor || '#fbbf24'}15`,
              }}
              className="text-xs font-extrabold px-2.5 py-0.5 rounded-full border flex items-center gap-1 shadow-sm"
            >
              <span>{titleItem.icon}</span>
              <span>{titleItem.name}</span>
            </span>
          )}
        </div>

        <p className="text-xs text-zinc-400 mt-1">@{profile.username}</p>

        <div className="flex items-center gap-4 text-xs text-zinc-400 mt-2">
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            <span>Member since {new Date(profile.created_at).toLocaleDateString()}</span>
          </div>
          <div className="flex items-center gap-1 font-semibold text-white">
            <Gamepad2 className="w-3.5 h-3.5 text-[#fa5c5c]" />
            <span>
              {gamesCount} {gamesCount === 1 ? 'Game' : 'Games'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
