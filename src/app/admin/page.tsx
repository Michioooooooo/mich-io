'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ShieldAlert,
  Lock,
  Wrench,
  Gamepad2,
  Coins,
  Crown,
  CheckCircle2,
  Ban,
  AlertTriangle,
  Eye,
  EyeOff,
  LogOut,
  Search,
  Save,
  Loader2,
  Zap,
  Plus,
  Megaphone,
  Newspaper,
  Percent,
  Star,
  Users,
  BarChart3,
  Trash2,
  ShieldCheck,
  RefreshCw,
  Activity,
  Clock,
  Heart,
} from 'lucide-react';
import {
  DEFAULT_DOUBLE_CREATOR_EVENT,
  fetchDoubleCreatorEvent,
  getEffectiveCreatorSharePercent,
  isDoubleCreatorEventActive,
  saveDoubleCreatorEvent,
  type CreatorCodeRecord,
  type DoubleCreatorEventConfig,
} from '@/lib/creatorCodeStore';
import {
  AUTO_CHECK_INTERVAL_SECONDS,
  fetchAllGameReports,
  fetchAutoModConfigFromSupabase,
  getAutoModConfig,
  getAutoModHistory,
  getIgnoredViolationIds,
  getLastAutoModReport,
  markGameReportReviewed,
  PLATFORM_RULES,
  saveAutoModConfigToSupabase,
  saveIgnoredViolationsToSupabase,
  syncIgnoredViolationsFromSupabase,
  type AutoModConfig,
  type AutoModHistoryEntry,
  type AutoModScanSummary,
} from '@/lib/rulesEngine';
import type { GameReport } from '@/lib/reportsStore';
import { addCoins, addExtraGameSlots, playCoinSound } from '@/lib/coinsStore';
import { activatePremium, deactivatePremium, isPremiumUser } from '@/lib/premiumStore';
import { syncStateToSupabaseAccount } from '@/lib/accountSync';
import { createClient } from '@/lib/supabase/client';
import type { SiteConfig, AdminNewsItem } from '@/lib/siteConfigStore';
import {
  fetchSiteConfigClient,
  saveSiteConfigClient,
} from '@/lib/siteConfigClient';
import {
  MAINTENANCE_AREAS,
  type MaintenanceAreaId,
  type MaintenanceAreasMap,
  type MaintenanceAreaMessagesMap,
} from '@/lib/maintenanceAreas';
import {
  fetchMaintenanceClient,
  isStaticHostEnvironment,
  saveMaintenanceClient,
} from '@/lib/platformMaintenanceClient';

interface AdminGameRow {
  id: string;
  title: string;
  slug: string;
  genre: string;
  pricing_type: string;
  min_price: number;
  is_published: boolean;
  is_verified: boolean;
  is_banned: boolean;
  ban_reason?: string | null;
  warning_message?: string | null;
  is_downtime?: boolean;
  downtime_reason?: string | null;
  creator?: { username?: string; display_name?: string } | null;
}

interface AdminUserRow {
  id: string;
  username: string;
  display_name?: string | null;
  avatar_url?: string | null;
  is_pro?: boolean;
  games_count: number;
  created_at: string;
}

type AdminTab = 'maintenance' | 'events' | 'news' | 'games' | 'rules' | 'users' | 'tools';

