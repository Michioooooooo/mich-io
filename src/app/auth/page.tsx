'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import {
  Gamepad2,
  Lock,
  Mail,
  User,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Trophy,
  Sparkles,
  UploadCloud,
} from 'lucide-react';

export default function AuthPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignUp) {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username.toLowerCase().replace(/[^a-z0-9_]/g, '') || email.split('@')[0],
              display_name: username || email.split('@')[0],
            },
          },
        });
        if (signUpError) throw signUpError;
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw signInError;
      }

      router.push('/');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Fehler bei der Anmeldung.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Platform Showcase */}
        <div className="hidden lg:flex lg:col-span-6 rounded-3xl bg-gradient-to-br from-[#231538] via-[#141422] to-[#0f1c2e] border border-white/12 p-8 sm:p-10 flex-col justify-between shadow-2xl relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-64 h-64 bg-[#fa5c5c]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fa5c5c]/15 border border-[#fa5c5c]/30 text-[#ff8585] text-xs font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>mich.io Plattform</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight">
              Spielen, sammeln & eigene Indie-Games veröffentlichen
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Ein Account für alles: Browser-Spiele starten, Trophäen & MichCoins sammeln, im Adventskalender abräumen und im Entwickler-Studio eigene Projekte hochladen.
            </p>
          </div>

          <div className="space-y-3 pt-8 relative z-10">
            {[
              {
                icon: Gamepad2,
                color: 'text-[#fa5c5c]',
                title: 'Sofort im Browser spielen',
                desc: 'HTML5-Games & kostenlose Demos direkt testen.',
              },
              {
                icon: Trophy,
                color: 'text-amber-300',
                title: 'Trophäen, Level & MichCoins',
                desc: 'Verdiene Coins für Avatar-Rahmen, Glows & Titel.',
              },
              {
                icon: UploadCloud,
                color: 'text-sky-400',
                title: 'Eigenes Entwickler-Studio',
                desc: 'Spiele, Builds, Demos & DLCs in Minuten veröffentlichen.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-black/30 border border-white/10"
                >
                  <Icon className={`w-5 h-5 ${item.color} shrink-0 mt-0.5`} />
                  <div>
                    <div className="text-xs font-black text-white">{item.title}</div>
                    <div className="text-[11px] text-zinc-400">{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="lg:col-span-6 rounded-3xl bg-[#141422]/95 border border-white/12 p-7 sm:p-10 shadow-2xl flex flex-col justify-center">
          <div className="flex items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#fa5c5c]/15 border border-[#fa5c5c]/30 text-[#fa5c5c] flex items-center justify-center">
                <Gamepad2 className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-black text-white">
                  {isSignUp ? 'Account erstellen' : 'Willkommen zurück'}
                </h1>
                <p className="text-xs text-zinc-400">
                  {isSignUp ? 'Kostenlos bei mich.io registrieren' : 'Melde dich in deinem Konto an'}
                </p>
              </div>
            </div>
          </div>

          {/* Mode Toggle Pills */}
          <div className="grid grid-cols-2 gap-1.5 bg-black/40 border border-white/10 rounded-xl p-1 mb-6">
            <button
              type="button"
              onClick={() => setIsSignUp(false)}
              className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                !isSignUp ? 'bg-white/12 text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Anmelden
            </button>
            <button
              type="button"
              onClick={() => setIsSignUp(true)}
              className={`py-2 rounded-lg text-xs font-black transition-all cursor-pointer ${
                isSignUp ? 'bg-[#fa5c5c] text-white shadow' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Registrieren
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {isSignUp && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Benutzername
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="z. B. pixeldev"
                    className="w-full bg-[#0e0e18] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                E-Mail-Adresse
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-[#0e0e18] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Passwort
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#0e0e18] border border-white/10 rounded-xl pl-10 pr-10 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-[#fa5c5c] hover:bg-[#e54b4b] text-white py-3 rounded-xl text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-[#fa5c5c]/25 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span>Wird geladen...</span>
              ) : (
                <>
                  <span>{isSignUp ? 'Kostenlosen Account erstellen' : 'Jetzt anmelden'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
