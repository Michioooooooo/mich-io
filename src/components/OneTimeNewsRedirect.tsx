'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';

const REDIRECT_FLAG_KEY = 'mich_seen_news_redirect_2026_12_23_ui_v1';

export default function OneTimeNewsRedirect() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (pathname?.startsWith('/news') || pathname?.startsWith('/admin')) {
        localStorage.setItem(REDIRECT_FLAG_KEY, '1');
        return;
      }
      if (!localStorage.getItem(REDIRECT_FLAG_KEY)) {
        localStorage.setItem(REDIRECT_FLAG_KEY, '1');
        router.replace('/news');
      }
    } catch {}
  }, [pathname, router]);

  return null;
}
