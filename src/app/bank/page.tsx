'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { getCoinsBalance } from '@/lib/coinsStore';
import { isPremiumUser } from '@/lib/premiumStore';
import MichBankVipCard from '@/components/MichBankVipCard';
import MichCoinsWheel from '@/components/MichCoinsWheel';
import {
  BANK_BASE_WEEKLY_RATE,
  BANK_FLASH_END_ISO,
  BANK_PRO_WEEKLY_RATE,
  BANK_VIP_TIERS,
  BankState,
  PublicBankCardRecord,
  calculateAccruedInterest,
  claimBankInterest,
  claimIncomingTransfers,
  depositToBank,
  fetchAllPublicBankCards,
  getBankState,
  isBankFlashPromoActive,
  sendInstantTransfer,
  syncPublicBankCard,
  withdrawFromBank,
} from '@/lib/bankStore';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  Landmark,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

export default function BankPage() {
  const [bank, setBank] = useState<BankState>(() => getBankState());
  const [wallet, setWallet] = useState(0);
  const [isPro, setIsPro] = useState(false);
  const [holderName, setHolderName] = useState('mich.io Mitglied');
  const [holderId, setHolderId] = useState<string | null>(null);
  const [holderUsername, setHolderUsername] = useState<string | null>(null);
  const [publicCards, setPublicCards] = useState<PublicBankCardRecord[]>([]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [amountInput, setAmountInput] = useState('1000');
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('250');
  const [transferNote, setTransferNote] = useState('');
  const [sendingTransfer, setSendingTransfer] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const sync = () => {
      setBank(getBankState());
      setWallet(getCoinsBalance());
      setIsPro(isPremiumUser());
    };
    sync();
    try {
      const sb = createClient();
      fetchAllPublicBankCards(sb).then(setPublicCards);
      sb.auth.getUser().then(({ data }) => {
        const u = data?.user;
        if (u) {
          const disp =
            u.user_metadata?.display_name ||
            u.user_metadata?.username ||
            u.email?.split('@')[0] ||
            'mich.io Mitglied';
          setHolderId(u.id);
          setHolderUsername(disp);
          setHolderName(disp);
          syncPublicBankCard(sb, u.id, disp, getBankState().vaultBalance).then(() => {
            fetchAllPublicBankCards(sb).then(setPublicCards);
          });
          claimIncomingTransfers(sb, disp).then((res) => {
            if (res.claimedCount > 0) {
              setBank(res.state);
              setWallet(getCoinsBalance());
              notify(
                'ok',
                `📥 +${res.totalCoins.toLocaleString('de-DE')} 🪙 aus ${res.claimedCount} Überweisung(en) erhalten!`
              );
            }
          });
        }
      });
    } catch {}
    window.addEventListener('mich-bank-updated', sync);
    window.addEventListener('mich-coins-updated', sync);
    window.addEventListener('mich-premium-updated', sync);
    const tick = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => {
      window.removeEventListener('mich-bank-updated', sync);
      window.removeEventListener('mich-coins-updated', sync);
      window.removeEventListener('mich-premium-updated', sync);
      window.clearInterval(tick);
    };
  }, []);

  const accrued = calculateAccruedInterest(bank, nowMs);
  const weeklyPct = Math.round(accrued.rate * 100);
  const projectedWeekly = Math.floor(bank.vaultBalance * accrued.rate);
  const flashActive = isBankFlashPromoActive(nowMs);
  const flashRemainingMs = Math.max(0, new Date(BANK_FLASH_END_ISO).getTime() - nowMs);
  const flashMins = Math.floor(flashRemainingMs / 60000);
  const flashSecs = Math.floor((flashRemainingMs % 60000) / 1000);
  const flashTimerText = `${String(flashMins).padStart(2, '0')}:${String(flashSecs).padStart(2, '0')}`;

  const refreshPublicCard = (vaultBalance: number) => {
    if (!holderId || !holderUsername) return;
    try {
      const sb = createClient();
      syncPublicBankCard(sb, holderId, holderUsername, vaultBalance).then(() => {
        fetchAllPublicBankCards(sb).then(setPublicCards);
      });
    } catch {}
  };

  const handleDeposit = () => {
    const res = depositToBank(Number(amountInput));
    setBank(res.state);
    setWallet(getCoinsBalance());
    if (res.ok) {
      refreshPublicCard(res.state.vaultBalance);
      notify('ok', `🏦 ${Number(amountInput).toLocaleString('de-DE')} 🪙 eingezahlt!`);
    } else notify('err', res.error || 'Einzahlung fehlgeschlagen.');
  };

  const handleWithdraw = () => {
    const res = withdrawFromBank(Number(amountInput));
    setBank(res.state);
    setWallet(getCoinsBalance());
    if (res.ok) {
      refreshPublicCard(res.state.vaultBalance);
      notify('ok', `💸 ${Number(amountInput).toLocaleString('de-DE')} 🪙 ausgezahlt!`);
    } else notify('err', res.error || 'Auszahlung fehlgeschlagen.');
  };

  const handleSendTransfer = async () => {
    setSendingTransfer(true);
    try {
      const sb = createClient();
      const res = await sendInstantTransfer(sb, {
        fromUsername: holderUsername || holderName || 'mich.io User',
        fromProfileId: holderId || undefined,
        toUsername: transferTo,
        amount: Number(transferAmount),
        note: transferNote,
      });
      setBank(res.state);
      setWallet(getCoinsBalance());
      if (res.ok && res.transfer) {
        setTransferTo('');
        setTransferNote('');
        notify(
          'ok',
          `💸 ${res.transfer.amount.toLocaleString('de-DE')} 🪙 an @${res.transfer.toUsername} überwiesen!`
        );
      } else {
        notify('err', res.error || 'Überweisung fehlgeschlagen.');
      }
    } finally {
      setSendingTransfer(false);
    }
  };

  const handleClaimInterest = () => {
    const res = claimBankInterest();
    setBank(res.state);
    if (res.ok) {
      refreshPublicCard(res.state.vaultBalance);
      notify('ok', `✨ +${res.earned.toLocaleString('de-DE')} 🪙 Zinsen in den Tresor gutgeschrieben!`);
    } else {
      notify('err', res.error || 'Noch keine Zinsen verfügbar.');
    }
  };

  return (
    <div className="min-h-screen text-[#c7d5e0] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 border text-sm font-bold shadow-2xl ${
              toast.type === 'ok'
                ? 'bg-[#16202d] text-[#beee11] border-[#a4d007]'
                : 'bg-[#16202d] text-rose-300 border-rose-400'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Header */}
        <header className="bg-gradient-to-r from-[#16202d] via-[#1b2838] to-[#2a475e] border border-[#2a475e] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#66c0f4]">
              <Landmark className="w-4 h-4" />
              <span>mich.io Sparkonto &amp; Tresor</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white">
              MichCoins-Bank &amp; Zinsen
            </h1>
            <p className="text-sm text-[#c7d5e0]/85 max-w-2xl">
              Parke deine MichCoins sicher im Tresor und kassiere automatisch{' '}
              <strong className="text-[#beee11]">+{weeklyPct} % Zinsen pro Woche</strong> (Basis:{' '}
              {Math.round(BANK_BASE_WEEKLY_RATE * 100)} %, PRO:{' '}
              {Math.round(BANK_PRO_WEEKLY_RATE * 100)} %).
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <a
              href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/games/michbank-tycoon/index.html`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#5c7e10] text-white text-xs font-black uppercase"
            >
              <span>🎮</span>
              <span>Bank Tycoon spielen</span>
            </a>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2a475e] text-white text-xs font-bold uppercase"
            >
              <Coins className="w-4 h-4" />
              <span>Zum Shop</span>
            </Link>
          </div>
        </header>

        {/* 60-Minute 300% Flash Promo Banner */}
        {flashActive && (
          <div className="bg-gradient-to-r from-[#2e400a] via-[#1f3425] to-[#16202d] border border-[#beee11] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="space-y-0.5">
              <div className="text-[10px] font-black uppercase tracking-widest text-[#beee11]">
                ⚡ 60-MINUTEN-FLASH · NUR BIS 20:04 UHR
              </div>
              <div className="text-sm sm:text-base font-black text-white">
                +300 % Zinsen / Woche aktiv! Danach automatisch wieder +3 % (PRO: +5 %).
              </div>
            </div>
            <div className="font-mono text-2xl font-black text-[#beee11] tabular-nums">
              {flashTimerText}
            </div>
          </div>
        )}

        {/* VIP Bank Card */}
        <MichBankVipCard
          vaultBalance={bank.vaultBalance}
          holderName={holderName}
          weeklyPct={weeklyPct}
        />

        {/* Daily Free MichCoins Wheel */}
        <MichCoinsWheel
          vaultBalance={bank.vaultBalance}
          onWon={(label) => {
            setWallet(getCoinsBalance());
            notify('ok', `🎰 Glücksrad-Gewinn: ${label}!`);
          }}
        />

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#16202d] border border-[#2a475e] p-4 space-y-1">
            <div className="text-[10px] font-bold uppercase text-[#8f98a0]">Tresor-Guthaben</div>
            <div className="font-mono text-2xl font-black text-[#beee11] tabular-nums">
              {bank.vaultBalance.toLocaleString('de-DE')} 🪙
            </div>
          </div>
          <div className="bg-[#16202d] border border-[#2a475e] p-4 space-y-1">
            <div className="text-[10px] font-bold uppercase text-[#8f98a0]">Wallet verfügbar</div>
            <div className="font-mono text-2xl font-black text-white tabular-nums">
              {wallet.toLocaleString('de-DE')} 🪙
            </div>
          </div>
          <div className="bg-[#16202d] border border-[#2a475e] p-4 space-y-1">
            <div className="text-[10px] font-bold uppercase text-[#8f98a0]">Zinssatz / Woche</div>
            <div className="font-mono text-2xl font-black text-[#66c0f4] flex items-center gap-1.5">
              <TrendingUp className="w-5 h-5" />
              <span>+{weeklyPct} %</span>
            </div>
            <div className="text-[10px] text-[#8f98a0]">
              {isPro ? 'PRO-Bonus aktiv!' : `PRO bringt +${Math.round(BANK_PRO_WEEKLY_RATE * 100)} %`}
            </div>
          </div>
          <div className="bg-[#16202d] border border-[#a4d007]/50 p-4 space-y-1">
            <div className="text-[10px] font-bold uppercase text-[#beee11]">Laufende Zinsen</div>
            <div className="font-mono text-2xl font-black text-[#beee11] tabular-nums">
              +{accrued.exact.toFixed(4)}
            </div>
            <div className="text-[10px] text-[#8f98a0]">
              Pro Woche: +{projectedWeekly.toLocaleString('de-DE')} 🪙
            </div>
          </div>
        </div>

        {/* Actions Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <section className="lg:col-span-2 bg-[#16202d] border border-[#2a475e] p-6 space-y-4">
            <h2 className="text-base font-black uppercase text-white">Ein- &amp; Auszahlung</h2>
            <div className="space-y-2">
              <label className="block text-[10px] font-bold uppercase text-[#8f98a0]">
                Betrag in MichCoins
              </label>
              <input
                type="number"
                min={1}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-3.5 py-2.5 text-lg font-mono font-bold"
              />
              <div className="flex flex-wrap gap-1.5">
                {[100, 1000, 10000, 50000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmountInput(String(v))}
                    className="px-2.5 py-1 bg-[#101822] border border-[#2a475e] text-[11px] font-bold text-[#c7d5e0] hover:border-[#66c0f4] cursor-pointer"
                  >
                    {v.toLocaleString('de-DE')}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAmountInput(String(wallet))}
                  className="px-2.5 py-1 bg-[#101822] border border-[#2a475e] text-[11px] font-bold text-[#66c0f4] cursor-pointer"
                >
                  MAX Wallet
                </button>
                <button
                  type="button"
                  onClick={() => setAmountInput(String(bank.vaultBalance))}
                  className="px-2.5 py-1 bg-[#101822] border border-[#2a475e] text-[11px] font-bold text-[#beee11] cursor-pointer"
                >
                  MAX Tresor
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={handleDeposit}
                className="inline-flex items-center justify-center gap-2 py-3 bg-[#5c7e10] text-white text-xs font-black uppercase cursor-pointer"
              >
                <ArrowDownLeft className="w-4 h-4" />
                <span>In Tresor einzahlen</span>
              </button>
              <button
                type="button"
                onClick={handleWithdraw}
                className="inline-flex items-center justify-center gap-2 py-3 bg-[#2a475e] text-white text-xs font-black uppercase cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
                <span>Ins Wallet auszahlen</span>
              </button>
            </div>
          </section>

          {/* Interest Claim Box */}
          <section className="bg-[#16202d] border border-[#a4d007]/50 p-6 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-black uppercase text-[#beee11] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Zins-Auszahlung</span>
              </div>
              <p className="text-xs text-[#c7d5e0]/85 leading-relaxed">
                Deine Zinsen wachsen jede Sekunde live mit. Sobald mindestens{' '}
                <strong className="text-white">1 🪙</strong> angefallen ist, kannst du sie direkt
                gutschreiben lassen (Zinseszins!).
              </p>
              <div className="bg-[#0f1722] border border-[#2a475e] p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#8f98a0]">Abholbar jetzt:</span>
                  <strong className="font-mono text-[#beee11]">
                    +{accrued.claimable.toLocaleString('de-DE')} 🪙
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#8f98a0]">Gesamt verdient:</span>
                  <strong className="font-mono text-white">
                    +{bank.totalInterestEarned.toLocaleString('de-DE')} 🪙
                  </strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={accrued.claimable < 1}
              onClick={handleClaimInterest}
              className="w-full py-3 bg-[#5c7e10] disabled:opacity-40 text-white text-xs font-black uppercase cursor-pointer"
            >
              Zinsen abholen (+{accrued.claimable.toLocaleString('de-DE')} 🪙)
            </button>
          </section>
        </div>

        {/* Instant Transfer (Sofort-Überweisung) */}
        <section className="bg-[#16202d] border border-[#2a475e] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-black uppercase text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-[#66c0f4]" />
                <span>💸 Sofort-Überweisung an @Username</span>
              </h2>
              <p className="text-xs text-[#8f98a0] mt-0.5">
                Schicke MichCoins direkt aus deinem Wallet an einen anderen Spieler – wird ihm
                automatisch beim nächsten /bank-Besuch gutgeschrieben!
              </p>
            </div>
            <span className="text-[10px] font-bold uppercase text-[#beee11] bg-[#0f1722] border border-[#2a475e] px-2.5 py-1">
              Gebühr: 0 %
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                Empfänger (@Username)
              </label>
              <input
                type="text"
                value={transferTo}
                onChange={(e) => setTransferTo(e.target.value)}
                placeholder="@Name"
                className="w-full px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                Betrag (Wallet)
              </label>
              <input
                type="number"
                min={1}
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                Nachricht (optional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={transferNote}
                onChange={(e) => setTransferNote(e.target.value)}
                placeholder="z. B. Danke für den Skin!"
                className="w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          {publicCards.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase text-[#8f98a0] mr-1">
                Schnellauswahl:
              </span>
              {publicCards
                .filter((p) => p.profileId !== holderId)
                .slice(0, 8)
                .map((p) => (
                  <button
                    key={p.profileId}
                    type="button"
                    onClick={() => setTransferTo(`@${p.username}`)}
                    className="px-2 py-0.5 bg-[#0f1722] border border-[#2a475e] hover:border-[#66c0f4] text-[11px] font-bold text-[#66c0f4] cursor-pointer"
                  >
                    @{p.username}
                  </button>
                ))}
            </div>
          )}

          <button
            type="button"
            disabled={sendingTransfer}
            onClick={handleSendTransfer}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#5c7e10] disabled:opacity-40 text-white text-xs font-black uppercase cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{sendingTransfer ? 'Überweise...' : 'Jetzt überweisen'}</span>
          </button>
        </section>

        {/* Public VIP Card Holders Leaderboard */}
        <section className="bg-[#16202d] border border-[#2a475e] p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-black uppercase text-white">
              💳 Wer hat welche Bankkarte? ({publicCards.length})
            </h2>
            <span className="text-[10px] font-bold uppercase text-[#66c0f4]">
              Live · Global synchronisiert
            </span>
          </div>
          {publicCards.length === 0 ? (
            <div className="text-xs text-[#8f98a0] py-6 text-center bg-[#0f1722] border border-[#2a475e]">
              Noch keine Karten sichtbar — melde dich an und besuche /bank, um deine Karte zu zeigen!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {publicCards.map((rec, idx) => {
                const tier =
                  BANK_VIP_TIERS.find((t) => t.id === rec.tierId) || BANK_VIP_TIERS[0];
                return (
                  <Link
                    key={rec.profileId}
                    href={`/creator/${encodeURIComponent(rec.username.toLowerCase())}`}
                    className={`p-3 border ${tier.borderClass} flex items-center justify-between gap-3 hover:brightness-110 transition-all`}
                    style={{ background: tier.cardGradient }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-white/70">
                          #{idx + 1}
                        </span>
                        <span className="text-sm font-black text-white truncate">
                          @{rec.username}
                        </span>
                      </div>
                      <div
                        className="text-[10px] font-bold uppercase tracking-wider mt-0.5"
                        style={{ color: tier.accentColor }}
                      >
                        {tier.name}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-black text-white/90 shrink-0">
                      {rec.vaultBalance.toLocaleString('de-DE')} 🪙
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Transaction Log (Kontoauszug) */}
        <section className="bg-[#16202d] border border-[#2a475e] p-6 space-y-3">
          <h2 className="text-base font-black uppercase text-white">
            📜 Bank-Kontoauszug ({bank.transactions.length})
          </h2>
          {bank.transactions.length === 0 ? (
            <div className="text-xs text-[#8f98a0] py-6 text-center bg-[#0f1722] border border-[#2a475e]">
              Noch keine Buchungen — zahle deine ersten MichCoins in den Tresor ein!
            </div>
          ) : (
            <div className="space-y-1.5">
              {bank.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0f1722] border border-[#2a475e] text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">
                      {tx.type === 'deposit'
                        ? '⬇️ '
                        : tx.type === 'withdraw'
                        ? '⬆️ '
                        : tx.type === 'transfer_out'
                        ? '📤 '
                        : tx.type === 'transfer_in'
                        ? '📥 '
                        : '✨ '}
                      {tx.note}
                    </div>
                    <div className="text-[10px] text-[#8f98a0]">
                      {new Date(tx.createdAt).toLocaleString('de-DE')} · Stand danach:{' '}
                      {tx.balanceAfter.toLocaleString('de-DE')} 🪙
                    </div>
                  </div>
                  <div
                    className={`font-mono font-black shrink-0 ${
                      tx.type === 'withdraw' || tx.type === 'transfer_out'
                        ? 'text-rose-300'
                        : 'text-[#beee11]'
                    }`}
                  >
                    {tx.type === 'withdraw' || tx.type === 'transfer_out' ? '-' : '+'}
                    {tx.amount.toLocaleString('de-DE')} 🪙
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
