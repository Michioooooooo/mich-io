'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import {
  SHOP_ITEMS,
  ShopItem,
  equipShopItem,
  getEquippedCosmetics,
  getOwnedItemIds,
  playCoinSound,
} from '@/lib/coinsStore';
import { RARITY_CONFIG } from '@/lib/achievements';
import ProfileParticlesOverlay from '@/components/ProfileParticlesOverlay';
import { Check, ShoppingBag, Sparkles, Volume2, ArrowRight } from 'lucide-react';

type LockerTab = 'all' | 'frame' | 'name_glow' | 'title' | 'profile_effect' | 'game_theme' | 'sound_pack';

const LOCKER_TABS: { id: LockerTab; label: string; icon: string }[] = [
  { id: 'all', label: 'Alle', icon: '🎒' },
  { id: 'frame', label: 'Avatar-Rahmen', icon: '⭕' },
  { id: 'name_glow', label: 'Name-Glow', icon: '✨' },
  { id: 'title', label: 'Titel', icon: '👑' },
  { id: 'profile_effect', label: 'Partikel', icon: '◈' },
  { id: 'game_theme', label: 'Spiel-Themes', icon: '🌌' },
  { id: 'sound_pack', label: 'Sounds', icon: '🔊' },
];

export default function LockerPage() {
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [equipped, setEquipped] = useState({
    frameId: null as string | null,
    titleId: null as string | null,
    nameGlowId: null as string | null,
    profileEffectId: null as string | null,
    soundPackId: null as string | null,
    gameThemeId: null as string | null,
  });
  const [tab, setTab] = useState<LockerTab>('all');
  const [displayName, setDisplayName] = useState('Spieler');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const sync = () => {
    setOwnedIds(getOwnedItemIds());
    setEquipped(getEquippedCosmetics());
  };

  useEffect(() => {
    sync();
    window.addEventListener('mich-coins-updated', sync);
    const loadUser = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        if (data?.user) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('display_name, username, avatar_url')
            .eq('id', data.user.id)
            .maybeSingle();
          setDisplayName(
            prof?.display_name ||
              prof?.username ||
              data.user.user_metadata?.display_name ||
              data.user.email?.split('@')[0] ||
              'Spieler'
          );
          setAvatarUrl(prof?.avatar_url || null);
        }
      } catch {}
    };
    loadUser();
    return () => window.removeEventListener('mich-coins-updated', sync);
  }, []);

  const ownedCosmetics = SHOP_ITEMS.filter(
    (item) =>
      ownedIds.includes(item.id) &&
      ['frame', 'name_glow', 'title', 'profile_effect', 'game_theme', 'sound_pack'].includes(item.type)
  );

  const filtered =
    tab === 'all' ? ownedCosmetics : ownedCosmetics.filter((i) => i.type === tab);

  const eqFrame = SHOP_ITEMS.find((i) => i.id === equipped.frameId) || null;
  const eqGlow = SHOP_ITEMS.find((i) => i.id === equipped.nameGlowId) || null;
  const eqTitle = SHOP_ITEMS.find((i) => i.id === equipped.titleId) || null;
  const eqEffect = SHOP_ITEMS.find((i) => i.id === equipped.profileEffectId) || null;
  const eqTheme = SHOP_ITEMS.find((i) => i.id === equipped.gameThemeId) || null;

  const isItemEquipped = (item: ShopItem) => {
    if (item.type === 'frame') return equipped.frameId === item.id;
    if (item.type === 'name_glow') return equipped.nameGlowId === item.id;
    if (item.type === 'title') return equipped.titleId === item.id;
    if (item.type === 'profile_effect') return equipped.profileEffectId === item.id;
    if (item.type === 'game_theme') return equipped.gameThemeId === item.id;
    if (item.type === 'sound_pack') return equipped.soundPackId === item.id;
    return false;
  };

  return (
    <div className="min-h-screen bg-[#1b2838] text-[#c7d5e0] pb-24">
      <div className="max-w-6xl mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#2a475e] pb-4">
          <div>
            <div className="text-[11px] font-black uppercase tracking-widest text-[#66c0f4] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Dein persönlicher Cosmetics-Spind</span>
            </div>
            <h1 className="text-3xl font-black text-white mt-1">
              🎒 Mein Spind
            </h1>
            <p className="text-xs sm:text-sm text-[#8f98a0] mt-1">
              Rüste deine gesammelten Avatar-Rahmen, Name-Glows, Titel, Partikel, Themes &amp; Sounds mit 1 Klick aus.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs font-black uppercase tracking-wider shrink-0"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Zum Shop</span>
          </Link>
        </div>

        {/* Live Preview Card */}
        <section
          className="relative overflow-hidden border border-[#2a475e] p-6 sm:p-8 shadow-2xl"
          style={{
            background: eqTheme?.previewBg
              ? `radial-gradient(circle at 25% 20%, ${eqTheme.previewAccent || '#66c0f4'}33 0%, ${eqTheme.previewBg} 55%, #090d16 100%)`
              : 'linear-gradient(135deg, #16202d 0%, #0f1722 100%)',
          }}
        >
          <ProfileParticlesOverlay effectKind={eqEffect?.effectKind || null} />
          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6">
            <div
              className={`w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-[#0f1722] p-1 border-2 border-[#66c0f4] ${
                eqFrame?.frameClass || ''
              }`}
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-black text-white bg-[#2a475e]">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="text-center sm:text-left space-y-2 min-w-0">
              <div className="text-[10px] font-black uppercase tracking-widest text-[#66c0f4]">
                Live-Vorschau
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <span className={`text-2xl sm:text-3xl font-black ${eqGlow?.glowClass || 'text-white'}`}>
                  {displayName}
                </span>
                {eqTitle && (
                  <span
                    style={{
                      color: eqTitle.badgeColor || '#66c0f4',
                      borderColor: `${eqTitle.badgeColor || '#66c0f4'}66`,
                      backgroundColor: `${eqTitle.badgeColor || '#66c0f4'}18`,
                    }}
                    className="text-[11px] font-bold px-2.5 py-0.5 border inline-flex items-center gap-1"
                  >
                    <span>{eqTitle.icon}</span>
                    <span>{eqTitle.name}</span>
                  </span>
                )}
              </div>
              <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 text-[10px] text-[#c7d5e0]">
                <span className="px-2 py-0.5 bg-black/40 border border-[#2a475e]">
                  Rahmen: <strong className="text-white">{eqFrame?.name || 'Standard'}</strong>
                </span>
                <span className="px-2 py-0.5 bg-black/40 border border-[#2a475e]">
                  Glow: <strong className="text-white">{eqGlow?.name || 'Keiner'}</strong>
                </span>
                <span className="px-2 py-0.5 bg-black/40 border border-[#2a475e]">
                  Partikel: <strong className="text-white">{eqEffect?.name || 'Aus'}</strong>
                </span>
                <span className="px-2 py-0.5 bg-black/40 border border-[#2a475e]">
                  Theme: <strong className="text-white">{eqTheme?.name || 'Standard'}</strong>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {LOCKER_TABS.map((t) => {
            const count =
              t.id === 'all'
                ? ownedCosmetics.length
                : ownedCosmetics.filter((i) => i.type === t.id).length;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-2 text-xs font-bold border cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#66c0f4] text-[#08121f] border-[#66c0f4]'
                    : 'bg-[#16202d] text-[#c7d5e0] border-[#2a475e] hover:border-[#66c0f4]'
                }`}
              >
                <span>{t.icon}</span>
                <span>{t.label}</span>
                <span className="opacity-75 font-mono">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Owned Cosmetics Grid */}
        {filtered.length === 0 ? (
          <div className="bg-[#16202d] border border-[#2a475e] p-12 text-center space-y-4">
            <div className="text-4xl">🎒</div>
            <h2 className="text-lg font-bold text-white">
              Noch keine Items in dieser Kategorie
            </h2>
            <p className="text-xs text-[#8f98a0] max-w-md mx-auto">
              Hol dir Avatar-Rahmen, Name-Glows, Titel, Partikel &amp; Themes im Punkte-Shop — alles Gekaufte erscheint automatisch hier in deinem Spind!
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#66c0f4] hover:bg-[#82cff9] text-[#08121f] text-xs font-black uppercase tracking-wider"
            >
              <span>Shop entdecken</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => {
              const active = isItemEquipped(item);
              const rarity = RARITY_CONFIG[item.rarity] || RARITY_CONFIG.bronze;
              return (
                <div
                  key={item.id}
                  className={`bg-[#16202d] border p-4 flex flex-col justify-between gap-4 transition-all ${
                    item.exclusiveFor
                      ? 'border-cyan-300 shadow-[0_0_24px_rgba(56,189,248,0.2)]'
                      : active
                      ? 'border-[#beee11] shadow-[0_0_16px_rgba(190,238,17,0.18)]'
                      : 'border-[#2a475e] hover:border-[#66c0f4]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-3xl">{item.icon}</span>
                      <div className="flex flex-wrap gap-1 justify-end">
                        {item.exclusiveFor && (
                          <span className="px-2 py-0.5 bg-gradient-to-r from-cyan-400 to-purple-400 text-[#071022] text-[9px] font-black uppercase">
                            1/1 Exklusiv
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 text-[9px] font-bold uppercase border ${rarity.border} ${rarity.color}`}
                        >
                          {rarity.label}
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-black text-white">{item.name}</div>
                      <p className="text-xs text-[#8f98a0] mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => equipShopItem(item.id)}
                      className={`flex-1 py-2 text-xs font-black uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors ${
                        active
                          ? 'bg-[#4c6b22] hover:bg-[#5c7e10] text-[#beee11]'
                          : 'bg-[#2a475e] hover:bg-[#3d6c8e] text-white'
                      }`}
                    >
                      {active ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Ausgerüstet (ablegen)</span>
                        </>
                      ) : (
                        <span>Ausrüsten</span>
                      )}
                    </button>
                    {item.type === 'sound_pack' && item.soundPackId && (
                      <button
                        type="button"
                        onClick={() => playCoinSound(item.soundPackId)}
                        className="px-3 bg-[#0f1722] border border-[#2a475e] hover:border-[#66c0f4] text-[#66c0f4] cursor-pointer"
                        title="Sound testen"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
