'use client';

import { useEffect, useState } from 'react';
import MichOsDesktop from '@/components/MichOsDesktop';
import ClassicStoreClient from '@/components/ClassicStoreClient';

export default function HomePage() {
  const [inIframe, setInIframe] = useState(false);

  useEffect(() => {
    try {
      if (window.self !== window.top) {
        setInIframe(true);
      }
    } catch {
      setInIframe(true);
    }
  }, []);

  if (inIframe) {
    return <ClassicStoreClient />;
  }

  return <MichOsDesktop />;
}
