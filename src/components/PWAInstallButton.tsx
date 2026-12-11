import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Language } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallButton: React.FC<{ language?: Language; compact?: boolean }> = ({
  language = 'en',
  compact = false,
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const isBg = language === 'bg';

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
    }
  };

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={handleInstall}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-[#2EE59D]/40 bg-[#0d2224] hover:bg-[#123134] text-[#2EE59D] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-2 py-1.5 text-[10px]' : 'px-3 py-1.5 text-[11px]'
        }`}
        title={isBg ? 'Инсталирай Oddspira като приложение' : 'Install Oddspira App'}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{isBg ? 'Инсталирай' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-[#2EE59D]/35 bg-[#0b1922] hover:bg-[#112430] text-[#2EE59D] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
            compact ? 'px-2 py-1.5 text-[10px]' : 'px-3 py-1.5 text-[11px]'
          }`}
          title={isBg ? 'Добави към начален екран (iOS)' : 'Add Oddspira to Home Screen'}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isBg ? 'iOS App' : 'Install iOS'}</span>
        </button>

        {showIOSGuide && (
          <div
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-[#08131A] border border-[#2EE59D]/40 p-5 shadow-2xl space-y-3"
            >
              <h3 className="text-sm font-bold text-[#F8FAFC]">
                {isBg ? 'Инсталирай Oddspira на iPhone / iPad' : 'Install Oddspira on iPhone / iPad'}
              </h3>
              <p className="text-xs text-[#94a3b8] leading-relaxed">
                {isBg ? (
                  <>
                    1. Натисни бутона <strong className="text-[#F8FAFC]">Share</strong> в лентата на Safari.
                    <br />
                    2. Избери <strong className="text-[#2EE59D]">Add to Home Screen</strong>.
                  </>
                ) : (
                  <>
                    1. Tap the <strong className="text-[#F8FAFC]">Share</strong> button in Safari.
                    <br />
                    2. Scroll down and tap <strong className="text-[#2EE59D]">Add to Home Screen</strong>.
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] text-xs font-semibold cursor-pointer transition-colors"
              >
                {isBg ? 'Разбрах' : 'Got it'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
