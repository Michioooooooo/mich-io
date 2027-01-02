import Link from 'next/link';
import { Gamepad2, ShoppingBag, Crown, UploadCloud, Sparkles, Newspaper, Gift, ShieldCheck, Users } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-[#2a475e] bg-[#171a21] text-[#8f98a0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-gradient-to-br from-[#2a475e] to-[#1b2838] border border-[#66c0f4]/50 flex items-center justify-center text-[#66c0f4]">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <span className="font-black text-xl text-white tracking-tight uppercase">
                mich<span className="text-[#66c0f4]">.io</span>
              </span>
            </Link>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Dein unabhängiger Indie-Game-Marktplatz für HTML5-Browsergames, Downloads, kostenlose Demos, DLCs und Creator-Pages.
            </p>
          </div>

          {/* Entdecken */}
          <div className="space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-white">
              Entdecken
            </div>
            <ul className="space-y-2 text-xs font-semibold">
              <li>
                <Link href="/" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#fa5c5c]" />
                  <span>Alle Spiele</span>
                </Link>
              </li>
              <li>
                <Link href="/?filter=web" className="hover:text-white transition-colors">
                  Browser-Spiele (HTML5)
                </Link>
              </li>
              <li>
                <Link href="/?filter=verified" className="hover:text-white transition-colors">
                  Verifizierte Spiele
                </Link>
              </li>
              <li>
                <Link href="/news" className="hover:text-amber-300 transition-colors inline-flex items-center gap-1.5">
                  <Newspaper className="w-3.5 h-3.5 text-cyan-400" />
                  <span>News &amp; Roadmap</span>
                </Link>
              </li>
              <li>
                <Link href="/rules" className="hover:text-emerald-300 transition-colors inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Regelwerk &amp; 30s-Check</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Creator & Studio */}
          <div className="space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-white">
              Creator &amp; Studio
            </div>
            <ul className="space-y-2 text-xs font-semibold">
              <li>
                <Link href="/dashboard/upload" className="hover:text-white transition-colors inline-flex items-center gap-1.5">
                  <UploadCloud className="w-3.5 h-3.5 text-sky-400" />
                  <span>Entwickler-Studio</span>
                </Link>
              </li>
              <li>
                <Link href="/assets" className="hover:text-indigo-300 transition-colors inline-flex items-center gap-1.5">
                  <span>🧩</span>
                  <span>Asset- &amp; Template-Marktplatz</span>
                </Link>
              </li>
              <li>
                <Link href="/dashboard/profile" className="hover:text-white transition-colors">
                  Profil &amp; Design
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-white transition-colors">
                  Anmelden / Registrieren
                </Link>
              </li>
            </ul>
          </div>

          {/* Events & Extras */}
          <div className="space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-white">
              Events &amp; Extras
            </div>
            <ul className="space-y-2 text-xs font-semibold">
              <li>
                <Link href="/jams" className="hover:text-purple-300 transition-colors inline-flex items-center gap-1.5">
                  <span>🎪</span>
                  <span>Game Jams</span>
                </Link>
              </li>
              <li>
                <Link href="/pass" className="hover:text-amber-300 transition-colors inline-flex items-center gap-1.5">
                  <span>🏅</span>
                  <span>Season 1 Pass</span>
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-amber-300 transition-colors inline-flex items-center gap-1.5">
                  <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
                  <span>MichCoins Shop</span>
                </Link>
              </li>
              <li>
                <Link href="/premium" className="hover:text-amber-300 transition-colors inline-flex items-center gap-1.5">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  <span>mich.io PRO</span>
                </Link>
              </li>
              <li>
                <Link href="/friends" className="hover:text-sky-300 transition-colors inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-400" />
                  <span>Freunde &amp; Live-Aktivität</span>
                </Link>
              </li>
              <li>
                <Link href="/gift" className="hover:text-pink-300 transition-colors inline-flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 text-pink-400" />
                  <span>Direkt-Geschenke &amp; Codes</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500">
          <span>© {new Date().getFullYear()} mich.io — Built for indie creators &amp; players.</span>
          <span>Powered by Next.js, Supabase &amp; GitHub Pages</span>
        </div>
      </div>
    </footer>
  );
}
