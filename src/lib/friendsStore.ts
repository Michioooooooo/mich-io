'use client';

import type { Profile } from '@/types/database';
import { addCoins, getCoinsBalance, playCoinSound, SHOP_ITEMS, spendCoins } from '@/lib/coinsStore';
import { activatePremium } from '@/lib/premiumStore';
import { markGamePurchased } from '@/lib/gamePurchasesStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import { isOfficialMichTeam } from '@/lib/officialAccounts';

export type FriendshipStatus = 'pending' | 'accepted';

export interface FriendshipRecord {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: FriendshipStatus;
  created_at: string;
  requester?: Profile;
  addressee?: Profile;
}

export interface FriendEntry {
  friendshipId: string;
  friend: Profile;
  since: string;
  playingNow?: {
    gameTitle: string;
    gameSlug: string;
    updatedAt: string;
  } | null;
}

export type DirectGiftType = 'coins' | 'item' | 'pro_week' | 'game';
export type GiftWrapStyle = 'classic' | 'gold' | 'xmas' | 'cyber';

export interface DirectGift {
  id: string;
  sender_id: string;
  sender_username: string;
  sender_display_name?: string | null;
  recipient_id: string;
  recipient_username: string;
  gift_type: DirectGiftType;
  coins_amount: number;
  item_id?: string | null;
  game_id?: string | null;
  game_slug?: string | null;
  game_title?: string | null;
  message: string;
  wrap_style: GiftWrapStyle;
  is_claimed: boolean;
  claimed_at?: string | null;
  created_at: string;
}

export const PRO_WEEK_GIFT_COST_COINS = 400;

export async function updateMyPlayingPresence(
  supabase: any,
  userId: string | null | undefined,
  game: { title: string; slug: string } | null
): Promise<void> {
  if (!userId) return;
  try {
    await supabase.from('platform_settings').upsert(
      {
        key: `presence_${userId}`,
        value: game
          ? {
              gameTitle: game.title,
              gameSlug: game.slug,
              updatedAt: new Date().toISOString(),
            }
          : {
              gameTitle: '',
              gameSlug: '',
              updatedAt: '',
            },
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'key' }
    );
  } catch {}
}

export async function fetchFriendsOverview(
  supabase: any,
  userId: string
): Promise<{
  friends: FriendEntry[];
  incoming: FriendshipRecord[];
  outgoing: FriendshipRecord[];
  tableMissing?: boolean;
}> {
  try {
    const { data, error } = await supabase
      .from('friendships')
      .select(
        '*, requester:profiles!requester_id(id, username, display_name, avatar_url, equipped_frame, equipped_title, is_pro, created_at), addressee:profiles!addressee_id(id, username, display_name, avatar_url, equipped_frame, equipped_title, is_pro, created_at)'
      )
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error) {
      return {
        friends: [],
        incoming: [],
        outgoing: [],
        tableMissing: /friendships|relation|does not exist/i.test(error.message || ''),
      };
    }

    const rows = (data || []) as FriendshipRecord[];
    const accepted = rows.filter((r) => r.status === 'accepted');
    const incoming = rows.filter((r) => r.status === 'pending' && r.addressee_id === userId);
    const outgoing = rows.filter((r) => r.status === 'pending' && r.requester_id === userId);

    const friendProfiles: { friendshipId: string; friend: Profile; since: string }[] = [];
    for (const r of accepted) {
      const other = r.requester_id === userId ? r.addressee : r.requester;
      if (other) {
        friendProfiles.push({
          friendshipId: r.id,
          friend: other,
          since: r.created_at,
        });
      }
    }

    // Load live playing presence for friends (active within last 3 minutes)
    const presenceKeys = friendProfiles.map((f) => `presence_${f.friend.id}`);
    const presenceMap = new Map<string, { gameTitle: string; gameSlug: string; updatedAt: string }>();

    if (presenceKeys.length > 0) {
      try {
        const { data: pRows } = await supabase
          .from('platform_settings')
          .select('key, value')
          .in('key', presenceKeys);
        const cutoff = Date.now() - 3 * 60 * 1000;
        for (const p of pRows || []) {
          const val = p.value as any;
          if (val?.gameTitle && val?.updatedAt) {
            const ts = new Date(val.updatedAt).getTime();
            if (!Number.isNaN(ts) && ts >= cutoff) {
              presenceMap.set(p.key.replace('presence_', ''), {
                gameTitle: val.gameTitle,
                gameSlug: val.gameSlug || '',
                updatedAt: val.updatedAt,
              });
            }
          }
        }
      } catch {}
    }

    const friends: FriendEntry[] = friendProfiles.map((item) => ({
      ...item,
      playingNow: presenceMap.get(item.friend.id) || null,
    }));

    return { friends, incoming, outgoing };
  } catch {
    return { friends: [], incoming: [], outgoing: [] };
  }
}

