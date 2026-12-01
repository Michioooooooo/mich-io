'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, X, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Register Service Worker for PWA installability
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }

    // Check if already running in standalone app mode
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setDeferredPrompt(null);
      }
    } else {
      setShowHelpModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        title="mich.io als Desktop- oder Handy-App installieren"
        className="hidden sm:flex items-center gap-1.5 bg-[#20202d] hover:bg-[#28283a] border border-white/10 hover:border-[#fa5c5c]/50 text-zinc-200 hover:text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
      >
        <Smartphone className="w-3.5 h-3.5 text-[#fa5c5c]" />
        <span className="hidden lg:inline">App</span>
      </button>

      {mounted &&
        showHelpModal &&
        createPortal(
          <div
            onClick={() => setShowHelpModal(false)}
            className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md p-4 flex items-center justify-center animate-in fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#161622] border border-white/15 rounded-3xl p-6 text-white shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#fa5c5c]/20 border border-[#fa5c5c]/40 flex items-center justify-center text-[#fa5c5c]">
                    <Download className="w-4 h-4" />
                  </div>
                  <h3 className="font-black text-base">mich.io als App installieren</h3>
                </div>
                <button
                  onClick={() => setShowHelpModal(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-zinc-300 leading-relaxed">
                <p>
                  Du kannst <strong>mich.io</strong> direkt als eigene Desktop- oder Handy-App installieren:
                </p>
                <div className="bg-black/40 border border-white/10 rounded-2xl p-3.5 space-y-2">
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Chrome / Edge (PC):</strong> Klicke rechts in der Adressleiste auf das{' '}
                      <strong className="text-white">Installieren-Symbol (⊕ / Monitor)</strong> oder über das Menü{' '}
                      <em>„Speichern und teilen → mich.io installieren“</em>.
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>iPhone / Android:</strong> Tippe auf <em>Teilen</em> bzw. das Browser-Menü und wähle{' '}
                      <strong className="text-white">„Zum Home-Bildschirm“</strong>.
                    </span>
                  </p>
                </div>
              </div>

              <button
                onClick={() => setShowHelpModal(false)}
                className="w-full py-2.5 rounded-xl bg-[#fa5c5c] hover:bg-[#e04848] text-white font-bold text-xs cursor-pointer"
              >
                Alles klar!
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
