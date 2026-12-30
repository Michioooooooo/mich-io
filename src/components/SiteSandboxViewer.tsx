'use client';

import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { HostedSite } from '@/lib/sitesStore';
import { fetchZipBufferSmart } from '@/lib/buildUrlHelper';
import {
  ArrowLeft,
  Check,
  Heart,
  Key,
  Loader2,
  Maximize2,
  Share2,
  Wrench,
  AlertTriangle,
} from 'lucide-react';

const MIME_MAP: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  htm: 'text/html; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  woff: 'font/woff',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
};

function buildInlineSrcDoc(site: HostedSite): string {
  const rawHtml = site.html || '<h1>Leere Seite</h1>';
  const hasFullDoc = /<html[\s>]/i.test(rawHtml);
  const styleTag = site.css ? `<style>${site.css}</style>` : '';
  const scriptTag = site.js ? `<script>${site.js}</script>` : '';
  if (hasFullDoc) {
    return rawHtml
      .replace(/<\/head>/i, `${styleTag}</head>`)
      .replace(/<\/body>/i, `${scriptTag}</body>`);
  }
  return `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${site.title}</title>${styleTag}</head><body>${rawHtml}${scriptTag}</body></html>`;
}

interface SiteSandboxViewerProps {
  site: HostedSite;
  isOwner: boolean;
  liked: boolean;
  onToggleLike: () => void;
  onBack: () => void;
}

