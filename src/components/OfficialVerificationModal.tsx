'use client';

import { useState } from 'react';
import { Check, Copy, ShieldCheck, X } from 'lucide-react';

interface OfficialVerificationModalProps {
  username: string;
  displayName: string;
}

export default function OfficialVerificationModal({
  username,
  displayName,
}: OfficialVerificationModalProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      const url =
        typeof window !== 'undefined'
          ? window.location.href
          : `https://michioooooooo.github.io/mich-io/creator/${username}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#66c0f4]/20 hover:bg-[#66c0f4]/35 border border-[#66c0f4] hover:border-amber-300 text-[#66c0f4] hover:text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all shadow-[0_0_12px_rgba(102,192,244,0.28)]"
        title="Offizielles Team-Verifikations-Zertifikat öffnen"
      >
        <ShieldCheck className="w-3 h-3" />
        <span>✓ Offiziell · mich.io Team</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md p-[2px] bg-gradient-to-br from-[#66c0f4] via-amber-200 to-cyan-400 shadow-[0_0_60px_rgba(102,192,244,0.45),0_0_32px_rgba(251,191,36,0.28)]"
          >
            <div className="relative overflow-hidden bg-gradient-to-br from-[#07121e] via-[#0e1f33] to-[#1d1709] p-6 sm:p-7 space-y-5">
              {/* Subtle holographic diagonal sheen */}
              <div className="pointer-events-none absolute -top-24 -right-24 w-64 h-64 rounded-full bg-[radial-gradient(circle,rgba(102,192,244,0.25)_0%,rgba(251,191,36,0.12)_45%,transparent_75%)] blur-xl" />

              {/* Close */}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="absolute top-3.5 right-3.5 p-1.5 bg-white/5 hover:bg-white/15 border border-white/15 text-[#c7d5e0] hover:text-white cursor-pointer"
                aria-label="Schließen"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Seal Header */}
              <div className="relative flex flex-col items-center text-center gap-2 pt-1">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#66c0f4]/30 to-amber-300/25 border-2 border-amber-300 ring-4 ring-[#66c0f4]/40 flex items-center justify-center shadow-[0_0_28px_rgba(102,192,244,0.55)]">
                  <ShieldCheck className="w-9 h-9 text-amber-300" />
                </div>
                <div className="text-[10px] font-black uppercase tracking-[0.22em] text-[#66c0f4]">
                  Verifikations-Zertifikat
                </div>
                <h2 className="text-2xl font-black text-white tracking-tight">
                  {displayName}
                </h2>
                <div className="font-mono text-xs text-amber-200">
                  @{username} · Offizielles mich.io Plattform-Konto
                </div>
              </div>

              {/* Certificate Metadata */}
              <div className="relative bg-black/45 border border-[#66c0f4]/40 divide-y divide-[#2a475e]/70 text-xs">
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#8f98a0]">Zertifikats-ID</span>
                  <span className="font-mono font-bold text-[#66c0f4]">MICH-TEAM-0001</span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#8f98a0]">Status</span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    PLATTFORM ONLINE
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#8f98a0]">Rolle</span>
                  <span className="font-bold text-white text-right">
                    Offizielle Studio-Verwaltung
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-[#8f98a0]">Sicherheit</span>
                  <span className="font-bold text-amber-200 text-right">
                    Keine Anfragen / Gifts / Transfers
                  </span>
                </div>
              </div>

              <p className="relative text-[11px] text-[#c7d5e0]/85 text-center leading-relaxed">
                Dieses Siegel bestätigt die Echtheit des offiziellen{' '}
                <strong className="text-white">mich.io Team</strong> Kontos. Alle hier
                veröffentlichten Spiele mit <strong className="text-amber-300">★ Original</strong>-Badge
                stammen direkt von der Plattform.
              </p>

              {/* Actions */}
              <div className="relative flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex-1 py-2.5 px-4 bg-[#66c0f4] hover:bg-[#82cff9] text-[#06111d] font-black uppercase tracking-wider text-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Profil-Link kopiert!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Profil-Link kopieren</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="py-2.5 px-4 bg-white/10 hover:bg-white/20 text-white font-bold uppercase tracking-wider text-xs cursor-pointer"
                >
                  Schließen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
