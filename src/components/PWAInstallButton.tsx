import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { Language } from '../types';
import { getHomeI18n } from '../utils/homeI18n';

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

interface PwaCopy {
  iosTitle: string;
  appTitle: string;
  close: string;
  gotIt: string;
  dismissBanner: string;
  bannerSubtitle: string;
  iosButtonTitle: string;
  iosButtonLabel: string;
  iosStep1Prefix: string;
  iosStep1Bold: string;
  iosStep1Suffix: string;
  iosStep2Prefix: string;
  iosStep2Bold: string;
  desktopStep1: string;
  desktopStep2Prefix: string;
  desktopStep2Bold: string;
}

const PWA_I18N: Record<Language, PwaCopy> = {
  bg: {
    iosTitle: 'Инсталирай Oddspira на iPhone / iPad',
    appTitle: 'Инсталирай Oddspira App',
    close: 'Затвори',
    gotIt: 'Разбрах',
    dismissBanner: 'Затвори банера',
    bannerSubtitle: 'Бърз Радар & +EV',
    iosButtonTitle: 'Добави към начален екран (iOS)',
    iosButtonLabel: 'iOS App',
    iosStep1Prefix: '1. Натисни бутона ',
    iosStep1Bold: 'Share',
    iosStep1Suffix: ' в лентата на Safari.',
    iosStep2Prefix: '2. Избери ',
    iosStep2Bold: 'Add to Home Screen',
    desktopStep1: '1. Натисни иконата за инсталиране в адресната лента (Chrome / Edge) или менюто ⋮.',
    desktopStep2Prefix: '2. Избери ',
    desktopStep2Bold: 'Инсталирай Oddspira App',
  },
  en: {
    iosTitle: 'Install Oddspira on iPhone / iPad',
    appTitle: 'Install Oddspira App',
    close: 'Close',
    gotIt: 'Got it',
    dismissBanner: 'Dismiss banner',
    bannerSubtitle: 'Fast Radar & +EV',
    iosButtonTitle: 'Add Oddspira to Home Screen',
    iosButtonLabel: 'Install iOS',
    iosStep1Prefix: '1. Tap the ',
    iosStep1Bold: 'Share',
    iosStep1Suffix: ' button in Safari.',
    iosStep2Prefix: '2. Scroll down and tap ',
    iosStep2Bold: 'Add to Home Screen',
    desktopStep1: '1. Tap the install icon in your browser address bar (Chrome / Edge) or open the ⋮ menu.',
    desktopStep2Prefix: '2. Choose ',
    desktopStep2Bold: 'Install Oddspira App',
  },
  es: {
    iosTitle: 'Instalar Oddspira en iPhone / iPad',
    appTitle: 'Instalar Oddspira App',
    close: 'Cerrar',
    gotIt: 'Entendido',
    dismissBanner: 'Cerrar aviso',
    bannerSubtitle: 'Radar rápido y +EV',
    iosButtonTitle: 'Añadir Oddspira a la pantalla de inicio',
    iosButtonLabel: 'App iOS',
    iosStep1Prefix: '1. Pulsa el botón ',
    iosStep1Bold: 'Compartir',
    iosStep1Suffix: ' en Safari.',
    iosStep2Prefix: '2. Selecciona ',
    iosStep2Bold: 'Añadir a pantalla de inicio',
    desktopStep1: '1. Pulsa el icono de instalación en Chrome / Edge o abre el menú ⋮.',
    desktopStep2Prefix: '2. Selecciona ',
    desktopStep2Bold: 'Instalar Oddspira App',
  },
  de: {
    iosTitle: 'Oddspira auf iPhone / iPad installieren',
    appTitle: 'Oddspira App installieren',
    close: 'Schließen',
    gotIt: 'Verstanden',
    dismissBanner: 'Banner schließen',
    bannerSubtitle: 'Schneller Radar & +EV',
    iosButtonTitle: 'Oddspira zum Home-Bildschirm hinzufügen',
    iosButtonLabel: 'iOS App',
    iosStep1Prefix: '1. Tippe in Safari auf ',
    iosStep1Bold: 'Teilen',
    iosStep1Suffix: '.',
    iosStep2Prefix: '2. Wähle ',
    iosStep2Bold: 'Zum Home-Bildschirm',
    desktopStep1: '1. Tippe auf das Installationssymbol in Chrome / Edge oder öffne das Menü ⋮.',
    desktopStep2Prefix: '2. Wähle ',
    desktopStep2Bold: 'Oddspira App installieren',
  },
  it: {
    iosTitle: 'Installa Oddspira su iPhone / iPad',
    appTitle: 'Installa Oddspira App',
    close: 'Chiudi',
    gotIt: 'Capito',
    dismissBanner: 'Chiudi banner',
    bannerSubtitle: 'Radar veloce & +EV',
    iosButtonTitle: 'Aggiungi Oddspira alla schermata Home',
    iosButtonLabel: 'App iOS',
    iosStep1Prefix: '1. Tocca ',
    iosStep1Bold: 'Condividi',
    iosStep1Suffix: ' nella barra di Safari.',
    iosStep2Prefix: '2. Scegli ',
    iosStep2Bold: 'Aggiungi alla schermata Home',
    desktopStep1: '1. Tocca l’icona di installazione in Chrome / Edge o apri il menu ⋮.',
    desktopStep2Prefix: '2. Seleziona ',
    desktopStep2Bold: 'Installa Oddspira App',
  },
  pt: {
    iosTitle: 'Instalar Oddspira no iPhone / iPad',
    appTitle: 'Instalar Oddspira App',
    close: 'Fechar',
    gotIt: 'Entendi',
    dismissBanner: 'Fechar banner',
    bannerSubtitle: 'Radar rápido e +EV',
    iosButtonTitle: 'Adicionar Oddspira à Tela de Início',
    iosButtonLabel: 'App iOS',
    iosStep1Prefix: '1. Toque no botão ',
    iosStep1Bold: 'Compartilhar',
    iosStep1Suffix: ' no Safari.',
    iosStep2Prefix: '2. Selecione ',
    iosStep2Bold: 'Adicionar à Tela de Início',
    desktopStep1: '1. Toque no ícone de instalação no Chrome / Edge ou abra o menu ⋮.',
    desktopStep2Prefix: '2. Escolha ',
    desktopStep2Bold: 'Instalar Oddspira App',
  },
  fr: {
    iosTitle: 'Installer Oddspira sur iPhone / iPad',
    appTitle: 'Installer Oddspira App',
    close: 'Fermer',
    gotIt: 'Compris',
    dismissBanner: 'Fermer la bannière',
    bannerSubtitle: 'Radar rapide & +EV',
    iosButtonTitle: 'Ajouter Oddspira à l’écran d’accueil',
    iosButtonLabel: 'App iOS',
    iosStep1Prefix: '1. Touchez ',
    iosStep1Bold: 'Partager',
    iosStep1Suffix: ' dans Safari.',
    iosStep2Prefix: '2. Choisissez ',
    iosStep2Bold: 'Sur l’écran d’accueil',
    desktopStep1: '1. Cliquez sur l’icône d’installation dans Chrome / Edge ou ouvrez le menu ⋮.',
    desktopStep2Prefix: '2. Choisissez ',
    desktopStep2Bold: 'Installer Oddspira App',
  },
  tr: {
    iosTitle: 'Oddspira’yı iPhone / iPad’e Yükle',
    appTitle: 'Oddspira Uygulamasını Yükle',
    close: 'Kapat',
    gotIt: 'Anladım',
    dismissBanner: 'Bandı kapat',
    bannerSubtitle: 'Hızlı Radar & +EV',
    iosButtonTitle: 'Ana Ekrana Ekle (iOS)',
    iosButtonLabel: 'iOS App',
    iosStep1Prefix: '1. Safari’de ',
    iosStep1Bold: 'Paylaş',
    iosStep1Suffix: ' simgesine dokunun.',
    iosStep2Prefix: '2. ',
    iosStep2Bold: 'Ana Ekrana Ekle',
    desktopStep1: '1. Chrome / Edge adres çubuğundaki yükle simgesine veya ⋮ menüsüne dokunun.',
    desktopStep2Prefix: '2. ',
    desktopStep2Bold: 'Oddspira Uygulamasını Yükle',
  },
  pl: {
    iosTitle: 'Zainstaluj Oddspira na iPhone / iPad',
    appTitle: 'Zainstaluj aplikację Oddspira',
    close: 'Zamknij',
    gotIt: 'Rozumiem',
    dismissBanner: 'Zamknij baner',
    bannerSubtitle: 'Szybki Radar i +EV',
    iosButtonTitle: 'Dodaj Oddspira do ekranu początkowego',
    iosButtonLabel: 'iOS App',
    iosStep1Prefix: '1. Kliknij ',
    iosStep1Bold: 'Udostępnij',
    iosStep1Suffix: ' w Safari.',
    iosStep2Prefix: '2. Wybierz ',
    iosStep2Bold: 'Do ekranu początkowego',
    desktopStep1: '1. Kliknij ikonę instalacji w pasku Chrome / Edge lub otwórz menu ⋮.',
    desktopStep2Prefix: '2. Wybierz ',
    desktopStep2Bold: 'Zainstaluj Oddspira App',
  },
  el: {
    iosTitle: 'Εγκατάσταση Oddspira σε iPhone / iPad',
    appTitle: 'Εγκατάσταση Oddspira App',
    close: 'Κλείσιμο',
    gotIt: 'Κατάλαβα',
    dismissBanner: 'Απόρριψη μπάνερ',
    bannerSubtitle: 'Γρήγορο Ραντάρ & +EV',
    iosButtonTitle: 'Προσθήκη στην αρχική οθόνη (iOS)',
    iosButtonLabel: 'iOS App',
    iosStep1Prefix: '1. Πατήστε ',
    iosStep1Bold: 'Κοινοποίηση',
    iosStep1Suffix: ' στο Safari.',
    iosStep2Prefix: '2. Επιλέξτε ',
    iosStep2Bold: 'Προσθήκη στην αρχική οθόνη',
    desktopStep1: '1. Πατήστε το εικονίδιο εγκατάστασης (Chrome / Edge) ή το μενού ⋮.',
    desktopStep2Prefix: '2. Επιλέξτε ',
    desktopStep2Bold: 'Εγκατάσταση Oddspira App',
  },
  ro: {
    iosTitle: 'Instalează Oddspira pe iPhone / iPad',
    appTitle: 'Instalează Oddspira App',
    close: 'Închide',
    gotIt: 'Am înțeles',
    dismissBanner: 'Închide bannerul',
    bannerSubtitle: 'Radar rapid & +EV',
    iosButtonTitle: 'Adaugă Oddspira pe ecranul principal',
    iosButtonLabel: 'App iOS',
    iosStep1Prefix: '1. Apasă butonul ',
    iosStep1Bold: 'Partajare',
    iosStep1Suffix: ' în Safari.',
    iosStep2Prefix: '2. Alege ',
    iosStep2Bold: 'Adaugă pe ecranul principal',
    desktopStep1: '1. Apasă pictograma de instalare din Chrome / Edge sau meniul ⋮.',
    desktopStep2Prefix: '2. Alege ',
    desktopStep2Bold: 'Instalează Oddspira App',
  },
  ru: {
    iosTitle: 'Установить Oddspira на iPhone / iPad',
    appTitle: 'Установить Oddspira App',
    close: 'Закрыть',
    gotIt: 'Понятно',
    dismissBanner: 'Скрыть баннер',
    bannerSubtitle: 'Быстрый радар и +EV',
    iosButtonTitle: 'Добавить на экран «Домой» (iOS)',
    iosButtonLabel: 'iOS App',
    iosStep1Prefix: '1. Нажмите кнопку ',
    iosStep1Bold: 'Поделиться',
    iosStep1Suffix: ' в Safari.',
    iosStep2Prefix: '2. Выберите ',
    iosStep2Bold: 'На экран «Домой»',
    desktopStep1: '1. Нажмите значок установки в адресной строке (Chrome / Edge) или меню ⋮.',
    desktopStep2Prefix: '2. Выберите ',
    desktopStep2Bold: 'Установить Oddspira App',
  },
};

