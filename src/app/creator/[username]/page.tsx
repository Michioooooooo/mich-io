import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import GameCard from '@/components/GameCard';
import ProfileTrophyShowcase from '@/components/ProfileTrophyShowcase';
import CreatorHeaderIdentity from '@/components/CreatorHeaderIdentity';
import { Profile, Game } from '@/types/database';
import Link from 'next/link';
import {
  Globe,
  Share2,
  Code2,
  MessageSquare,
  Gamepad2,
  Settings,
  Sparkles,
  ShoppingBag,
  ArrowLeft,
} from 'lucide-react';

interface CreatorPageProps {
  params: Promise<{ username: string }>;
}

export default async function CreatorProfilePage({ params }: CreatorPageProps) {
  const { username } = await params;
  const decodedUsername = decodeURIComponent(username).toLowerCase();
  const supabase = await createClient();

  const { data: profile, error: profileErr } = await supabase
    .from('profiles')
    .select('*')
    .ilike('username', decodedUsername)
    .single();

  if (profileErr || !profile) {
    return notFound();
  }

  const typedProfile = profile as Profile;

  const { data: games } = await supabase
    .from('games')
    .select('*, creator:profiles(*), files:game_files(*)')
    .eq('creator_id', typedProfile.id)
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  const {
    data: { user: currentUser },
  } = await supabase.auth.getUser();
  const isOwner = currentUser?.id === typedProfile.id;

  const typedGames = (games || []) as Game[];

  const bgColor = typedProfile.theme_bg_color || '#0b0b12';
  const accentColor = typedProfile.theme_accent_color || '#fa5c5c';

  return (
    <div
      style={{ backgroundColor: bgColor }}
      className="min-h-screen text-zinc-100 transition-colors duration-300 pb-24"
    >
      {/* Banner Area */}
      <div className="relative w-full h-56 sm:h-72 bg-gradient-to-br from-[#181828] via-[#12121d] to-[#0e0e16] overflow-hidden border-b border-white/10">
        {typedProfile.banner_url ? (
          <img
            src={typedProfile.banner_url}
            alt={`${typedProfile.display_name || typedProfile.username} Banner`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center opacity-15">
            <Gamepad2 className="w-28 h-28 text-white" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b12] via-black/40 to-black/20" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 relative z-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-200 bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/15 px-3.5 py-1.5 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Zurück zur Startseite</span>
          </Link>
        </div>
      </div>

      {/* Main Bento Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-20 sm:-mt-24 relative z-10 space-y-6">
        {/* Profile Header Card */}
        <div className="bg-[#13131f]/90 backdrop-blur-xl border border-white/12 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <CreatorHeaderIdentity
              profile={typedProfile}
              isOwner={isOwner}
              accentColor={accentColor}
              gamesCount={typedGames.length}
            />

            {isOwner && (
              <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
                <Link
                  href="/dashboard/upload"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-[#fa5c5c] hover:bg-[#e04848] px-4 py-2.5 rounded-xl text-xs font-black text-white shadow-lg shadow-[#fa5c5c]/20 transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+ Spiel hochladen</span>
                </Link>
                <Link
                  href="/shop"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 px-4 py-2.5 rounded-xl text-xs font-extrabold text-amber-300 transition-all"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Shop</span>
                </Link>
                <Link
                  href="/dashboard/profile"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2.5 rounded-xl text-xs font-bold text-white transition-all"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Einstellungen</span>
                </Link>
              </div>
            )}
          </div>

          {/* Bio & Social Links Bento Row */}
          {(typedProfile.bio ||
            typedProfile.website ||
            typedProfile.twitter_url ||
            typedProfile.github_url ||
            typedProfile.discord_url) && (
            <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {typedProfile.bio && (
                <div className="lg:col-span-8">
                  <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                    {typedProfile.bio}
                  </p>
                </div>
              )}

              {(typedProfile.website ||
                typedProfile.twitter_url ||
                typedProfile.github_url ||
                typedProfile.discord_url) && (
                <div className={`${typedProfile.bio ? 'lg:col-span-4' : 'lg:col-span-12'} flex flex-wrap gap-2 lg:justify-end`}>
                  {typedProfile.website && (
                    <a
                      href={
                        typedProfile.website.startsWith('http')
                          ? typedProfile.website
                          : `https://${typedProfile.website}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                    >
                      <Globe className="w-3.5 h-3.5 text-[#fa5c5c]" />
                      <span>Website</span>
                    </a>
                  )}
                  {typedProfile.twitter_url && (
                    <a
                      href={typedProfile.twitter_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                    >
                      <Share2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>X / Twitter</span>
                    </a>
                  )}
                  {typedProfile.github_url && (
                    <a
                      href={typedProfile.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5 text-zinc-300" />
                      <span>GitHub</span>
                    </a>
                  )}
                  {typedProfile.discord_url && (
                    <a
                      href={typedProfile.discord_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Discord</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Gamer Trophy Showcase */}
        <ProfileTrophyShowcase accentColor={accentColor} isOwner={isOwner} />

        {/* Creator's Games Showcase */}
        <div className="bg-[#13131f]/80 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <h2 className="text-xl font-black text-white flex items-center gap-2.5">
              <Gamepad2 className="w-5 h-5" style={{ color: accentColor }} />
              <span>Spiele von {typedProfile.display_name || typedProfile.username}</span>
            </h2>
            <span className="text-xs font-bold text-zinc-300 bg-white/[0.05] border border-white/10 px-3 py-1 rounded-full">
              {typedGames.length} {typedGames.length === 1 ? 'Release' : 'Releases'}
            </span>
          </div>

          {typedGames.length === 0 ? (
            <div className="text-center py-14 bg-[#0e0e18]/60 border border-white/10 rounded-2xl">
              <Gamepad2 className="w-12 h-12 mx-auto text-zinc-600 mb-3" />
              <h3 className="text-base font-bold text-white">Noch keine Spiele veröffentlicht</h3>
              <p className="text-xs text-zinc-400 mt-1">
                {isOwner
                  ? 'Du hast noch kein Spiel hochgeladen. Starte jetzt im Entwickler-Studio!'
                  : 'Dieser Creator hat noch keine öffentlichen Spiele veröffentlicht.'}
              </p>
              {isOwner && (
                <Link
                  href="/dashboard/upload"
                  className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-[#fa5c5c] text-white text-xs font-bold shadow hover:bg-[#e04848] transition-colors"
                >
                  Erstes Spiel hochladen
                </Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {typedGames.map((game) => (
                <div key={game.id} className="flex flex-col gap-2">
                  <GameCard game={game} />
                  {isOwner && (
                    <Link
                      href={`/dashboard/edit/${game.id}`}
                      className="w-full text-center py-2 px-3 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-bold text-zinc-300 hover:text-white transition-all flex items-center justify-center gap-1.5"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#fa5c5c]" />
                      <span>Spiel bearbeiten & updaten</span>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