export default function HiddenAdminPage() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [accountAllowed, setAccountAllowed] = useState(false);
  const [currentUsername, setCurrentUsername] = useState<string | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('maintenance');

  // Maintenance State
  const [maintEnabled, setMaintEnabled] = useState(false);
  const [maintMessage, setMaintMessage] = useState('');
  const [maintEnd, setMaintEnd] = useState('');
  const [maintAreas, setMaintAreas] = useState<MaintenanceAreasMap>({});
  const [maintAreaMessages, setMaintAreaMessages] = useState<MaintenanceAreaMessagesMap>({});
  const [savingMaint, setSavingMaint] = useState(false);

  // Site Config (Announcement, Sale Event, Spotlight, Custom News)
  const [siteConfig, setSiteConfig] = useState<SiteConfig>({
    announcement: {
      enabled: false,
      text: '',
      variant: 'info',
      linkHref: '/news',
      linkLabel: 'Mehr erfahren',
    },
    saleEvent: {
      enabled: false,
      title: 'Wochenend-Sale',
      discountPercent: 20,
    },
    featuredGameSlug: '',
    customNews: [],
    updatedAt: '',
  });
  const [savingConfig, setSavingConfig] = useState(false);

  // News Editor Form
  const [newsBadge, setNewsBadge] = useState('ADMIN NEWS');
  const [newsTitle, setNewsTitle] = useState('');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsHighlights, setNewsHighlights] = useState('');
  const [newsCtaLabel, setNewsCtaLabel] = useState('Jetzt ansehen');
  const [newsCtaHref, setNewsCtaHref] = useState('/');

  // Games Moderation
  const [games, setGames] = useState<AdminGameRow[]>([]);
  const [loadingGames, setLoadingGames] = useState(false);
  const [gameSearch, setGameSearch] = useState('');
  const [updatingGameId, setUpdatingGameId] = useState<string | null>(null);

  // Users Management
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  // Admin Account Tools
  const [isPro, setIsPro] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Double Creator Weekend Event
  const [doubleCreatorEvent, setDoubleCreatorEvent] = useState<DoubleCreatorEventConfig>(
    DEFAULT_DOUBLE_CREATOR_EVENT
  );
  const [savingCreatorEvent, setSavingCreatorEvent] = useState(false);

  // Supabase Creator-Codes & Community Reports
  const [creatorCodesList, setCreatorCodesList] = useState<CreatorCodeRecord[]>([]);
  const [newCreatorCode, setNewCreatorCode] = useState('');
  const [newCreatorName, setNewCreatorName] = useState('');
  const [newCreatorUserId, setNewCreatorUserId] = useState('');
  const [savingCreatorCode, setSavingCreatorCode] = useState(false);
  const [gameReports, setGameReports] = useState<GameReport[]>([]);

  // Rules & 30s Auto-Check State
  const [autoModReport, setAutoModReport] = useState<AutoModScanSummary | null>(null);
  const [autoModHistory, setAutoModHistory] = useState<AutoModHistoryEntry[]>([]);
  const [autoModConfig, setAutoModConfig] = useState<AutoModConfig>(() => getAutoModConfig());
  const [autoCountdown, setAutoCountdown] = useState(AUTO_CHECK_INTERVAL_SECONDS);
  const [scanningRules, setScanningRules] = useState(false);

  useEffect(() => {
    setAutoModReport(getLastAutoModReport());
    setAutoModHistory(getAutoModHistory());
    setAutoModConfig(getAutoModConfig());

    const onUpdated = (e: Event) => {
      const detail = (e as CustomEvent<AutoModScanSummary>).detail;
      setAutoModReport(detail || getLastAutoModReport());
      setAutoModHistory(getAutoModHistory());
      setAutoCountdown(AUTO_CHECK_INTERVAL_SECONDS);
      setScanningRules(false);
    };
    window.addEventListener('mich-auto-check-updated', onUpdated);
    const id = setInterval(() => {
      setAutoCountdown((prev) => (prev <= 1 ? AUTO_CHECK_INTERVAL_SECONDS : prev - 1));
    }, 1000);
    return () => {
      window.removeEventListener('mich-auto-check-updated', onUpdated);
      clearInterval(id);
    };
  }, []);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadAdminData = async () => {
    setLoadingGames(true);
    const isStatic = isStaticHostEnvironment();
    const supabase = createClient();
    try {
      const [
        mClient,
        cfgClient,
        dcEvent,
        autoCfg,
        reportsList,
        gamesRes,
        profilesRes,
        codesRes,
      ] = await Promise.all([
        fetchMaintenanceClient(),
        fetchSiteConfigClient(supabase),
        fetchDoubleCreatorEvent(supabase),
        fetchAutoModConfigFromSupabase(supabase),
        fetchAllGameReports(supabase),
        supabase
          .from('games')
          .select('*, creator:profiles(username, display_name)')
          .order('created_at', { ascending: false }),
        supabase
          .from('profiles')
          .select('id, username, display_name, avatar_url, is_pro, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('creator_codes')
          .select('*')
          .order('created_at', { ascending: false }),
        syncIgnoredViolationsFromSupabase(supabase),
      ]);

      setSiteConfig(cfgClient);
      setDoubleCreatorEvent(dcEvent);
      setAutoModConfig(autoCfg);
      setGameReports(reportsList);
      if (!codesRes.error && Array.isArray(codesRes.data)) {
        setCreatorCodesList(codesRes.data as CreatorCodeRecord[]);
      }

      if (mClient) {
        setMaintEnabled(Boolean(mClient.enabled));
        setMaintMessage(mClient.message || '');
        setMaintEnd(mClient.estimatedEnd || '');
        setMaintAreas(mClient.areas || {});
        setMaintAreaMessages(mClient.areaMessages || {});
      }

      const loadedGames = (gamesRes.data || []) as (AdminGameRow & { creator_id?: string })[];
      setGames(loadedGames);

      if (profilesRes.data) {
        const countByUser = new Map<string, number>();
        for (const g of loadedGames) {
          if (g.creator_id) {
            countByUser.set(g.creator_id, (countByUser.get(g.creator_id) || 0) + 1);
          }
        }
        setUsers(
          profilesRes.data.map((u: any) => ({
            ...u,
            is_pro: Boolean(u.is_pro),
            games_count: countByUser.get(u.id) || 0,
          }))
        );
      }

      if (!isStatic) {
        try {
          const [mRes, cRes] = await Promise.all([
            fetch('/api/admin/maintenance', { cache: 'no-store' }),
            fetch('/api/admin/site-config', { cache: 'no-store' }),
          ]);
          if (mRes.ok) {
            const m = await mRes.json();
            setMaintEnabled(Boolean(m.enabled));
            setMaintMessage(m.message || '');
            setMaintEnd(m.estimatedEnd || '');
            setMaintAreas(m.areas && typeof m.areas === 'object' ? m.areas : {});
            setMaintAreaMessages(
              m.areaMessages && typeof m.areaMessages === 'object' ? m.areaMessages : {}
            );
          }
          if (cRes.ok) {
            setSiteConfig(await cRes.json());
          }
        } catch {}
      }
    } catch {}
    setIsPro(isPremiumUser());
    setLoadingGames(false);
  };

  useEffect(() => {
    async function initAdminGate() {
      try {
        const supabase = createClient();
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user || null;
        let resolvedUsername = '';

        if (user) {
          const { data: prof } = await supabase
            .from('profiles')
            .select('username')
            .eq('id', user.id)
            .maybeSingle();
          resolvedUsername = (
            prof?.username ||
            user.user_metadata?.username ||
            user.email?.split('@')[0] ||
            ''
          ).toLowerCase();
        }

        setCurrentUsername(resolvedUsername || null);
        const isTimAdmin = resolvedUsername === 'timadmin';
        setAccountAllowed(isTimAdmin);

        if (!isTimAdmin) {
          setCheckingAuth(false);
          return;
        }

        let authed = false;
        if (!isStaticHostEnvironment()) {
          try {
            const res = await fetch('/api/admin/auth', { cache: 'no-store' });
            if (res.ok) {
              const d = await res.json();
              authed = Boolean(d.authenticated);
            }
          } catch {}
        }

        if (!authed) {
          try {
            authed = sessionStorage.getItem('mich_admin_timadmin_session') === '1';
          } catch {}
        }

        if (authed) {
          setAuthenticated(true);
          loadAdminData();
        }
      } catch {
        setAccountAllowed(false);
      } finally {
        setCheckingAuth(false);
      }
    }
    initAdminGate();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountAllowed) {
      setAuthError('Zugriff verweigert: Nur der Account "timadmin" hat Admin-Rechte.');
      return;
    }
    setLoggingIn(true);
    setAuthError(null);
    try {
      let apiHandled = false;
      if (!isStaticHostEnvironment()) {
        try {
          const res = await fetch('/api/admin/auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password }),
          });
          if (res.status !== 404 && res.status !== 405) {
            const data = await res.json();
            apiHandled = true;
            if (!res.ok || !data.authenticated) {
              setAuthError(data.error || 'Falsches Admin-Passwort.');
              return;
            }
          }
        } catch {}
      }

      if (!apiHandled) {
        if (password !== '123456') {
          setAuthError('Falsches Admin-Passwort.');
          return;
        }
      }

      try {
        sessionStorage.setItem('mich_admin_timadmin_session', '1');
      } catch {}
      setAuthenticated(true);
      setPassword('');
      loadAdminData();
    } catch {
      setAuthError('Verbindungsfehler beim Login.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem('mich_admin_timadmin_session');
    } catch {}
    if (!isStaticHostEnvironment()) {
      try {
        await fetch('/api/admin/auth', { method: 'DELETE' });
      } catch {}
    }
    setAuthenticated(false);
    setGames([]);
    setUsers([]);
  };

  const handleSaveMaintenance = async (
    nextEnabled = maintEnabled,
    nextAreas: MaintenanceAreasMap = maintAreas,
    nextAreaMessages: MaintenanceAreaMessagesMap = maintAreaMessages,
    customNotice?: string
  ) => {
    setSavingMaint(true);
    const payload = {
      enabled: nextEnabled,
      message: maintMessage,
      estimatedEnd: maintEnd,
      areas: nextAreas,
      areaMessages: nextAreaMessages,
    };

    const { savedToSupabase } = await saveMaintenanceClient(payload);
    setMaintEnabled(Boolean(nextEnabled));
    setMaintAreas(nextAreas);
    setMaintAreaMessages(nextAreaMessages);

    if (!isStaticHostEnvironment()) {
      try {
        const res = await fetch('/api/admin/maintenance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          setMaintEnabled(Boolean(data.enabled));
          setMaintAreas(data.areas && typeof data.areas === 'object' ? data.areas : nextAreas);
          setMaintAreaMessages(
            data.areaMessages && typeof data.areaMessages === 'object'
              ? data.areaMessages
              : nextAreaMessages
          );
        }
      } catch {}
    }

    window.dispatchEvent(new CustomEvent('mich-maintenance-updated'));
    showNotice(
      (customNotice ??
        (nextEnabled
          ? '🔧 Globaler Wartungsmodus AKTIVIERT!'
          : '✅ Website ist wieder normal online!')) +
        (savedToSupabase ? '' : ' (Lokal aktiv – führe platform_settings SQL für alle Nutzer aus)')
    );
    setSavingMaint(false);
  };

  const handleToggleAreaMaintenance = (areaId: MaintenanceAreaId, label: string) => {
    const nextValue = !maintAreas[areaId];
    const nextAreas: MaintenanceAreasMap = { ...maintAreas, [areaId]: nextValue };
    setMaintAreas(nextAreas);
    handleSaveMaintenance(
      maintEnabled,
      nextAreas,
      maintAreaMessages,
      nextValue
        ? `🔧 Bereichs-Wartung für "${label}" aktiviert.`
        : `✅ Bereich "${label}" wieder freigegeben.`
    );
  };

  const handleClearAllAreaMaintenance = () => {
    setMaintAreas({});
    handleSaveMaintenance(
      maintEnabled,
      {},
      maintAreaMessages,
      '✅ Alle Bereichs-Wartungen beendet.'
    );
  };

  const saveSiteConfigPatch = async (patch: Partial<SiteConfig>, notice: string) => {
    setSavingConfig(true);
    try {
      const supabase = createClient();
      const { savedToSupabase, config } = await saveSiteConfigClient(supabase, patch);
      setSiteConfig(config);

      if (!isStaticHostEnvironment()) {
        try {
          await fetch('/api/admin/site-config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(patch),
          });
        } catch {}
      }

      showNotice(
        savedToSupabase ? notice : `${notice} (Lokal gespeichert – prüfe platform_settings SQL)`
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveDoubleCreatorEvent = async (
    nextCfg: DoubleCreatorEventConfig,
    notice?: string
  ) => {
    setSavingCreatorEvent(true);
    try {
      const supabase = createClient();
      const { savedToSupabase, config } = await saveDoubleCreatorEvent(supabase, nextCfg);
      setDoubleCreatorEvent(config);
      const effectivePct = getEffectiveCreatorSharePercent(config);
      const activeNow = isDoubleCreatorEventActive(config);
      const baseMsg =
        notice ||
        (activeNow
          ? `⚡ ${config.title} AKTIV (${config.multiplier}× = ${effectivePct} % Creator-Anteil)!`
          : 'Doppel-Creator-Wochenende beendet (Standard: 75 %).');
      showNotice(
        savedToSupabase ? baseMsg : `${baseMsg} (Lokal gespeichert – prüfe platform_settings SQL)`
      );
    } finally {
      setSavingCreatorEvent(false);
    }
  };

  const handleAddNewsPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsSummary.trim()) return;
    const newItem: AdminNewsItem = {
      id: `admin-news-${Date.now()}`,
      date: new Date().toLocaleDateString('de-DE', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      badge: newsBadge.trim() || 'ADMIN NEWS',
      title: newsTitle.trim(),
      summary: newsSummary.trim(),
      highlights: newsHighlights
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      ctaLabel: newsCtaLabel.trim() || 'Entdecken',
      ctaHref: newsCtaHref.trim() || '/',
    };
    const nextNews = [newItem, ...(siteConfig.customNews || [])];
    await saveSiteConfigPatch({ customNews: nextNews }, '📰 Neuer News-Beitrag veröffentlicht!');
    setNewsTitle('');
    setNewsSummary('');
    setNewsHighlights('');
  };

  const handleDeleteNewsPost = async (id: string) => {
    const nextNews = (siteConfig.customNews || []).filter((n) => n.id !== id);
    await saveSiteConfigPatch({ customNews: nextNews }, '🗑️ News-Beitrag gelöscht.');
  };

  const updateGameField = async (gameId: string, updates: Record<string, any>, notice: string) => {
    setUpdatingGameId(gameId);
    try {
      if (!isStaticHostEnvironment()) {
        try {
          const res = await fetch('/api/admin/games', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ gameId, updates }),
          });
          if (res.status !== 404 && res.status !== 405) {
            const data = await res.json();
            if (res.ok && data.game) {
              setGames((prev) =>
                prev.map((g) => (g.id === gameId ? { ...g, ...data.game } : g))
              );
              showNotice(notice);
              return;
            }
          }
        } catch {}
      }

      const supabase = createClient();
      const { data: updated, error } = await supabase
        .from('games')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', gameId)
        .select('*, creator:profiles(username, display_name)')
        .maybeSingle();

      if (!error) {
        setGames((prev) =>
          prev.map((g) => (g.id === gameId ? { ...g, ...(updated || updates) } : g))
        );
        showNotice(notice);
      } else {
        showNotice(`Fehler: ${error.message || 'Update fehlgeschlagen'}`);
      }
    } finally {
      setUpdatingGameId(null);
    }
  };

  const handleToggleUserPro = async (u: AdminUserRow) => {
    setUpdatingUserId(u.id);
    const nextPro = !u.is_pro;
    try {
      if (!isStaticHostEnvironment()) {
        try {
          const res = await fetch('/api/admin/users', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: u.id, is_pro: nextPro }),
          });
          if (res.status !== 404 && res.status !== 405) {
            const data = await res.json();
            if (res.ok && data.user) {
              setUsers((prev) =>
                prev.map((row) => (row.id === u.id ? { ...row, is_pro: nextPro } : row))
              );
              showNotice(
                nextPro ? `👑 PRO für @${u.username} aktiviert!` : `PRO für @${u.username} entfernt.`
              );
              return;
            }
          }
        } catch {}
      }

      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({ is_pro: nextPro })
        .eq('id', u.id);

      if (!error) {
        setUsers((prev) =>
          prev.map((row) => (row.id === u.id ? { ...row, is_pro: nextPro } : row))
        );
        showNotice(
          nextPro ? `👑 PRO für @${u.username} aktiviert!` : `PRO für @${u.username} entfernt.`
        );
      } else {
        showNotice(`Fehler: ${error.message || 'Führe full_setup.sql für profiles/is_pro aus.'}`);
      }
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleCreateCreatorCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = newCreatorCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 2) {
      showNotice('Bitte gib einen gültigen Creator-Code (mind. 2 Zeichen) ein.');
      return;
    }
    setSavingCreatorCode(true);
    try {
      const supabase = createClient();
      const matchedUser = users.find((u) => u.id === newCreatorUserId) || null;
      const { data, error } = await supabase
        .from('creator_codes')
        .insert({
          code: cleanCode,
          creator_name: newCreatorName.trim() || matchedUser?.display_name || matchedUser?.username || cleanCode,
          user_id: newCreatorUserId || null,
          is_active: true,
        })
        .select('*')
        .single();

      if (error) {
        showNotice(`Fehler: ${error.message}`);
        return;
      }
      if (data) {
        setCreatorCodesList((prev) => [data as CreatorCodeRecord, ...prev]);
        setNewCreatorCode('');
        setNewCreatorName('');
        setNewCreatorUserId('');
        showNotice(`🌟 Creator-Code "${cleanCode}" in Supabase erstellt!`);
      }
    } finally {
      setSavingCreatorCode(false);
    }
  };

  const handleToggleCreatorCodeStatus = async (row: CreatorCodeRecord) => {
    const supabase = createClient();
    const { error } = await supabase
      .from('creator_codes')
      .update({ is_active: !row.is_active })
      .eq('id', row.id);
    if (!error) {
      setCreatorCodesList((prev) =>
        prev.map((c) => (c.id === row.id ? { ...c, is_active: !row.is_active } : c))
      );
      showNotice(`Code "${row.code}" ${!row.is_active ? 'aktiviert' : 'pausiert'}.`);
    } else {
      showNotice(`Fehler: ${error.message}`);
    }
  };

  const handleGrantCreatorCoins = async (row: CreatorCodeRecord, bonusCoins: number) => {
    const supabase = createClient();
    const nextEarned = (Number(row.earned_coins) || 0) + bonusCoins;
    const { error } = await supabase
      .from('creator_codes')
      .update({ earned_coins: nextEarned })
      .eq('id', row.id);
    if (!error) {
      setCreatorCodesList((prev) =>
        prev.map((c) => (c.id === row.id ? { ...c, earned_coins: nextEarned } : c))
      );
      showNotice(`🪙 +${bonusCoins} Coins für Code "${row.code}" in Supabase gutgeschrieben!`);
    } else {
      showNotice(`Fehler: ${error.message}`);
    }
  };

  const handleDeleteCreatorCode = async (row: CreatorCodeRecord) => {
    if (!confirm(`Creator-Code "${row.code}" wirklich löschen?`)) return;
    const supabase = createClient();
    const { error } = await supabase.from('creator_codes').delete().eq('id', row.id);
    if (!error) {
      setCreatorCodesList((prev) => prev.filter((c) => c.id !== row.id));
      showNotice(`🗑️ Creator-Code "${row.code}" gelöscht.`);
    } else {
      showNotice(`Fehler: ${error.message}`);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-zinc-400 text-sm">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Prüfe Sitzung...
      </div>
    );
  }

  if (!accountAllowed) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4">
        <div className="w-full max-w-md rounded-3xl bg-[#12121e]/95 border border-red-500/30 p-7 sm:p-8 space-y-5 shadow-2xl text-center">
          <div className="w-12 h-12 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-black text-white">Admin-Zugriff verweigert</h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Dieser Bereich ist exklusiv für den Account <strong className="text-white">@timadmin</strong> freigegeben.
              {currentUsername ? ` Du bist aktuell als @${currentUsername} angemeldet.` : ' Du bist aktuell nicht angemeldet.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link
              href="/auth"
              className="px-5 py-2.5 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white font-black text-xs transition-colors"
            >
              Mit @timadmin anmelden
            </Link>
            <Link
              href="/"
              className="px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-zinc-200 font-bold text-xs transition-colors"
            >
              Zur Startseite
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-3xl bg-[#141422] border border-white/10 p-7 sm:p-8 space-y-5 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#fa5c5c]/15 border border-[#fa5c5c]/30 text-[#fa5c5c] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white">Systemzugang</h1>
              <p className="text-xs text-zinc-400">Geschützter Bereich</p>
            </div>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-bold">
              {authError}
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
              Passwort
            </label>
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full py-3 rounded-xl bg-[#fa5c5c] hover:bg-[#e04848] text-white font-black text-sm shadow-lg shadow-[#fa5c5c]/25 transition-all cursor-pointer disabled:opacity-50"
          >
            {loggingIn ? 'Prüfe...' : 'Anmelden'}
          </button>
        </form>
      </div>
    );
  }

  const publishedCount = games.filter((g) => g.is_published && !g.is_banned).length;
  const verifiedCount = games.filter((g) => g.is_verified).length;
  const bannedCount = games.filter((g) => g.is_banned).length;
  const downtimeCount = games.filter((g) => g.is_downtime).length;

  const filteredGames = games.filter((g) => {
    const q = gameSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.slug.toLowerCase().includes(q) ||
      (g.creator?.username || '').toLowerCase().includes(q)
    );
  });

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      (u.display_name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#231225] via-[#12121e] to-[#0f1422] border border-white/12 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#fa5c5c]">
            <ShieldAlert className="w-4 h-4" />
            <span>mich.io Admin Control Center</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            Kommandozentrale, Wartung & Events
          </h1>
        </div>

        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white cursor-pointer self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" />
          <span>Admin Abmelden</span>
        </button>
      </div>

      {/* Live KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Spiele gesamt', val: games.length, color: 'text-white' },
          { label: 'Veröffentlicht', val: publishedCount, color: 'text-emerald-300' },
          { label: 'Verified', val: verifiedCount, color: 'text-sky-300' },
          { label: 'Gebannt', val: bannedCount, color: 'text-red-300' },
          { label: 'In Wartung', val: downtimeCount, color: 'text-amber-300' },
          { label: 'Creator / User', val: users.length, color: 'text-fuchsia-300' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl bg-[#141422] border border-white/10 p-4 flex flex-col justify-between"
          >
            <span className="text-[11px] font-bold text-zinc-400 flex items-center gap-1">
              <BarChart3 className="w-3 h-3 text-zinc-500" />
              {kpi.label}
            </span>
            <span className={`text-2xl font-black mt-1 ${kpi.color}`}>{kpi.val}</span>
          </div>
        ))}
      </div>

      {toast && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-sm font-bold">
          {toast}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-[#12121c] border border-white/10 rounded-2xl p-2 flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'maintenance' as const, label: 'Wartung & Banner', icon: Wrench },
          { id: 'events' as const, label: 'Events & Spotlight', icon: Percent },
          { id: 'news' as const, label: 'News-Editor', icon: Newspaper },
          { id: 'games' as const, label: `Spiele (${games.length})`, icon: Gamepad2 },
          {
            id: 'rules' as const,
            label: `Regelwerk & 30s-Check (${autoModReport?.violations.length || 0})`,
            icon: ShieldCheck,
          },
          { id: 'users' as const, label: `User (${users.length})`, icon: Users },
          { id: 'tools' as const, label: 'Konto-Tools', icon: Crown },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                active
                  ? 'bg-[#fa5c5c] text-white shadow-lg shadow-[#fa5c5c]/20'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MAINTENANCE & ANNOUNCEMENT BAR */}
      {activeTab === 'maintenance' && (
        <div className="space-y-6">
          {/* Global Maintenance */}
          <section className="rounded-3xl bg-[#141422] border border-amber-400/25 p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-amber-300" />
                  <span>Globaler Website-Wartungsmodus</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Sperrt die gesamte mich.io-Seite für alle Besucher. Als Admin siehst du die Website weiterhin normal.
                </p>
              </div>

              <button
                type="button"
                disabled={savingMaint}
                onClick={() => handleSaveMaintenance(!maintEnabled)}
                className={`px-5 py-3 rounded-2xl font-black text-xs flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                  maintEnabled
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                    : 'bg-amber-400 hover:bg-amber-300 text-black'
                }`}
              >
                <Wrench className="w-4 h-4" />
                <span>
                  {maintEnabled
                    ? 'Wartung AUSSCHALTEN (Live gehen)'
                    : 'Ganze Seite in WARTUNG setzen'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Wartungsnachricht für Besucher
                </label>
                <input
                  type="text"
                  value={maintMessage}
                  onChange={(e) => setMaintMessage(e.target.value)}
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Voraussichtlich online (optional)
                </label>
                <input
                  type="text"
                  value={maintEnd}
                  onChange={(e) => setMaintEnd(e.target.value)}
                  placeholder="z. B. 18:30 Uhr"
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingMaint}
                onClick={() => handleSaveMaintenance(maintEnabled)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Wartungstexte speichern</span>
              </button>
            </div>
          </section>

          {/* Partial / Area Maintenance */}
          <section className="rounded-3xl bg-[#141422] border border-amber-400/20 p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-black text-white flex items-center gap-2">
                    <Wrench className="w-5 h-5 text-amber-300" />
                    <span>Bereichs-Wartung (Teil-Wartung)</span>
                  </h2>
                  <span
                    className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                      Object.values(maintAreas).filter(Boolean).length > 0
                        ? 'bg-amber-400/15 text-amber-300 border-amber-400/35'
                        : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                    }`}
                  >
                    {Object.values(maintAreas).filter(Boolean).length} / {MAINTENANCE_AREAS.length} gesperrt
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Sperrt gezielt nur einzelne Bereiche (z. B. Shop oder Uploads). Spiele auf der Startseite bleiben weiterhin spielbar.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {Object.values(maintAreas).some(Boolean) && (
                  <button
                    type="button"
                    disabled={savingMaint}
                    onClick={handleClearAllAreaMaintenance}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs transition-all cursor-pointer"
                  >
                    Alle Bereiche freigeben
                  </button>
                )}
                <button
                  type="button"
                  disabled={savingMaint}
                  onClick={() =>
                    handleSaveMaintenance(
                      maintEnabled,
                      maintAreas,
                      maintAreaMessages,
                      '💾 Bereichs-Wartungstexte gespeichert!'
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Texte speichern</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {MAINTENANCE_AREAS.map((area) => {
                const active = Boolean(maintAreas[area.id]);
                return (
                  <div
                    key={area.id}
                    className={`rounded-2xl border p-4 space-y-3 transition-all ${
                      active
                        ? 'bg-amber-400/[0.07] border-amber-400/40'
                        : 'bg-[#0c0c14] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-white">{area.label}</span>
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              active
                                ? 'bg-amber-400 text-black'
                                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/25'
                            }`}
                          >
                            {active ? 'In Wartung' : 'Online'}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-0.5">{area.description}</p>
                      </div>

                      <button
                        type="button"
                        disabled={savingMaint}
                        onClick={() => handleToggleAreaMaintenance(area.id, area.label)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-black shrink-0 transition-all cursor-pointer ${
                          active
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                            : 'bg-amber-400 hover:bg-amber-300 text-black'
                        }`}
                      >
                        {active ? 'Freigeben' : 'Sperren'}
                      </button>
                    </div>

                    <input
                      type="text"
                      value={maintAreaMessages[area.id] ?? ''}
                      onChange={(e) =>
                        setMaintAreaMessages((prev) => ({
                          ...prev,
                          [area.id]: e.target.value,
                        }))
                      }
                      placeholder="Eigener Hinweis für diesen Bereich (optional, sonst globaler Text)"
                      className="w-full bg-[#141422] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Global Announcement Bar */}
          <section className="rounded-3xl bg-[#141422] border border-indigo-400/25 p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-indigo-400" />
                  <span>Globaler Ankündigungs-Banner (Announcement Bar)</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Zeigt ganz oben auf der gesamten Website eine Live-Meldung für alle Besucher an.
                </p>
              </div>

              <button
                type="button"
                disabled={savingConfig}
                onClick={() =>
                  saveSiteConfigPatch(
                    {
                      announcement: {
                        ...siteConfig.announcement,
                        enabled: !siteConfig.announcement.enabled,
                      },
                    },
                    !siteConfig.announcement.enabled
                      ? '📢 Ankündigungs-Banner aktiviert!'
                      : 'Ankündigungs-Banner deaktiviert.'
                  )
                }
                className={`px-5 py-2.5 rounded-xl font-black text-xs cursor-pointer ${
                  siteConfig.announcement.enabled
                    ? 'bg-emerald-500 text-black'
                    : 'bg-indigo-500 text-white'
                }`}
              >
                {siteConfig.announcement.enabled ? 'Banner AKTIV (Ausschalten)' : 'Banner EINSCHALTEN'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Banner-Text
                </label>
                <input
                  type="text"
                  value={siteConfig.announcement.text}
                  onChange={(e) =>
                    setSiteConfig((prev) => ({
                      ...prev,
                      announcement: { ...prev.announcement, text: e.target.value },
                    }))
                  }
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Farbe / Stil
                </label>
                <select
                  value={siteConfig.announcement.variant}
                  onChange={(e) =>
                    setSiteConfig((prev) => ({
                      ...prev,
                      announcement: {
                        ...prev.announcement,
                        variant: e.target.value as 'info' | 'promo' | 'warning',
                      },
                    }))
                  }
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                >
                  <option value="info">Blau (Info)</option>
                  <option value="promo">Pink / Lila (Promo / Event)</option>
                  <option value="warning">Gelb (Warnung / Hinweis)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Link-Text
                  </label>
                  <input
                    type="text"
                    value={siteConfig.announcement.linkLabel}
                    onChange={(e) =>
                      setSiteConfig((prev) => ({
                        ...prev,
                        announcement: { ...prev.announcement, linkLabel: e.target.value },
                      }))
                    }
                    className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Link-Ziel
                  </label>
                  <input
                    type="text"
                    value={siteConfig.announcement.linkHref}
                    onChange={(e) =>
                      setSiteConfig((prev) => ({
                        ...prev,
                        announcement: { ...prev.announcement, linkHref: e.target.value },
                      }))
                    }
                    className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingConfig}
                onClick={() =>
                  saveSiteConfigPatch(
                    { announcement: siteConfig.announcement },
                    '📢 Ankündigungs-Banner gespeichert!'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-xs font-black text-white cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Banner speichern</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: EVENTS, DOUBLE CREATOR WEEKEND & FEATURED SPOTLIGHT */}
      {activeTab === 'events' && (
        <div className="space-y-6">
          {/* Doppel-Creator-Wochenende */}
          <section className="rounded-3xl bg-[#141422] border border-pink-400/30 p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-black text-white flex items-center gap-2">
                    <Heart className="w-5 h-5 text-pink-400 fill-pink-400/40" />
                    <span>Doppel-Creator-Wochenende</span>
                  </h2>
                  {isDoubleCreatorEventActive(doubleCreatorEvent) && (
                    <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-500 text-black">
                      LIVE · {doubleCreatorEvent.multiplier}× ({getEffectiveCreatorSharePercent(doubleCreatorEvent)} %)
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400">
                  Vervielfacht den Creator-Anteil bei Support-a-Creator Käufen (Standard: 75 % → beim 2× Wochenende: 150 % Coins!). Live über Supabase für alle Nutzer.
                </p>
              </div>

              <button
                type="button"
                disabled={savingCreatorEvent}
                onClick={() =>
                  handleSaveDoubleCreatorEvent({
                    ...doubleCreatorEvent,
                    enabled: !doubleCreatorEvent.enabled,
                  })
                }
                className={`px-5 py-2.5 rounded-xl font-black text-xs cursor-pointer shrink-0 ${
                  doubleCreatorEvent.enabled
                    ? 'bg-emerald-500 hover:bg-emerald-400 text-black'
                    : 'bg-gradient-to-r from-pink-500 to-rose-500 hover:brightness-110 text-white'
                }`}
              >
                {doubleCreatorEvent.enabled ? 'Wochenende AKTIV (Beenden)' : '⚡ Doppel-Creator STARTEN'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Event-Titel
                </label>
                <input
                  type="text"
                  value={doubleCreatorEvent.title}
                  onChange={(e) =>
                    setDoubleCreatorEvent((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Doppel-Creator-Wochenende"
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Creator-Multiplikator (Basis: 75 %)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { mult: 1.5, label: '1.5× (113 %)' },
                    { mult: 2, label: '2× (150 %)' },
                    { mult: 3, label: '3× (225 %)' },
                  ].map((opt) => (
                    <button
                      key={opt.mult}
                      type="button"
                      onClick={() =>
                        setDoubleCreatorEvent((prev) => ({ ...prev, multiplier: opt.mult }))
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-black border cursor-pointer ${
                        doubleCreatorEvent.multiplier === opt.mult
                          ? 'bg-pink-500 border-pink-400 text-white'
                          : 'bg-black/40 border-white/10 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2 space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Optionales automatisches Event-Ende
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(Date.now() + 24 * 3600 * 1000);
                      setDoubleCreatorEvent((prev) => ({ ...prev, endsAt: d.toISOString() }));
                    }}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-200 cursor-pointer"
                  >
                    +24 Stunden
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      const day = d.getDay(); // 0=So ... 6=Sa
                      const daysUntilSunday = day === 0 ? 0 : 7 - day;
                      d.setDate(d.getDate() + daysUntilSunday);
                      d.setHours(23, 59, 0, 0);
                      setDoubleCreatorEvent((prev) => ({ ...prev, endsAt: d.toISOString() }));
                    }}
                    className="px-3 py-2 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/30 text-xs font-bold text-pink-200 cursor-pointer"
                  >
                    Bis Sonntag 23:59
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDoubleCreatorEvent((prev) => ({ ...prev, endsAt: '' }))
                    }
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-400 cursor-pointer"
                  >
                    Kein Auto-Ende
                  </button>
                  {doubleCreatorEvent.endsAt && (
                    <span className="text-xs text-amber-300 font-bold ml-1">
                      Endet am: {new Date(doubleCreatorEvent.endsAt).toLocaleString('de-DE')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingCreatorEvent}
                onClick={() =>
                  handleSaveDoubleCreatorEvent(
                    doubleCreatorEvent,
                    '💖 Doppel-Creator-Wochenende Einstellungen gespeichert!'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-xs font-black text-white cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Creator-Event speichern</span>
              </button>
            </div>
          </section>

          {/* Sale Event */}
          <section className="rounded-3xl bg-[#141422] border border-fuchsia-400/25 p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <Percent className="w-5 h-5 text-fuchsia-400" />
                  <span>Plattform-weiter Event- & Rabatt-Schalter</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Reduziert alle Coin-Pakete & mich.io PRO automatisch im Shop und im Stripe Checkout!
                </p>
              </div>

              <button
                type="button"
                disabled={savingConfig}
                onClick={() =>
                  saveSiteConfigPatch(
                    {
                      saleEvent: {
                        ...siteConfig.saleEvent,
                        enabled: !siteConfig.saleEvent.enabled,
                      },
                    },
                    !siteConfig.saleEvent.enabled
                      ? `🏷️ Event-Sale (-${siteConfig.saleEvent.discountPercent}%) aktiviert!`
                      : 'Event-Sale beendet.'
                  )
                }
                className={`px-5 py-2.5 rounded-xl font-black text-xs cursor-pointer ${
                  siteConfig.saleEvent.enabled
                    ? 'bg-emerald-500 text-black'
                    : 'bg-fuchsia-500 text-white'
                }`}
              >
                {siteConfig.saleEvent.enabled ? 'Event AKTIV (Beenden)' : 'Event-Sale STARTEN'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Event-Name
                </label>
                <input
                  type="text"
                  value={siteConfig.saleEvent.title}
                  onChange={(e) =>
                    setSiteConfig((prev) => ({
                      ...prev,
                      saleEvent: { ...prev.saleEvent, title: e.target.value },
                    }))
                  }
                  placeholder="z. B. Wochenend-Sale"
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Rabatt in % (0 – 75 %)
                </label>
                <div className="flex items-center gap-2">
                  {[10, 20, 30, 50].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        setSiteConfig((prev) => ({
                          ...prev,
                          saleEvent: { ...prev.saleEvent, discountPercent: pct },
                        }))
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-black border cursor-pointer ${
                        siteConfig.saleEvent.discountPercent === pct
                          ? 'bg-fuchsia-500 border-fuchsia-400 text-white'
                          : 'bg-black/40 border-white/10 text-zinc-300'
                      }`}
                    >
                      -{pct}%
                    </button>
                  ))}
                  <input
                    type="number"
                    min="0"
                    max="75"
                    value={siteConfig.saleEvent.discountPercent}
                    onChange={(e) =>
                      setSiteConfig((prev) => ({
                        ...prev,
                        saleEvent: {
                          ...prev.saleEvent,
                          discountPercent: Math.max(0, Math.min(75, Number(e.target.value) || 0)),
                        },
                      }))
                    }
                    className="w-20 bg-[#0c0c14] border border-white/15 rounded-xl px-3 py-2 text-sm text-white text-center"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingConfig}
                onClick={() =>
                  saveSiteConfigPatch(
                    { saleEvent: siteConfig.saleEvent },
                    '🏷️ Event-Einstellungen gespeichert!'
                  )
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-fuchsia-500 hover:bg-fuchsia-400 text-xs font-black text-white cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Event speichern</span>
              </button>
            </div>
          </section>

          {/* Featured Spotlight */}
          <section className="rounded-3xl bg-[#141422] border border-amber-400/25 p-6 sm:p-8 space-y-4 shadow-xl">
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-300" />
              <span>Featured Spotlight auf der Startseite festpinnen</span>
            </h2>
            <p className="text-xs text-zinc-400">
              Wähle ein Spiel aus, das ganz oben im großen Spotlight-Hero auf der Startseite angezeigt wird.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={siteConfig.featuredGameSlug}
                onChange={(e) =>
                  setSiteConfig((prev) => ({ ...prev, featuredGameSlug: e.target.value }))
                }
                className="flex-1 bg-[#0c0c14] border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
              >
                <option value="">Automatisch (Neuestes Spiel)</option>
                {games
                  .filter((g) => g.is_published && !g.is_banned)
                  .map((g) => (
                    <option key={g.id} value={g.slug}>
                      {g.title} (@{g.creator?.username || 'dev'})
                    </option>
                  ))}
              </select>

              <button
                type="button"
                disabled={savingConfig}
                onClick={() =>
                  saveSiteConfigPatch(
                    { featuredGameSlug: siteConfig.featuredGameSlug },
                    '⭐ Startseiten-Spotlight aktualisiert!'
                  )
                }
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer"
              >
                Spotlight speichern
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: NEWS EDITOR */}
      {activeTab === 'news' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddNewsPost}
            className="rounded-3xl bg-[#141422] border border-white/10 p-6 sm:p-8 space-y-4 shadow-xl"
          >
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-emerald-400" />
              <span>Neuen News-Beitrag für /news erstellen</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Badge
                </label>
                <input
                  type="text"
                  value={newsBadge}
                  onChange={(e) => setNewsBadge(e.target.value)}
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Titel *
                </label>
                <input
                  type="text"
                  required
                  value={newsTitle}
                  onChange={(e) => setNewsTitle(e.target.value)}
                  placeholder="z. B. Großes Community-Update!"
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Zusammenfassung *
              </label>
              <textarea
                required
                rows={2}
                value={newsSummary}
                onChange={(e) => setNewsSummary(e.target.value)}
                placeholder="Kurze Beschreibung der Neuigkeit..."
                className="w-full bg-[#0c0c14] border border-white/15 rounded-xl p-3 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Stichpunkte (1 pro Zeile, optional)
              </label>
              <textarea
                rows={3}
                value={newsHighlights}
                onChange={(e) => setNewsHighlights(e.target.value)}
                placeholder="Punkt 1&#10;Punkt 2"
                className="w-full bg-[#0c0c14] border border-white/15 rounded-xl p-3 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Button-Text
                </label>
                <input
                  type="text"
                  value={newsCtaLabel}
                  onChange={(e) => setNewsCtaLabel(e.target.value)}
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Button-Link
                </label>
                <input
                  type="text"
                  value={newsCtaHref}
                  onChange={(e) => setNewsCtaHref(e.target.value)}
                  className="w-full bg-[#0c0c14] border border-white/15 rounded-xl px-3 py-2 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-black text-xs cursor-pointer"
            >
              News veröffentlichen
            </button>
          </form>

          {/* Existing Admin News */}
          {(siteConfig.customNews || []).length > 0 && (
            <div className="rounded-3xl bg-[#141422] border border-white/10 p-6 space-y-3">
              <h3 className="text-sm font-black text-white">Eigene Admin-News ({siteConfig.customNews.length})</h3>
              {siteConfig.customNews.map((n) => (
                <div
                  key={n.id}
                  className="flex items-center justify-between gap-4 bg-black/35 border border-white/10 rounded-xl p-4"
                >
                  <div>
                    <div className="text-sm font-bold text-white">{n.title}</div>
                    <div className="text-xs text-zinc-400">{n.date} · {n.badge}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteNewsPost(n.id)}
                    className="p-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: GAMES MODERATION */}
      {activeTab === 'games' && (
        <section className="rounded-3xl bg-[#141422] border border-white/10 p-6 sm:p-8 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-[#fa5c5c]" />
              <span>Spiele-Moderation ({games.length})</span>
            </h2>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={gameSearch}
                onChange={(e) => setGameSearch(e.target.value)}
                placeholder="Spiel oder Creator suchen..."
                className="w-full bg-[#0c0c14] border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          {loadingGames ? (
            <div className="py-10 text-center text-xs text-zinc-400">Lade Spiele...</div>
          ) : (
            <div className="space-y-3">
              {filteredGames.map((g) => {
                const busy = updatingGameId === g.id;
                return (
                  <div
                    key={g.id}
                    className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/games/${g.slug}`}
                          className="font-extrabold text-sm text-white hover:text-[#fa5c5c]"
                        >
                          {g.title}
                        </Link>
                        {g.is_verified && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30">
                            Verified
                          </span>
                        )}
                        {g.is_banned && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-400/30">
                            GEBANNT
                          </span>
                        )}
                        {g.is_downtime && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                            WARTUNG
                          </span>
                        )}
                        {g.warning_message && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-yellow-400/20 text-yellow-300 border border-yellow-400/30">
                            VERWARNUNG
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-zinc-400">
                        @{g.creator?.username || 'unknown'} · {g.genre} ·{' '}
                        {g.pricing_type === 'paid' ? `${Number(g.min_price).toFixed(2)} €` : g.pricing_type}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          updateGameField(
                            g.id,
                            { is_verified: !g.is_verified },
                            g.is_verified ? 'Verified entfernt.' : '✅ Spiel verifiziert!'
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 cursor-pointer ${
                          g.is_verified
                            ? 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Verified</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          updateGameField(
                            g.id,
                            {
                              is_downtime: !g.is_downtime,
                              downtime_reason: !g.is_downtime ? 'Admin-Wartung aktiv' : null,
                            },
                            g.is_downtime ? 'Wartung beendet.' : '🔧 Spiel in Wartung gesetzt!'
                          )
                        }
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 cursor-pointer ${
                          g.is_downtime
                            ? 'bg-amber-400/20 border-amber-400/40 text-amber-300'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Wartung</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (g.warning_message) {
                            updateGameField(g.id, { warning_message: null }, 'Verwarnung entfernt.');
                          } else {
                            const msg = prompt(
                              'Verwarnungstext eingeben:',
                              'Bitte beachte unsere Plattform-Richtlinien.'
                            );
                            if (msg !== null) {
                              updateGameField(g.id, { warning_message: msg }, '⚠️ Verwarnung gesetzt.');
                            }
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 cursor-pointer ${
                          g.warning_message
                            ? 'bg-yellow-400/20 border-yellow-400/40 text-yellow-300'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Verwarnung</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          if (g.is_banned) {
                            updateGameField(
                              g.id,
                              { is_banned: false, ban_reason: null },
                              'Spiel entbannt.'
                            );
                          } else {
                            const reason = prompt(
                              'Banngrund eingeben:',
                              'Verstoß gegen mich.io Richtlinien'
                            );
                            if (reason !== null) {
                              updateGameField(
                                g.id,
                                { is_banned: true, ban_reason: reason },
                                '🔨 Spiel gebannt!'
                              );
                            }
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1 cursor-pointer ${
                          g.is_banned
                            ? 'bg-red-500/25 border-red-400/50 text-red-200'
                            : 'bg-white/5 border-white/10 text-zinc-300'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>{g.is_banned ? 'Entbannen' : 'Bannen'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          updateGameField(
                            g.id,
                            { is_published: !g.is_published },
                            g.is_published ? 'Spiel versteckt.' : 'Spiel veröffentlicht.'
                          )
                        }
                        className="px-3 py-1.5 rounded-xl text-xs font-bold border bg-white/5 border-white/10 text-zinc-300 hover:text-white flex items-center gap-1 cursor-pointer"
                      >
                        {g.is_published ? (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Sichtbar</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-zinc-500" />
                            <span>Versteckt</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 5: RULES & 30s AUTO-MODERATION */}
      {activeTab === 'rules' && (
        <section className="space-y-6">
          <div className="rounded-3xl bg-[#141422] border border-emerald-400/25 p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-300" />
                  <span>Regelwerk &amp; Automatische 30-Sekunden-Kontrolle</span>
                </h2>
                <p className="text-xs text-zinc-400">
                  Überwacht alle {AUTO_CHECK_INTERVAL_SECONDS} Sekunden automatisch veröffentlichte Spiele, Builds/Links, Reviews, Profile &amp; Community-Meldungen anhand von {PLATFORM_RULES.length} Regeln.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const { savedToSupabase, config } = await saveAutoModConfigToSupabase(
                      createClient(),
                      { enabled: !autoModConfig.enabled }
                    );
                    setAutoModConfig(config);
                    showNotice(
                      (config.enabled
                        ? '✅ Automatische 30s-Kontrolle aktiviert.'
                        : '⏸️ Automatische 30s-Kontrolle pausiert.') +
                        (savedToSupabase ? ' (Supabase)' : '')
                    );
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    autoModConfig.enabled
                      ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                      : 'bg-zinc-800 border-white/15 text-zinc-300'
                  }`}
                >
                  {autoModConfig.enabled ? '30s-Scanner: AKTIV' : '30s-Scanner: PAUSIERT'}
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    const { savedToSupabase, config } = await saveAutoModConfigToSupabase(
                      createClient(),
                      { autoEnforceCritical: !autoModConfig.autoEnforceCritical }
                    );
                    setAutoModConfig(config);
                    showNotice(
                      (config.autoEnforceCritical
                        ? '⚡ Auto-Verwarnung bei kritischen Verstößen AKTIV!'
                        : 'Nur melden (keine Auto-Verwarnung).') +
                        (savedToSupabase ? ' (Supabase)' : '')
                    );
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                    autoModConfig.autoEnforceCritical
                      ? 'bg-amber-400/20 border-amber-400/40 text-amber-200'
                      : 'bg-white/5 border-white/15 text-zinc-300'
                  }`}
                >
                  {autoModConfig.autoEnforceCritical
                    ? 'Auto-Verwarnung: AN'
                    : 'Auto-Verwarnung: AUS'}
                </button>

                <button
                  type="button"
                  disabled={scanningRules}
                  onClick={() => {
                    setScanningRules(true);
                    window.dispatchEvent(new CustomEvent('mich-auto-check-trigger'));
                    setTimeout(() => setScanningRules(false), 2500);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white text-xs font-black cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${scanningRules ? 'animate-spin' : ''}`} />
                  <span>{scanningRules ? 'Prüfe...' : 'Jetzt sofort prüfen'}</span>
                </button>
              </div>
            </div>

            {/* Live Scanner Telemetry */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                <div className="text-[11px] text-zinc-400 font-bold flex items-center gap-1">
                  <Clock className="w-3 h-3 text-emerald-300" />
                  <span>Nächster Check</span>
                </div>
                <div className="text-xl font-black text-white mt-1">
                  {autoModConfig.enabled ? `${autoCountdown}s` : 'Pausiert'}
                </div>
              </div>
              <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                <div className="text-[11px] text-zinc-400 font-bold">Geprüfte Spiele</div>
                <div className="text-xl font-black text-sky-300 mt-1">
                  {autoModReport?.gamesChecked ?? 0}
                </div>
              </div>
              <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                <div className="text-[11px] text-zinc-400 font-bold">Profile &amp; Reviews</div>
                <div className="text-xl font-black text-indigo-300 mt-1">
                  {(autoModReport?.profilesChecked ?? 0) + (autoModReport?.reviewsChecked ?? 0)}
                </div>
              </div>
              <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                <div className="text-[11px] text-zinc-400 font-bold">Kritische Verstöße</div>
                <div className="text-xl font-black text-red-300 mt-1">
                  {autoModReport?.criticalCount ?? 0}
                </div>
              </div>
              <div className="rounded-2xl bg-black/35 border border-white/10 p-3.5">
                <div className="text-[11px] text-zinc-400 font-bold">Warnungen / Infos</div>
                <div className="text-xl font-black text-amber-300 mt-1">
                  {(autoModReport?.warningCount ?? 0) + (autoModReport?.infoCount ?? 0)}
                </div>
              </div>
            </div>

            {/* Active Findings */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#fa5c5c]" />
                  <span>Gefundene Regelverstöße &amp; Hinweise ({autoModReport?.violations.length || 0})</span>
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await saveIgnoredViolationsToSupabase(createClient(), []);
                      window.dispatchEvent(new CustomEvent('mich-auto-check-trigger'));
                      showNotice('Ignorierte Hinweise in Supabase zurückgesetzt.');
                    }}
                    className="text-[11px] font-bold text-zinc-400 hover:text-white underline cursor-pointer"
                  >
                    Ignorierte zurücksetzen
                  </button>
                  <Link
                    href="/rules"
                    className="text-[11px] font-bold text-emerald-300 hover:underline"
                  >
                    Öffentliches Regelwerk →
                  </Link>
                </div>
              </div>

              {!autoModReport || autoModReport.violations.length === 0 ? (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-5 text-xs text-emerald-200 font-bold flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                  <span>Alles sauber! Beim letzten 30-Sekunden-Check wurden keine offenen Regelverstöße gefunden.</span>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {autoModReport.violations.map((v) => (
                    <div
                      key={v.id}
                      className={`rounded-2xl border p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                        v.severity === 'critical'
                          ? 'bg-red-500/10 border-red-500/35'
                          : v.severity === 'warning'
                          ? 'bg-amber-400/10 border-amber-400/30'
                          : 'bg-sky-500/10 border-sky-400/25'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded bg-black/50 text-white border border-white/15">
                            {v.ruleCode}
                          </span>
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              v.severity === 'critical'
                                ? 'bg-red-500 text-white'
                                : v.severity === 'warning'
                                ? 'bg-amber-400 text-black'
                                : 'bg-sky-400 text-black'
                            }`}
                          >
                            {v.severity}
                          </span>
                          <span className="text-xs font-extrabold text-white">
                            {v.targetSlug ? (
                              <Link href={`/games/${v.targetSlug}`} className="hover:text-[#fa5c5c] underline">
                                {v.targetTitle}
                              </Link>
                            ) : (
                              v.targetTitle
                            )}
                          </span>
                          <span className="text-[10px] text-zinc-400 uppercase font-bold">
                            ({v.targetType})
                          </span>
                        </div>
                        <p className="text-xs text-zinc-200">{v.message}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {v.targetType === 'game' && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                updateGameField(
                                  v.targetId,
                                  { warning_message: `[${v.ruleCode}] ${v.message}` },
                                  `⚠️ Verwarnung für "${v.targetTitle}" gesetzt.`
                                )
                              }
                              className="px-3 py-1.5 rounded-xl bg-yellow-400/20 hover:bg-yellow-400/30 border border-yellow-400/40 text-yellow-200 text-[11px] font-bold cursor-pointer"
                            >
                              Verwarnen
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateGameField(
                                  v.targetId,
                                  {
                                    is_downtime: true,
                                    downtime_reason: `Automatische Prüfung [${v.ruleCode}]: ${v.message}`,
                                  },
                                  `🔧 "${v.targetTitle}" pausiert.`
                                )
                              }
                              className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[11px] font-bold cursor-pointer"
                            >
                              Wartung
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                updateGameField(
                                  v.targetId,
                                  {
                                    is_banned: true,
                                    ban_reason: `Regelverstoß [${v.ruleCode}]: ${v.message}`,
                                  },
                                  `🔨 "${v.targetTitle}" gebannt!`
                                )
                              }
                              className="px-3 py-1.5 rounded-xl bg-red-500/25 hover:bg-red-500/35 border border-red-400/45 text-red-200 text-[11px] font-bold cursor-pointer"
                            >
                              Bannen
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            const nextIds = Array.from(new Set([...getIgnoredViolationIds(), v.id]));
                            await saveIgnoredViolationsToSupabase(createClient(), nextIds);
                            showNotice('Hinweis in Supabase als geprüft markiert.');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-zinc-200 text-[11px] font-bold cursor-pointer"
                        >
                          Ignorieren
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Community Reports from Supabase */}
            <div className="pt-3 space-y-3 border-t border-white/10">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-white">
                  🚩 Community-Meldungen aus Supabase ({gameReports.filter((r) => r.status !== 'reviewed').length} offen / {gameReports.length} gesamt)
                </h3>
              </div>
              {gameReports.length === 0 ? (
                <p className="text-xs text-zinc-500">Keine Meldungen in Supabase vorhanden.</p>
              ) : (
                <div className="space-y-2">
                  {gameReports.slice(0, 12).map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-2xl bg-black/35 border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                              rep.status === 'reviewed'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-red-500/20 text-red-300'
                            }`}
                          >
                            {rep.status === 'reviewed' ? 'Geprüft' : 'Offen'}
                          </span>
                          <Link href={`/games/${rep.game_slug}`} className="font-extrabold text-white hover:text-[#fa5c5c]">
                            {rep.game_title}
                          </Link>
                          <span className="text-[11px] font-mono text-zinc-400">({rep.reason})</span>
                        </div>
                        {rep.details && <p className="text-xs text-zinc-300">{rep.details}</p>}
                      </div>
                      {rep.status !== 'reviewed' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await markGameReportReviewed(createClient(), rep.id);
                            if (ok) {
                              setGameReports((prev) =>
                                prev.map((r) => (r.id === rep.id ? { ...r, status: 'reviewed' } : r))
                              );
                              showNotice('Meldung in Supabase als geprüft markiert.');
                            } else {
                              showNotice('Konnte Status in Supabase nicht ändern (prüfe full_setup.sql).');
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 text-emerald-200 text-[11px] font-bold cursor-pointer shrink-0"
                        >
                          ✓ Als geprüft markieren
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Scan History */}
            {autoModHistory.length > 0 && (
              <div className="pt-2 space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-zinc-400">
                  Letzte 30-Sekunden-Prüfungen
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {autoModHistory.slice(0, 8).map((h, idx) => (
                    <div
                      key={`${h.scannedAt}-${idx}`}
                      className="rounded-xl bg-black/30 border border-white/10 px-3 py-2 text-[11px] flex items-center justify-between"
                    >
                      <span className="text-zinc-300 font-bold">
                        {new Date(h.scannedAt).toLocaleTimeString('de-DE')}
                      </span>
                      <span className="text-zinc-400">
                        {h.gamesChecked} Spiele ·{' '}
                        <strong className={h.criticalCount > 0 ? 'text-red-300' : 'text-emerald-300'}>
                          {h.violationsCount} Treffer
                        </strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 5: USERS & CREATORS */}
      {activeTab === 'users' && (
        <section className="rounded-3xl bg-[#141422] border border-white/10 p-6 sm:p-8 space-y-5 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-fuchsia-400" />
              <span>User- & Creator-Verwaltung ({users.length})</span>
            </h2>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Username suchen..."
                className="w-full bg-[#0c0c14] border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center font-black text-sm text-white overflow-hidden">
                    {u.avatar_url ? (
                      <img src={u.avatar_url} alt={u.username} className="w-full h-full object-cover" />
                    ) : (
                      u.username.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/creator/${u.username}`}
                        className="font-extrabold text-sm text-white hover:text-[#fa5c5c]"
                      >
                        {u.display_name || u.username}
                      </Link>
                      {u.is_pro && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400 text-black">
                          PRO
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-400">
                      @{u.username} · {u.games_count} Spiele
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={updatingUserId === u.id}
                  onClick={() => handleToggleUserPro(u)}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer ${
                    u.is_pro
                      ? 'bg-amber-400/20 border-amber-400/40 text-amber-300'
                      : 'bg-white/5 border-white/10 text-zinc-300 hover:text-white'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>{u.is_pro ? 'PRO entfernen' : 'PRO vergeben'}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 6: ACCOUNT TOOLS & SUPABASE CREATOR CODES */}
      {activeTab === 'tools' && (
        <div className="space-y-6">
          <section className="rounded-3xl bg-[#141422] border border-white/10 p-6 sm:p-8 space-y-4 shadow-xl">
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-300" />
              <span>Konto-Tools (mit Supabase-Sync für dein Konto)</span>
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              {[500, 2500, 10000].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={async () => {
                    addCoins(amt);
                    playCoinSound();
                    await syncStateToSupabaseAccount();
                    showNotice(`+${amt} 🪙 MichCoins gutgeschrieben & mit Supabase synchronisiert!`);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>+{amt} 🪙</span>
                </button>
              ))}

              <button
                type="button"
                onClick={async () => {
                  const next = !isPro;
                  if (next) {
                    activatePremium('admin-override');
                  } else {
                    deactivatePremium();
                  }
                  setIsPro(next);
                  await syncStateToSupabaseAccount();
                  try {
                    const supabase = createClient();
                    const { data: authData } = await supabase.auth.getUser();
                    if (authData?.user?.id) {
                      await supabase
                        .from('profiles')
                        .update({ is_pro: next })
                        .eq('id', authData.user.id);
                    }
                  } catch {}
                  showNotice(next ? '👑 mich.io PRO in Supabase aktiviert!' : 'PRO deaktiviert.');
                }}
                className={`px-4 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer ${
                  isPro
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/10 border-white/15 text-white'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>{isPro ? 'PRO aktiv (Klicken zum Aus)' : 'PRO aktivieren'}</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const total = addExtraGameSlots(5);
                  await syncStateToSupabaseAccount();
                  showNotice(`🎮 +5 Extra Game-Slots in Supabase gespeichert (Gesamt extra: ${total})`);
                }}
                className="px-4 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-cyan-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+5 Game-Slots</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  localStorage.setItem('mich_2xp_until_v1', String(Date.now() + 24 * 3600 * 1000));
                  window.dispatchEvent(new CustomEvent('mich-coins-updated'));
                  await syncStateToSupabaseAccount();
                  showNotice('⚡ 2x XP-Booster für 24h in Supabase gespeichert!');
                }}
                className="px-4 py-2 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/30 text-indigo-300 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>24h 2x XP</span>
              </button>
            </div>
          </section>

          {/* Supabase Creator-Codes Manager */}
          <section className="rounded-3xl bg-[#141422] border border-pink-400/25 p-6 sm:p-8 space-y-5 shadow-xl">
            <div className="space-y-1 border-b border-white/10 pb-4">
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <Heart className="w-5 h-5 text-pink-400 fill-pink-400/40" />
                <span>Creator-Codes in Supabase verwalten ({creatorCodesList.length})</span>
              </h2>
              <p className="text-xs text-zinc-400">
                Lege neue Support-a-Creator Codes direkt in der Supabase-Tabelle <code className="text-pink-300">creator_codes</code> an, aktiviere/pausiere sie oder schreibe Bonus-Coins gut.
              </p>
            </div>

            <form onSubmit={handleCreateCreatorCode} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={newCreatorCode}
                onChange={(e) => setNewCreatorCode(e.target.value.toUpperCase())}
                placeholder="CODE (z. B. TIM)"
                className="bg-[#0c0c14] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-white uppercase"
              />
              <input
                type="text"
                value={newCreatorName}
                onChange={(e) => setNewCreatorName(e.target.value)}
                placeholder="Creator-Anzeigename"
                className="bg-[#0c0c14] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              <select
                value={newCreatorUserId}
                onChange={(e) => setNewCreatorUserId(e.target.value)}
                className="bg-[#0c0c14] border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white"
              >
                <option value="">-- Optional: User zuordnen --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    @{u.username} ({u.display_name || u.username})
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={savingCreatorCode}
                className="px-4 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-black text-xs cursor-pointer disabled:opacity-50"
              >
                {savingCreatorCode ? 'Speichere...' : '+ Creator-Code anlegen'}
              </button>
            </form>

            {creatorCodesList.length === 0 ? (
              <p className="text-xs text-zinc-500">Noch keine Creator-Codes in Supabase vorhanden.</p>
            ) : (
              <div className="space-y-2.5">
                {creatorCodesList.map((row) => (
                  <div
                    key={row.id}
                    className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-black text-pink-300">{row.code}</span>
                        <span className="text-xs font-bold text-white">{row.creator_name}</span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            row.is_active
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-zinc-700 text-zinc-300'
                          }`}
                        >
                          {row.is_active ? 'AKTIV' : 'PAUSIERT'}
                        </span>
                      </div>
                      <div className="text-xs text-zinc-400">
                        {row.supporters_count} Unterstützer · {row.purchases_count} Käufe ·{' '}
                        <strong className="text-amber-300">{row.earned_coins} 🪙 abholbar</strong>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleGrantCreatorCoins(row, 100)}
                        className="px-3 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 text-amber-300 text-xs font-bold cursor-pointer"
                      >
                        +100 🪙
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCreatorCodeStatus(row)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white cursor-pointer"
                      >
                        {row.is_active ? 'Pausieren' : 'Aktivieren'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCreatorCode(row)}
                        className="p-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 cursor-pointer"
                        title="Code löschen"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