const InstallGuideModal: React.FC<{
  open: boolean;
  onClose: () => void;
  language: Language;
  isIOS: boolean;
}> = ({ open, onClose, language, isIOS }) => {
  if (!open) return null;
  const copy = PWA_I18N[language] || PWA_I18N.en;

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
            {isIOS ? copy.iosTitle : copy.appTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="p-1 rounded-lg text-[#94a3b8] hover:text-[#F8FAFC] hover:bg-white/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#94a3b8] leading-relaxed">
          {isIOS ? (
            <>
              {copy.iosStep1Prefix}
              <strong className="text-[#F8FAFC]">{copy.iosStep1Bold}</strong>
              {copy.iosStep1Suffix}
              <br />
              {copy.iosStep2Prefix}
              <strong className="text-[#2EE59D]">{copy.iosStep2Bold}</strong>.
            </>
          ) : (
            <>
              {copy.desktopStep1}
              <br />
              {copy.desktopStep2Prefix}
              <strong className="text-[#2EE59D]">{copy.desktopStep2Bold}</strong>.
            </>
          )}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] text-xs font-semibold cursor-pointer transition-colors"
        >
          {copy.gotIt}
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

  const copy = PWA_I18N[language] || PWA_I18N.en;
  const installLabel = getHomeI18n(language).audit.installAppLabel;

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
          title={installLabel}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{installLabel}</span>
        </button>
        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          language={language}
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
        title={installLabel}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{installLabel}</span>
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
          title={copy.iosButtonTitle}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{copy.iosButtonLabel}</span>
        </button>
        <InstallGuideModal
          open={showGuide}
          onClose={() => setShowGuide(false)}
          language={language}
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

  const copy = PWA_I18N[language] || PWA_I18N.en;
  const installLabel = getHomeI18n(language).audit.installAppLabel;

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
        aria-label={installLabel}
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
              <span className="text-[#cbd5e1]">{copy.bannerSubtitle}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstall}
              className="px-2.5 py-1 rounded-lg bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              {installLabel}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={copy.dismissBanner}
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
        language={language}
        isIOS={isIOS}
      />
    </>
  );
};
