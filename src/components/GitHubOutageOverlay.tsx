'use client';

import { useEffect, useState } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

export const GITHUB_OUTAGE_SIMULATION_ENABLED = false;

export default function GitHubOutageOverlay() {
  const [retrying, setRetrying] = useState(false);
  const [lastChecked, setLastChecked] = useState<string>('');

  useEffect(() => {
    document.title = '503 Service Unavailable · GitHub Pages';
    setLastChecked(new Date().toLocaleTimeString('de-DE'));
  }, []);

  const handleRetry = () => {
    setRetrying(true);
    setTimeout(() => {
      window.location.reload();
    }, 650);
  };

  return (
    <div className="fixed inset-0 z-[99999] bg-[#0d1117] text-[#e6edf3] overflow-y-auto flex flex-col items-center justify-center p-6 font-sans">
      <div className="max-w-xl w-full space-y-6">
        {/* Authentic GitHub Header Mark */}
        <div className="flex flex-col items-center text-center space-y-4">
          <svg
            height="54"
            viewBox="0 0 16 16"
            width="54"
            aria-hidden="true"
            className="fill-[#8b949e]"
          >
            <path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z" />
          </svg>

          <div className="space-y-1.5">
            <div className="text-6xl font-black tracking-tight text-[#f0f6fc]">503</div>
            <h1 className="text-xl sm:text-2xl font-semibold text-[#f0f6fc]">
              GitHub Pages is currently unavailable
            </h1>
            <p className="text-sm text-[#8b949e] max-w-md mx-auto leading-relaxed">
              This site (<code className="text-[#c9d1d9]">michioooooooo.github.io</code>) could not be reached due to a temporary GitHub Pages &amp; Edge CDN outage.
            </p>
          </div>
        </div>

        {/* Incident Box */}
        <div className="rounded-xl bg-[#161b22] border border-[#30363d] p-5 space-y-4 shadow-xl">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#f85149] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#f0f6fc]">
                Active Incident: GitHub Pages Origin Unreachable
              </div>
              <p className="text-xs text-[#8b949e] leading-relaxed">
                Investigating elevated HTTP 502/503 errors and DNS propagation failures across GitHub Pages deployments. Static content delivery is temporarily offline.
              </p>
            </div>
          </div>

          <div className="border-t border-[#30363d] pt-3 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#8b949e]">GitHub Pages Origin</span>
              <span className="font-mono font-semibold text-[#f85149]">● Major Outage</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8b949e]">Edge CDN (eu-central)</span>
              <span className="font-mono font-semibold text-[#d29922]">● Degraded Performance</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8b949e]">Build &amp; Deployment Pipeline</span>
              <span className="font-mono font-semibold text-[#f85149]">● Unavailable</span>
            </div>
          </div>

          <div className="rounded-lg bg-[#0d1117] border border-[#30363d] px-3.5 py-2.5 font-mono text-[11px] text-[#8b949e] space-y-1">
            <div>Error Code: ERR_GH_PAGES_503_ORIGIN_TIMEOUT</div>
            <div>Region: fra-edge-04 · Incident: GH-INC-2026-1221</div>
            {lastChecked && <div>Last checked: {lastChecked}</div>}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRetry}
            disabled={retrying}
            className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#21262d] hover:bg-[#30363d] border border-[#30363d] text-xs font-semibold text-[#f0f6fc] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} />
            <span>{retrying ? 'Connecting...' : 'Retry connection'}</span>
          </button>
          <a
            href="https://www.githubstatus.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-semibold text-[#58a6ff] hover:underline"
          >
            GitHub System Status →
          </a>
        </div>
      </div>
    </div>
  );
}
