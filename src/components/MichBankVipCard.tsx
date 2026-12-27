'use client';

import { useState } from 'react';
import {
  BANK_VIP_TIERS,
  BankVipTier,
  getBankVipTier,
} from '@/lib/bankStore';
import { CreditCard, Lock, ShieldCheck } from 'lucide-react';

export default function MichBankVipCard({
  vaultBalance,
  holderName,
  weeklyPct,
}: {
  vaultBalance: number;
  holderName: string;
  weeklyPct: number;
}) {
  const { current, next, progressPct, remaining } = getBankVipTier(vaultBalance);
  const [previewTier, setPreviewTier] = useState<BankVipTier | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const shown = previewTier || current;
  const isUnlocked = vaultBalance >= shown.minVault;
  const digits = String(Math.max(1000, (vaultBalance % 9000) + 1000)).padStart(4, '0');

  return (
    <section className="bg-[#16202d] border border-[#2a475e] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-xl">
      {/* 3D Metallic Card */}
      <div className="lg:col-span-5 flex justify-center">
        <div
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width - 0.5) * 14;
            const y = ((e.clientY - rect.top) / rect.height - 0.5) * -14;
            setTilt({ x: y, y: x });
          }}
          onMouseLeave={() => setTilt({ x: 0, y: 0 })}
          style={{
            background: shown.cardGradient,
            transform: `perspective(900px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          }}
          className={`relative w-full max-w-sm aspect-[1.586/1] rounded-lg border ${shown.borderClass} p-5 flex flex-col justify-between shadow-2xl overflow-hidden transition-transform duration-150 select-none`}
        >
          {/* Subtle Metallic Sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-25 blur-2xl"
            style={{ backgroundColor: shown.accentColor }}
          />
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <div
                className="text-[10px] font-black uppercase tracking-[0.22em]"
                style={{ color: shown.accentColor }}
              >
                mich.io BANK
              </div>
              <div className="text-lg font-black text-white leading-tight">{shown.name}</div>
            </div>
            <div className="text-[10px] font-bold uppercase px-2 py-0.5 bg-black/45 border border-white/20 text-white">
              +{weeklyPct}% / WO
            </div>
          </div>

          {/* EMV Chip & Status */}
          <div className="relative z-10 flex items-center justify-between">
            <div
              className="w-10 h-7 rounded-sm border border-black/40 opacity-90"
              style={{
                background: `linear-gradient(135deg, ${shown.chipColor} 0%, #ffffff55 50%, ${shown.chipColor} 100%)`,
              }}
            />
            {!isUnlocked && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 bg-black/60 text-[#facc15] border border-[#facc15]/40">
                <Lock className="w-3 h-3" />
                <span>Vorschau</span>
              </span>
            )}
          </div>

          {/* Card Number & Holder */}
          <div className="relative z-10 space-y-1.5">
            <div className="font-mono text-sm tracking-[0.2em] text-white/90">
              •••• •••• •••• {digits}
            </div>
            <div className="flex items-end justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[9px] uppercase tracking-wider text-white/55">
                  Karteninhaber
                </div>
                <div className="text-xs font-bold text-white uppercase truncate">
                  {holderName || 'mich.io Mitglied'}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[9px] uppercase tracking-wider text-white/55">Stufe</div>
                <div className="text-[11px] font-black" style={{ color: shown.accentColor }}>
                  {shown.bonusLabel}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tier Info & Selector */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#66c0f4]">
              <CreditCard className="w-3.5 h-3.5" />
              <span>VIP-Bankkarte</span>
            </div>
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <span>{current.name}</span>
              <ShieldCheck className="w-5 h-5 text-[#beee11]" />
            </h2>
          </div>
          {previewTier && previewTier.id !== current.id && (
            <button
              type="button"
              onClick={() => setPreviewTier(null)}
              className="text-[11px] font-bold text-[#66c0f4] hover:underline cursor-pointer"
            >
              Zurück zu meiner Karte
            </button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#8f98a0]">
              {next
                ? `Noch ${remaining.toLocaleString('de-DE')} 🪙 im Tresor bis zur ${next.name}`
                : 'Höchste VIP-Stufe erreicht — Black Card Elite!'}
            </span>
            <span className="font-mono font-bold text-[#beee11]">{progressPct}%</span>
          </div>
          <div className="h-2.5 bg-[#0f1722] border border-[#2a475e] overflow-hidden">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                background: 'linear-gradient(90deg, #66c0f4 0%, #a4d007 100%)',
              }}
            />
          </div>
        </div>

        {/* All 5 Tiers */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {BANK_VIP_TIERS.map((tier) => {
            const unlocked = vaultBalance >= tier.minVault;
            const active = shown.id === tier.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setPreviewTier(tier)}
                className={`p-2 text-left border cursor-pointer transition-all ${
                  active
                    ? 'bg-[#2a475e] border-[#66c0f4]'
                    : 'bg-[#0f1722] border-[#2a475e] hover:border-[#66c0f4]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: tier.accentColor }}
                  />
                  {!unlocked && <Lock className="w-3 h-3 text-[#8f98a0]" />}
                </div>
                <div className="text-[11px] font-bold text-white mt-1 truncate">
                  {tier.name.replace(' Card', '')}
                </div>
                <div className="text-[9px] font-mono text-[#8f98a0]">
                  {tier.minVault === 0 ? 'Start' : `${(tier.minVault / 1000).toFixed(0)}k 🪙`}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