export async function getFriendshipBetween(
  supabase: any,
  viewerId: string | null,
  targetUserId: string
): Promise<FriendshipRecord | null> {
  if (!viewerId || !targetUserId || viewerId === targetUserId) return null;
  try {
    const { data } = await supabase
      .from('friendships')
      .select('*')
      .or(
        `and(requester_id.eq.${viewerId},addressee_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},addressee_id.eq.${viewerId})`
      )
      .maybeSingle();
    return (data as FriendshipRecord) || null;
  } catch {
    return null;
  }
}

export async function sendFriendRequest(
  supabase: any,
  requesterId: string,
  addresseeId: string
): Promise<{ ok: boolean; record?: FriendshipRecord; error?: string }> {
  if (!requesterId || !addresseeId || requesterId === addresseeId) {
    return { ok: false, error: 'Ungültige Anfrage.' };
  }

  try {
    const { data: targetProfile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', addresseeId)
      .maybeSingle();
    if (isOfficialMichTeam(targetProfile?.username)) {
      return {
        ok: false,
        error: 'An den offiziellen mich.io Team Account können keine Freundschaftsanfragen gesendet werden.',
      };
    }
  } catch {}

  const existing = await getFriendshipBetween(supabase, requesterId, addresseeId);
  if (existing) {
    if (existing.status === 'accepted') {
      return { ok: true, record: existing };
    }
    if (existing.addressee_id === requesterId) {
      // Other user already sent us a request -> auto-accept!
      const { data: accepted, error } = await supabase
        .from('friendships')
        .update({ status: 'accepted' })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (!error && accepted) {
        window.dispatchEvent(new CustomEvent('mich-friends-updated'));
        return { ok: true, record: accepted as FriendshipRecord };
      }
    }
    return { ok: true, record: existing };
  }

  const { data, error } = await supabase
    .from('friendships')
    .insert({
      requester_id: requesterId,
      addressee_id: addresseeId,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }
  window.dispatchEvent(new CustomEvent('mich-friends-updated'));
  return { ok: true, record: data as FriendshipRecord };
}

export async function respondFriendRequest(
  supabase: any,
  friendshipId: string,
  accept: boolean
): Promise<{ ok: boolean; error?: string }> {
  if (accept) {
    const { error } = await supabase
      .from('friendships')
      .update({ status: 'accepted' })
      .eq('id', friendshipId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase
      .from('friendships')
      .delete()
      .eq('id', friendshipId);
    if (error) return { ok: false, error: error.message };
  }
  window.dispatchEvent(new CustomEvent('mich-friends-updated'));
  return { ok: true };
}

export async function removeFriendship(
  supabase: any,
  friendshipId: string
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase.from('friendships').delete().eq('id', friendshipId);
  if (error) return { ok: false, error: error.message };
  window.dispatchEvent(new CustomEvent('mich-friends-updated'));
  return { ok: true };
}

export async function fetchMyDirectGifts(
  supabase: any,
  userId: string
): Promise<{
  received: DirectGift[];
  sent: DirectGift[];
  unclaimedCount: number;
  tableMissing?: boolean;
}> {
  if (!userId) return { received: [], sent: [], unclaimedCount: 0 };
  try {
    const { data, error } = await supabase
      .from('direct_gifts')
      .select('*')
      .or(`recipient_id.eq.${userId},sender_id.eq.${userId}`)
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      return {
        received: [],
        sent: [],
        unclaimedCount: 0,
        tableMissing: /direct_gifts|relation|does not exist/i.test(error.message || ''),
      };
    }

    const all = (data || []) as DirectGift[];
    const received = all.filter((g) => g.recipient_id === userId);
    const sent = all.filter((g) => g.sender_id === userId);
    const unclaimedCount = received.filter((g) => !g.is_claimed).length;
    return { received, sent, unclaimedCount };
  } catch {
    return { received: [], sent: [], unclaimedCount: 0 };
  }
}

export async function sendDirectGift(
  supabase: any,
  input: {
    senderId: string;
    senderUsername: string;
    senderDisplayName?: string | null;
    recipientId: string;
    recipientUsername: string;
    giftType: DirectGiftType;
    coinsAmount?: number;
    itemId?: string;
    gameId?: string;
    gameSlug?: string;
    gameTitle?: string;
    message?: string;
    wrapStyle?: GiftWrapStyle;
  }
): Promise<{ ok: boolean; gift?: DirectGift; error?: string }> {
  if (input.senderId === input.recipientId) {
    return { ok: false, error: 'Du kannst dir nicht selbst ein Geschenk schicken.' };
  }
  if (isOfficialMichTeam(input.recipientUsername)) {
    return {
      ok: false,
      error: 'An den offiziellen mich.io Team Account können keine Geschenke gesendet werden.',
    };
  }

  let coinCost = 0;
  let coinsPayload = 0;

  if (input.giftType === 'coins') {
    coinsPayload = Math.max(10, Math.min(50000, Math.round(Number(input.coinsAmount) || 0)));
    coinCost = coinsPayload;
  } else if (input.giftType === 'item') {
    const item = SHOP_ITEMS.find((i) => i.id === input.itemId);
    if (!item) return { ok: false, error: 'Shop-Item nicht gefunden.' };
    coinCost = item.price;
  } else if (input.giftType === 'pro_week') {
    coinCost = PRO_WEEK_GIFT_COST_COINS;
  } else if (input.giftType === 'game') {
    if (!input.gameId || !input.gameTitle) {
      return { ok: false, error: 'Bitte wähle ein Spiel aus.' };
    }
    coinCost = Math.max(100, Math.round(Number(input.coinsAmount) || 150));
  }

  const currentCoins = getCoinsBalance();
  if (currentCoins < coinCost) {
    return {
      ok: false,
      error: `Du brauchst ${coinCost.toLocaleString('de-DE')} 🪙 MichCoins (aktuell: ${currentCoins.toLocaleString('de-DE')} 🪙).`,
    };
  }

  const spent = spendCoins(coinCost);
  if (!spent) {
    return { ok: false, error: 'Coins konnten nicht abgebucht werden.' };
  }

  const { data, error } = await supabase
    .from('direct_gifts')
    .insert({
      sender_id: input.senderId,
      sender_username: input.senderUsername,
      sender_display_name: input.senderDisplayName || input.senderUsername,
      recipient_id: input.recipientId,
      recipient_username: input.recipientUsername,
      gift_type: input.giftType,
      coins_amount: coinsPayload,
      item_id: input.itemId || null,
      game_id: input.gameId || null,
      game_slug: input.gameSlug || null,
      game_title: input.gameTitle || null,
      message: (input.message || '').trim().slice(0, 240),
      wrap_style: input.wrapStyle || 'classic',
      is_claimed: false,
    })
    .select('*')
    .single();

  if (error) {
    // Refund coins if insert failed
    addCoins(coinCost);
    return { ok: false, error: error.message || 'Geschenk konnte nicht gesendet werden.' };
  }

  await syncStateToSupabaseAccount();
  window.dispatchEvent(new CustomEvent('mich-gifts-updated'));
  return { ok: true, gift: data as DirectGift };
}

export async function claimDirectGift(
  supabase: any,
  gift: DirectGift
): Promise<{ ok: boolean; rewardSummary?: string; error?: string }> {
  if (gift.is_claimed) {
    return { ok: false, error: 'Dieses Geschenk wurde bereits ausgepackt.' };
  }

  const now = new Date().toISOString();
  const { error } = await supabase
    .from('direct_gifts')
    .update({ is_claimed: true, claimed_at: now })
    .eq('id', gift.id)
    .eq('is_claimed', false);

  if (error) {
    return { ok: false, error: error.message };
  }

  let summary = '';
  if (gift.gift_type === 'coins') {
    const amt = Math.max(0, Number(gift.coins_amount) || 0);
    addCoins(amt);
    summary = `+${amt.toLocaleString('de-DE')} 🪙 MichCoins erhalten!`;
  } else if (gift.gift_type === 'item' && gift.item_id) {
    const item = SHOP_ITEMS.find((i) => i.id === gift.item_id);
    try {
      const invRaw = localStorage.getItem('mich_inventory_v1');
      const inv: string[] = invRaw ? JSON.parse(invRaw) : [];
      if (!inv.includes(gift.item_id)) {
        localStorage.setItem('mich_inventory_v1', JSON.stringify([...inv, gift.item_id]));
        summary = `${item?.icon || '🎨'} "${item?.name || gift.item_id}" freigeschaltet!`;
      } else {
        const fallbackCoins = item?.price || 100;
        addCoins(fallbackCoins);
        summary = `Item bereits vorhanden — stattdessen +${fallbackCoins} 🪙 MichCoins erhalten!`;
      }
      window.dispatchEvent(new CustomEvent('mich-coins-updated'));
    } catch {
      summary = 'Shop-Item freigeschaltet!';
    }
  } else if (gift.gift_type === 'pro_week') {
    activatePremium(`friend-gift-${gift.id}`);
    summary = '👑 mich.io PRO Geschenk aktiviert!';
  } else if (gift.gift_type === 'game' && gift.game_id) {
    markGamePurchased(gift.game_id, `friend-gift-${gift.id}`);
    summary = `🎮 Spiel "${gift.game_title || 'Indie-Game'}" für deinen Account freigeschaltet!`;
  }

  playCoinSound();
  await syncStateToSupabaseAccount();
  window.dispatchEvent(new CustomEvent('mich-gifts-updated'));
  return { ok: true, rewardSummary: summary };
}
