import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Language } from '../types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const BANNER_DISMISSED_KEY = 'oddspira_pwa_banner_dismissed_v1';

// Module-level singleton capture so beforeinstallprompt is never missed across mounts
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
let globalListenersAttached = false;
const promptSubscribers = new Set<() => void>();

function notifyPromptSubscribers() {
  promptSubscribers.forEach((fn) => fn());
}

function attachGlobalPwaListeners() {
  if (globalListenersAttached || typeof window === 'undefined') return;
  globalListenersAttached = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyPromptSubscribers();
  });

  window.addEventListener('appinstalled', () => {
    globalDeferredPrompt = null;
    notifyPromptSubscribers();
  });
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function usePwaInstallState() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => globalDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [isIOS, setIsIOS] = useState<boolean>(false);

  useEffect(() => {
    attachGlobalPwaListeners();
    setIsInstalled(checkIsStandalone());
    setDeferredPrompt(globalDeferredPrompt);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const onUpdate = () => {
      setDeferredPrompt(globalDeferredPrompt);
      setIsInstalled(checkIsStandalone());
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    promptSubscribers.add(onUpdate);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      promptSubscribers.delete(onUpdate);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const triggerNativeInstall = async (): Promise<boolean> => {
    const promptEvent = deferredPrompt || globalDeferredPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      globalDeferredPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
      notifyPromptSubscribers();
      return true;
    }
    return false;
  };

  return { deferredPrompt, isInstalled, isIOS, triggerNativeInstall };
}

const InstallGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
  isBg: boolean;
  isIOS: boolean;
}> = ({ open, onClose, isBg, isIOS }) => {
  if (!open) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl bg-[#08131A] border border-[#2EE59D]/40 p-5 shadow-2xl space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#F8FAFC]">
            {isIOS
              ? isBg
                ? 'Инсталирай Oddspira на iPhone / iPad'
                : 'Install Oddspira on iPhone / iPad'
              : isBg
              ? 'Инсталирай Oddspira App'
              : 'Install Oddspira App'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBg ? 'Затвори' : 'Close'}
            className="p-1 rounded-lg text-[#94a3b8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#94a3b8] leading-relaxed">
          {isIOS ? (
            isBg ? (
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
            )
          ) : isBg ? (
            <>
              1. Натисни иконата за инсталиране в адресната лента на браузъра (Chrome / Edge) или менюто <strong className="text-[#F8FAFC]">⋮</strong>.
              <br />
              2. Избери <strong className="text-[#2EE59D]">Install Oddspira / Инсталирай приложението</strong>.
            </>
          ) : (
            <>
              1. Click the install icon in your browser&apos;s address bar (Chrome / Edge) or open the browser menu.
              <br />
              2. Choose <strong className="text-[#2EE59D]">Install Oddspira App</strong> for instant Radar access.
            </>
          )}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] text-xs font-semibold cursor-pointer transition-colors"
        >
          {isBg ? 'Разбрах' : 'Got it'}
        </button>
      </div>
    </div>
  );
};

export const PWAInstallButton: React.FC<{
  language?: Language;
  compact?: boolean;
  variant?: 'default' | 'audit';
}> = ({ language = 'en', compact = false, variant = 'default' }) => {
  const { deferredPrompt, isInstalled, isIOS, triggerNativeInstall } = usePwaInstallState();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const isBg = language === 'bg';

  const handleClick = async () => {
    if (deferredPrompt) {
      await triggerNativeInstall();
      return;
    }
    setShowGuide(true);
  };

  // Compact desktop Install App button next to Telegram (@oddspira) in Public Verified Model Audit
  if (variant === 'audit') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className="hidden md:inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl font-mono text-xs font-semibold text-[#2EE59D] bg-[#0B1E24] hover:bg-[#102B31] border border-[#2EE59D]/45 transition-colors cursor-pointer whitespace-nowrap"
          title={isBg ? 'Инсталирай Oddspira като приложение' : 'Install Oddspira App'}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isBg ? 'Install App' : 'Install App'}</span>
        </button>
        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          isBg={isBg}
          isIOS={isIOS}
        />
      </>
    );
  }

  if (deferredPrompt) {
    return (
      <button
        type="button"
        onClick={handleClick}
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
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center gap-1.5 rounded-lg border border-[#2EE59D]/35 bg-[#0b1922] hover:bg-[#112430] text-[#2EE59D] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
            compact ? 'px-2 py-1.5 text-[10px]' : 'px-3 py-1.5 text-[11px]'
          }`}
          title={isBg ? 'Добави към начален екран (iOS)' : 'Add Oddspira to Home Screen'}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{isBg ? 'iOS App' : 'Install iOS'}</span>
        </button>
        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          isBg={isBg}
          isIOS={true}
        />
      </>
    );
  }

  return null;
};

/**
 * Compact dismissible mobile smart install banner (md:hidden).
 * Only shown when the app is NOT installed (display-mode: standalone)
 * and has NOT been dismissed by the user (localStorage).
 */
export const MobilePWAInstallBanner: React.FC<{ language?: Language }> = ({
  language = 'en',
}) => {
  const { deferredPrompt, isInstalled, isIOS, triggerNativeInstall } = usePwaInstallState();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(BANNER_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled || dismissed) return null;

  const isBg = language === 'bg';

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(BANNER_DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstall = async () => {
    if (deferredPrompt) {
      await triggerNativeInstall();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <div
        role="region"
        aria-label={isBg ? 'Инсталиране на Oddspira App' : 'Install Oddspira App'}
        className="md:hidden relative z-30 bg-[#0A1822]/95 border-b border-[#1A3142] px-3 py-2"
      >
        <div className="flex items-center justify-between gap-2 max-w-[1440px] mx-auto">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="Oddspira App"
              width={28}
              height={28}
              className="w-7 h-7 rounded-lg border border-[#2EE59D]/30 bg-[#08131A] shrink-0 object-cover"
            />
            <span className="text-[11px] font-medium text-[#F8FAFC] truncate">
              <strong className="font-bold text-[#F8FAFC]">Oddspira App</strong>{' '}
              <span className="text-[#475569]">·</span>{' '}
              <span className="text-[#cbd5e1]">
                {isBg ? 'Бърз Радар & Известия' : 'Fast Radar & Alerts'}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstall}
              className="px-2.5 py-1 rounded-lg bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              {isBg ? 'Инсталирай' : 'Install'}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={isBg ? 'Затвори банера' : 'Dismiss banner'}
              className="w-6 h-6 rounded-lg flex items-center justify-center text-[#8FA3B8] hover:text-[#F8FAFC] hover:bg-white/5 transition-colors cursor-pointer text-xs"
            >
              ✕
            </button>
          </div>
        </div>
      </div>

      <InstallGuideModal
        open={showGuide}
        onClose={() => setShowGuide(false)}
        isBg={isBg}
        isIOS={isIOS}
      />
    </>
  );
};
