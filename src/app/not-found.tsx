'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import GameSlugClient from '@/components/GameSlugClient';
import CreatorProfileClient from '@/components/CreatorProfileClient';
import EditGameClient from '@/components/EditGameClient';
import { ArrowLeft, Gamepad2 } from 'lucide-react';

export default function NotFoundPage() {
  const [routeMatch, setRouteMatch] = useState<
    | { type: 'loading' }
    | { type: 'game'; slug: string }
    | { type: 'creator'; username: string }
    | { type: 'edit'; id: string }
    | { type: 'not-found' }
  >({ type: 'loading' });

  useEffect(() => {
    const rawPath = window.location.pathname || '/';
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/mich-io';
    const stripped = rawPath.startsWith(basePath)
      ? rawPath.slice(basePath.length) || '/'
      : rawPath;
    const clean = stripped.replace(/\/+$/, '') || '/';

    const gameMatch = clean.match(/^\/games\/([^/]+)$/);
    if (gameMatch) {
      setRouteMatch({ type: 'game', slug: decodeURIComponent(gameMatch[1]) });
      return;
    }

    const creatorMatch = clean.match(/^\/creator\/([^/]+)$/);
    if (creatorMatch) {
      setRouteMatch({ type: 'creator', username: decodeURIComponent(creatorMatch[1]) });
      return;
    }

    const editMatch = clean.match(/^\/dashboard\/edit\/([^/]+)$/);
    if (editMatch) {
      setRouteMatch({ type: 'edit', id: decodeURIComponent(editMatch[1]) });
      return;
    }

    setRouteMatch({ type: 'not-found' });
  }, []);

  if (routeMatch.type === 'loading') {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center text-zinc-400 text-sm">
        Lade Seite...
      </div>
    );
  }

  if (routeMatch.type === 'game') {
    return <GameSlugClient slug={routeMatch.slug} />;
  }

  if (routeMatch.type === 'creator') {
    return <CreatorProfileClient username={routeMatch.username} />;
  }

  if (routeMatch.type === 'edit') {
    return <EditGameClient idOverride={routeMatch.id} />;
  }

  return (
    <div className="max-w-xl mx-auto my-20 p-8 rounded-3xl bg-[#141422] border border-white/10 text-center space-y-4">
      <Gamepad2 className="w-12 h-12 text-[#fa5c5c] mx-auto" />
      <h1 className="text-3xl font-black text-white">404 — Seite nicht gefunden</h1>
      <p className="text-sm text-zinc-400">
        Diese Seite existiert leider nicht oder wurde verschoben.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fa5c5c] hover:bg-[#e54b4b] text-white text-xs font-bold"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Zurück zur Startseite</span>
      </Link>
    </div>
  );
}
