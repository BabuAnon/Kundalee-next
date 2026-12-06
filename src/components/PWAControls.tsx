import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, WifiOff, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAStatus() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(
      () =>
        (typeof window !== 'undefined'
          ? (window.__kundaleeDeferredInstallPrompt as BeforeInstallPromptEvent | null)
          : null) ?? null
    );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [swReady, setSwReady] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    if ('serviceWorker' in navigator) {
      if (navigator.serviceWorker.controller) {
        setSwReady(true);
      }
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      window.__kundaleeDeferredInstallPrompt = e;
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      window.__kundaleeDeferredInstallPrompt = null;
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onSwReady = () => setSwReady(true);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('kundalee-sw-ready', onSwReady);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('kundalee-sw-ready', onSwReady);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isOnline,
    swReady,
    install,
  };
}

export const HeaderPWAControls: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, isOnline, swReady, install } =
    usePWAStatus();
  const [showIOSModal, setShowIOSModal] = useState(false);

  return (
    <>
      <div className="flex items-center gap-3 shrink-0">
        {/* Subtle Offline-Ready / Offline Mode Status Text */}
        {!isOnline ? (
          <span
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E07A5F] whitespace-nowrap shrink-0"
            title="Running fully offline from cached Service Worker assets"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Offline Mode</span>
          </span>
        ) : swReady ? (
          <span
            className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#8E99AC] whitespace-nowrap shrink-0"
            title="App shell cached locally for 100% offline use"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#7CA88A]" />
            <span>Offline Ready</span>
          </span>
        ) : null}

        {/* Native Install App Trigger (Chromium / Android / Desktop) */}
        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={install}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE4D7] bg-[#171E2B] border border-[#2C374A] rounded-md hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#D4A853]" />
            <span>Install App</span>
          </button>
        )}

        {/* iOS Safari Fallback Install Guide Trigger */}
        {!isInstalled && !isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE4D7] bg-[#171E2B] border border-[#2C374A] rounded-md hover:border-[#D4A853]/60 hover:text-[#F5EFE3] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#D4A853]" />
            <span>Install App</span>
          </button>
        )}
      </div>

      {/* iOS Add to Home Screen Modal */}
      {showIOSModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIOSModal(false)}
        >
          <div
            className="w-full max-w-sm bg-[#11161F] border border-[#2A3548] rounded-lg p-5 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3
                id="ios-install-title"
                className="font-serif text-xl font-semibold text-[#F2ECE0]"
              >
                Install Kundalee Next
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSModal(false)}
                aria-label="Close install guide"
                className="p-1 text-[#8E99AC] hover:text-[#F2ECE0]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#A6B0C2] leading-relaxed">
              Install this workstation on your iPhone or iPad for full offline access:
            </p>
            <ol className="text-xs text-[#D5CFC2] space-y-2 list-decimal list-inside">
              <li>
                Tap the <strong className="text-[#F5EFE3]">Share</strong> button in Safari&apos;s toolbar.
              </li>
              <li>
                Scroll down and select{' '}
                <strong className="text-[#F5EFE3]">Add to Home Screen</strong>.
              </li>
              <li>
                Tap <strong className="text-[#F5EFE3]">Add</strong> to launch standalone offline.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSModal(false)}
              className="w-full mt-2 py-2 text-xs font-medium bg-[#D4A853] text-[#0B0E14] rounded-md hover:bg-[#E4BB6B] transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
