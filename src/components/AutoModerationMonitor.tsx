'use client';

import { useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import {
  AUTO_CHECK_INTERVAL_MS,
  fetchAutoModConfigFromSupabase,
  runAutoModerationScan,
  syncIgnoredViolationsFromSupabase,
} from '@/lib/rulesEngine';

export default function AutoModerationMonitor() {
  const runningRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    const executeCheck = async () => {
      if (cancelled || runningRef.current) return;
      const cfg = await fetchAutoModConfigFromSupabase(supabase);
      if (!cfg.enabled) return;

      runningRef.current = true;
      try {
        await syncIgnoredViolationsFromSupabase(supabase);
        let isAdmin = false;
        if (cfg.autoEnforceCritical) {
          try {
            const { data: authData } = await supabase.auth.getUser();
            const user = authData?.user;
            if (user) {
              const { data: prof } = await supabase
                .from('profiles')
                .select('username')
                .eq('id', user.id)
                .maybeSingle();
              const resolved = (
                prof?.username ||
                user.user_metadata?.username ||
                user.email?.split('@')[0] ||
                ''
              ).toLowerCase();
              isAdmin = resolved === 'timadmin';
            }
          } catch {}
        }

        await runAutoModerationScan(supabase, { allowAutoEnforce: isAdmin });
      } finally {
        runningRef.current = false;
      }
    };

    const initialTimer = setTimeout(executeCheck, 1500);
    const intervalId = setInterval(executeCheck, AUTO_CHECK_INTERVAL_MS);

    const handleManualTrigger = () => {
      executeCheck();
    };
    window.addEventListener('mich-auto-check-trigger', handleManualTrigger);

    return () => {
      cancelled = true;
      clearTimeout(initialTimer);
      clearInterval(intervalId);
      window.removeEventListener('mich-auto-check-trigger', handleManualTrigger);
    };
  }, []);

  return null;
}