export default function SiteSandboxViewer({
  site,
  isOwner,
  liked,
  onToggleLike,
  onBack,
}: SiteSandboxViewerProps) {
  const [unlocked, setUnlocked] = useState(!site.requirePassword || isOwner);
  const [pwInput, setPwInput] = useState('');
  const [pwErr, setPwErr] = useState<string | null>(null);
  const [zipLoading, setZipLoading] = useState(false);
  const [zipMsg, setZipMsg] = useState('Lade Website-Archiv...');
  const [zipError, setZipError] = useState<string | null>(null);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const blobUrlsRef = useRef<string[]>([]);
  const viewerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setUnlocked(!site.requirePassword || isOwner);
  }, [site.id, site.requirePassword, isOwner]);

  useEffect(() => {
    const cleanup = () => {
      for (const u of blobUrlsRef.current) {
        try {
          URL.revokeObjectURL(u);
        } catch {}
      }
      blobUrlsRef.current = [];
    };

    if (site.sourceType !== 'zip' || !site.zipUrl || !unlocked || (site.maintenance && !isOwner)) {
      cleanup();
      setResolvedUrl(null);
      setZipError(null);
      return;
    }

    let cancelled = false;
    setZipLoading(true);
    setZipError(null);

    (async () => {
      try {
        const { buffer } = await fetchZipBufferSmart(site.zipUrl, (m) => {
          if (!cancelled) setZipMsg(m);
        });
        if (!cancelled) setZipMsg('Entpacke HTML, CSS & Bilder...');
        const zip = await JSZip.loadAsync(buffer);
        const entries = Object.values(zip.files).filter((f) => !f.dir);
        const indexEntry =
          entries.find((e) => e.name.toLowerCase() === 'index.html') ||
          entries.find((e) => e.name.toLowerCase().endsWith('/index.html'));
        if (!indexEntry) throw new Error('Keine index.html in der Website-ZIP gefunden.');

        const prefix = indexEntry.name.includes('/')
          ? indexEntry.name.slice(0, indexEntry.name.lastIndexOf('/') + 1)
          : '';
        const assetMap = new Map<string, string>();
        for (const entry of entries) {
          if (entry === indexEntry) continue;
          const rel = prefix && entry.name.startsWith(prefix) ? entry.name.slice(prefix.length) : entry.name;
          const ext = rel.split('.').pop()?.toLowerCase() || '';
          const mime = MIME_MAP[ext] || 'application/octet-stream';
          const data = await entry.async('uint8array');
          const bUrl = URL.createObjectURL(new Blob([data], { type: mime }));
          blobUrlsRef.current.push(bUrl);
          assetMap.set(rel.replace(/^\.\//, ''), bUrl);
        }

        let htmlText = await indexEntry.async('text');
        for (const [rel, bUrl] of assetMap.entries()) {
          const escaped = rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          htmlText = htmlText.replace(new RegExp(`(["'(])(?:\\./)?${escaped}(["')])`, 'g'), `$1${bUrl}$2`);
        }
        const indexBlob = URL.createObjectURL(new Blob([htmlText], { type: 'text/html; charset=utf-8' }));
        blobUrlsRef.current.push(indexBlob);
        if (!cancelled) setResolvedUrl(indexBlob);
      } catch (err: any) {
        if (!cancelled) setZipError(err?.message || 'Fehler beim Laden der Website.');
      } finally {
        if (!cancelled) setZipLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [site.sourceType, site.zipUrl, unlocked, site.maintenance, isOwner]);

  const handleCopyShare = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?s=${encodeURIComponent(site.slug)}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleFullscreen = () => {
    const el = viewerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div ref={viewerRef} className="min-h-[calc(100vh-64px)] flex flex-col bg-[#06090f]">
      {/* Slim Hosting Topbar (minimized if hideBranding) */}
      <div
        className={`px-3 sm:px-5 py-2 flex flex-wrap items-center justify-between gap-2 border-b text-xs shrink-0 ${
          site.hideBranding
            ? 'bg-[#090d14] border-white/10'
            : 'bg-gradient-to-r from-[#0d1c2e] via-[#102033] to-[#1a132c] border-[#2a475e]'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer rounded"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Sites</span>
          </button>
          <span className="font-black text-white truncate">{site.title}</span>
          {site.isOfficial && (
            <span className="px-2 py-0.5 bg-[#66c0f4]/20 border border-[#66c0f4] text-[#66c0f4] text-[10px] font-black uppercase">
              ✓ Official
            </span>
          )}
          {!site.hideBranding && (
            <span className="hidden md:inline text-[10px] text-[#94a3b8]">
              · Gehostet auf <strong className="text-[#66c0f4]">mich.io Sites</strong> · @{site.ownerUsername} · {site.version}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleLike}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-bold cursor-pointer ${
              liked
                ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                : 'bg-white/5 border-white/15 text-[#cbd5e1] hover:border-white/30'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-400 text-rose-400' : ''}`} />
            <span>{site.likes || 0}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyShare}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 hover:bg-white/15 border border-white/15 text-white text-[11px] font-bold cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copied ? 'Kopiert!' : 'Teilen'}</span>
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2a475e] hover:bg-[#3d6c8e] text-white text-[11px] font-bold cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Vollbild</span>
          </button>
        </div>
      </div>

      {/* Body */}
      {site.maintenance && !isOwner ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="max-w-md bg-[#16202d] border border-amber-400/60 p-8 space-y-3">
            <Wrench className="w-10 h-10 text-amber-300 mx-auto" />
            <h2 className="text-xl font-black text-white">Seite im Wartungsmodus</h2>
            <p className="text-xs text-[#cbd5e1]">
              {site.maintenanceMsg || 'Diese Website wird gerade aktualisiert. Bitte schau gleich wieder vorbei!'}
            </p>
          </div>
        </div>
      ) : !unlocked ? (
        <div className="flex-1 flex items-center justify-center p-6 text-center">
          <div className="w-full max-w-md bg-[#16202d] border border-[#66c0f4]/50 p-8 space-y-4">
            <Key className="w-10 h-10 text-[#66c0f4] mx-auto" />
            <h2 className="text-xl font-black text-white">Passwortgeschützte Website</h2>
            <p className="text-xs text-[#94a3b8]">
              Gib das Passwort ein, um <strong>{site.title}</strong> anzusehen.
            </p>
            {pwErr && <p className="text-xs font-bold text-rose-300">{pwErr}</p>}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (pwInput.trim() === site.password.trim()) {
                  setUnlocked(true);
                  setPwErr(null);
                } else {
                  setPwErr('Falsches Passwort.');
                }
              }}
              className="flex gap-2"
            >
              <input
                type="password"
                value={pwInput}
                onChange={(e) => setPwInput(e.target.value)}
                placeholder="Passwort..."
                className="flex-1 px-3 py-2 bg-[#0b1220] border border-[#2a475e] text-white text-xs outline-none"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#66c0f4] text-[#06101c] font-black text-xs cursor-pointer"
              >
                Öffnen
              </button>
            </form>
          </div>
        </div>
      ) : site.sourceType === 'zip' ? (
        zipLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-[#cbd5e1] p-8">
            <Loader2 className="w-8 h-8 animate-spin text-[#66c0f4]" />
            <div className="text-sm font-bold text-white">{zipMsg}</div>
          </div>
        ) : zipError ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center p-8">
            <AlertTriangle className="w-10 h-10 text-amber-300" />
            <div className="text-sm font-bold text-white">{zipError}</div>
          </div>
        ) : resolvedUrl ? (
          <iframe
            src={resolvedUrl}
            title={site.title}
            sandbox="allow-scripts allow-forms allow-popups"
            className="w-full flex-1 min-h-[640px] border-0 bg-white"
          />
        ) : null
      ) : (
        <iframe
          srcDoc={buildInlineSrcDoc(site)}
          title={site.title}
          sandbox="allow-scripts allow-forms allow-popups"
          className="w-full flex-1 min-h-[640px] border-0 bg-white"
        />
      )}
    </div>
  );
}
