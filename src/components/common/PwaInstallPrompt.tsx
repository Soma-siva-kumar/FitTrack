import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'fittrack_pwa_install_dismissed_until';
const DISMISS_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIOSSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua);
  const isWebKit = /WebKit/.test(ua);
  const isOtherBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/.test(ua);
  return isIOS && isWebKit && !isOtherBrowser;
}

function isDismissedRecently(): boolean {
  try {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    return Date.now() < Number(raw);
  } catch {
    return false;
  }
}

export const PwaInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosTip, setShowIosTip] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    if (isStandaloneMode()) {
      setInstalled(true);
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      if (isDismissedRecently()) return;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setShowIosTip(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    if (isIOSSafari() && !isDismissedRecently()) {
      const timer = window.setTimeout(() => setShowIosTip(true), 2500);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.removeEventListener('appinstalled', handleAppInstalled);
      };
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DURATION_MS));
    } catch {
      // ignore storage errors
    }
    setDeferredPrompt(null);
    setShowIosTip(false);
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstalled(true);
    }
    setDeferredPrompt(null);
  };

  if (installed || (!deferredPrompt && !showIosTip)) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-40 max-w-xs w-[calc(100vw-2rem)] sm:w-80 rounded-2xl bg-charcoal-900/95 backdrop-blur-xl border border-emerald-500/45 shadow-2xl p-3.5 animate-modal-in">
      <div className="flex items-start gap-3">
        <img
          src="/icons/icon-192.png"
          alt="FitTrack app icon"
          className="w-10 h-10 rounded-xl flex-shrink-0 border border-emerald-500/30"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-extrabold text-white">Install FitTrack App</p>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss install prompt"
              className="text-slate-400 hover:text-white p-0.5 -mt-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {deferredPrompt ? (
            <>
              <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                Add FitTrack to your home screen for quick offline access & reminders.
              </p>
              <div className="flex items-center gap-2 mt-2.5">
                <button
                  type="button"
                  onClick={handleInstall}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-charcoal-950 text-[11px] font-black flex items-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install</span>
                </button>
                <button
                  type="button"
                  onClick={dismiss}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white transition"
                >
                  Not now
                </button>
              </div>
            </>
          ) : (
            <p className="text-[11px] text-slate-300 mt-1 leading-snug flex items-center flex-wrap gap-1">
              <span>Tap</span>
              <Share className="w-3.5 h-3.5 text-emerald-400 inline" />
              <span className="font-semibold text-white">Share</span>
              <span>→</span>
              <span className="font-semibold text-white">Add to Home Screen</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
