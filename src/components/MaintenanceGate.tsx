'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Wrench, Clock, ShieldAlert, Megaphone, X, Gamepad2 } from 'lucide-react';
import type { SiteConfig } from '@/lib/siteConfigStore';
import {
  matchMaintenanceArea,
  type MaintenanceAreasMap,
  type MaintenanceAreaMessagesMap,
} from '@/lib/maintenanceAreas';

interface MaintenanceData {
  enabled: boolean;
  message: string;
  estimatedEnd: string;
  isAdmin?: boolean;
  areas?: MaintenanceAreasMap;
  areaMessages?: MaintenanceAreaMessagesMap;
}

export default function MaintenanceGate() {
  const pathname = usePathname();
  const [state, setState] = useState<MaintenanceData | null>(null);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const fetchAll = async () => {
    const isStaticHost =
      Boolean(process.env.NEXT_PUBLIC_BASE_PATH) ||
      (typeof window !== 'undefined' && window.location.hostname.includes('github.io'));

    if (isStaticHost) {
      try {
        const localMaint = localStorage.getItem('mich_global_maintenance_v1');
        if (localMaint) setState(JSON.parse(localMaint));
        const localCfg = localStorage.getItem('mich_site_config_v1');
        if (localCfg) setSiteConfig(JSON.parse(localCfg));
      } catch {}
      return;
    }
    try {
      const [mRes, cRes] = await Promise.all([
        fetch('/api/admin/maintenance', { cache: 'no-store' }),
        fetch('/api/admin/site-config', { cache: 'no-store' }),
      ]);
      if (mRes.ok) {
        setState(await mRes.json());
      }
      if (cRes.ok) {
        setSiteConfig(await cRes.json());
      }
    } catch {}
  };

  useEffect(() => {
    fetchAll();
    const handler = () => fetchAll();
    window.addEventListener('mich-maintenance-updated', handler);
    window.addEventListener('mich-site-config-updated', handler);
    return () => {
      window.removeEventListener('mich-maintenance-updated', handler);
      window.removeEventListener('mich-site-config-updated', handler);
    };
  }, [pathname]);

  const isAdminPage = pathname?.startsWith('/admin');
  const matchedArea = !state?.enabled ? matchMaintenanceArea(pathname, state?.areas) : null;

  // 1. Fullscreen Maintenance Gate for normal visitors (global or matched area)
  if (state?.enabled && !isAdminPage && !state.isAdmin) {
    return (
      <div className="fixed inset-0 z-[9999] bg-[#090910] text-white flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-3xl bg-[#141422] border border-amber-400/35 p-8 sm:p-10 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto">
            <Wrench className="w-8 h-8 animate-pulse" />
          </div>

          <div className="space-y-2">
            <span className="inline-block text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
              Wartungsmodus aktiv
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              mich<span className="text-[#fa5c5c]">.io</span> wird gerade aktualisiert
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed pt-1">
              {state.message ||
                'Wir führen gerade geplante Wartungsarbeiten durch. Bitte schau in Kürze wieder vorbei!'}
            </p>
          </div>

          {state.estimatedEnd && (
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-200 bg-black/40 border border-white/10 px-4 py-2 rounded-xl">
              <Clock className="w-4 h-4 text-amber-300" />
              <span>Voraussichtlich wieder online: {state.estimatedEnd}</span>
            </div>
          )}

          <div className="pt-2">
            <Link
              href="/admin"
              className="text-[11px] font-bold text-zinc-500 hover:text-amber-300 underline"
            >
              Admin-Bereich öffnen →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (matchedArea && !isAdminPage && !state?.isAdmin) {
    const areaMsg =
      state?.areaMessages?.[matchedArea.id]?.trim() ||
      state?.message ||
      'Dieser Bereich wird gerade gewartet. Alle anderen Bereiche und Spiele bleiben weiter erreichbar!';

    return (
      <div className="fixed inset-0 z-[9998] bg-[#090910]/95 backdrop-blur-md text-white flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-3xl bg-[#141422] border border-amber-400/35 p-8 sm:p-10 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto">
            <Wrench className="w-8 h-8 animate-pulse" />
          </div>

          <div className="space-y-2">
            <span className="inline-block text-[11px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-amber-400/15 text-amber-300 border border-amber-400/30">
              Bereichs-Wartung: {matchedArea.label}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              {matchedArea.label} pausiert kurz
            </h1>
            <p className="text-sm text-zinc-300 leading-relaxed pt-1">{areaMsg}</p>
            <p className="text-xs text-emerald-300/90 font-semibold pt-1">
              Alle Spiele und übrigen Bereiche auf mich.io sind weiterhin normal nutzbar!
            </p>
          </div>

          {state?.estimatedEnd && (
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-200 bg-black/40 border border-white/10 px-4 py-2 rounded-xl">
              <Clock className="w-4 h-4 text-amber-300" />
              <span>Voraussichtlich wieder online: {state.estimatedEnd}</span>
            </div>
          )}

          <div className="flex flex-col items-center gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#fa5c5c] hover:bg-[#ff6d6d] text-white text-xs font-black transition-colors"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Zurück zu den Spielen (Startseite)</span>
            </Link>
            <Link
              href="/admin"
              className="text-[11px] font-bold text-zinc-500 hover:text-amber-300 underline"
            >
              Admin-Bereich öffnen →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const ann = siteConfig?.announcement;
  const showAnnouncement = Boolean(ann?.enabled && ann.text && !bannerDismissed && !isAdminPage);
  const annStyles =
    ann?.variant === 'warning'
      ? 'bg-amber-400 text-black'
      : ann?.variant === 'promo'
      ? 'bg-gradient-to-r from-[#fa5c5c] via-fuchsia-600 to-indigo-600 text-white'
      : 'bg-indigo-600 text-white';

  return (
    <>
      {state?.enabled && !isAdminPage && state.isAdmin && (
        <div className="bg-amber-400 text-black text-xs font-black px-4 py-1.5 text-center flex items-center justify-center gap-2 z-[60]">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>GLOBALER WARTUNGSMODUS IST AKTIV — Normale Besucher sehen aktuell die Wartungsseite.</span>
        </div>
      )}

      {!state?.enabled && matchedArea && !isAdminPage && state?.isAdmin && (
        <div className="bg-amber-400/90 text-black text-xs font-black px-4 py-1.5 text-center flex items-center justify-center gap-2 z-[60]">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>
            BEREICHS-WARTUNG AKTIV ({matchedArea.label}) — Besucher sehen für diesen Bereich aktuell die Wartungsseite.
          </span>
        </div>
      )}

      {showAnnouncement && ann && (
        <div className={`${annStyles} text-xs sm:text-sm font-bold px-4 py-2 flex items-center justify-center gap-3 relative z-[55]`}>
          <Megaphone className="w-4 h-4 shrink-0" />
          <span className="text-center">{ann.text}</span>
          {ann.linkHref && ann.linkLabel && (
            <Link
              href={ann.linkHref}
              className="underline font-black whitespace-nowrap hover:opacity-80"
            >
              {ann.linkLabel} →
            </Link>
          )}
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Banner schließen"
            className="absolute right-3 p-1 rounded hover:bg-black/15 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
