import Link from 'next/link';
import { Gamepad2, ShoppingBag, Crown, UploadCloud, Sparkles, Newspaper } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[#090910] text-zinc-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          {/* Brand */}
          <div className="space-y-2 max-w-sm">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#fa5c5c] to-[#ff857a] flex items-center justify-center text-white shadow-md shadow-[#fa5c5c]/25">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <span className="font-black text-lg text-white tracking-tight">
                mich<span className="text-[#fa5c5c]">.io</span>
              </span>
            </Link>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Dein unabhängiger Indie-Game-Marktplatz für Browser-HTML5-Spiele, Downloads, Trophäen, Alpha-Keys und Creator-Pages.
            </p>
          </div>

          {/* Quick Links */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-5 text-xs font-semibold">
            <Link href="/" className="hover:text-white transition-colors flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#fa5c5c]" />
              <span>Entdecken</span>
            </Link>
            <Link href="/advent" className="hover:text-red-300 transition-colors flex items-center gap-1.5">
              <span>🎄</span>
              <span>Adventskalender</span>
            </Link>
            <Link href="/news" className="hover:text-amber-300 transition-colors flex items-center gap-1.5">
              <Newspaper className="w-3.5 h-3.5 text-cyan-400" />
              <span>News</span>
            </Link>
            <Link href="/shop" className="hover:text-amber-300 transition-colors flex items-center gap-1.5">
              <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
              <span>MichCoins Shop</span>
            </Link>
            <Link href="/premium" className="hover:text-amber-300 transition-colors flex items-center gap-1.5">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>mich.io PRO</span>
            </Link>
            <Link href="/dashboard/upload" className="hover:text-white transition-colors flex items-center gap-1.5">
              <UploadCloud className="w-3.5 h-3.5 text-sky-400" />
              <span>Spiel hochladen</span>
            </Link>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-zinc-500">
          <span>© {new Date().getFullYear()} mich.io — Built for indie creators & players.</span>
          <span>Powered by Next.js, Supabase & Stripe</span>
        </div>
      </div>
    </footer>
  );
}
