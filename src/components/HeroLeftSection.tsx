import React from 'react';

export type SupportedLanguage =
  | 'bg'
  | 'en'
  | 'es'
  | 'de'
  | 'it'
  | 'pt'
  | 'fr'
  | 'tr'
  | 'pl'
  | 'el'
  | 'ro'
  | 'ru';

export interface HeroLeftTranslations {
  badge: string;
  titlePrefix: string;
  titleHighlight: string;
  subtitle: string;
  cta1: string;
  cta2: string;
  cta3: string;
  searchPlaceholder: string;
  indicator1: string;
  indicator2: string;
  indicator3: string;
}

export const heroTranslations: Record<SupportedLanguage, HeroLeftTranslations> = {
  bg: {
    badge: 'QUANTITATIVE FOOTBALL INTELLIGENCE',
    titlePrefix: 'Надхитри букмейкъра с',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Мощен стохастичен двигател за анализ в реално време. Poisson модел с Dixon-Coles корекция, No-Vig симулатор и автоматично откриване на +EV стойност.',
    cta1: '🎯 Намери +EV мачове',
    cta2: '⚡ Стартирай Poisson симулатор',
    cta3: '⚙ Как работи Engine-а →',
    searchPlaceholder: 'Търси мач, отбор или лига...',
    indicator1: '0% Скрит марж (Shin No-Vig)',
    indicator2: 'Данни в реално време',
    indicator3: 'Без реклами. Без шум. Само стойност.',
  },
  en: {
    badge: 'QUANTITATIVE FOOTBALL INTELLIGENCE',
    titlePrefix: 'Outsmart the Bookmaker with',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'A powerful real-time stochastic analysis engine. Built with Dixon-Coles Poisson modeling, a No-Vig simulator, and automated +EV discovery.',
    cta1: '🎯 Find +EV Matches',
    cta2: '⚡ Launch Poisson Simulator',
    cta3: '⚙ How the Engine Works →',
    searchPlaceholder: 'Search match, team or league...',
    indicator1: '0% Hidden Margin (Shin No-Vig)',
    indicator2: 'Real-time Data Feed',
    indicator3: 'Zero Ads. Zero Noise. Pure Value.',
  },
  es: {
    badge: 'INTELIGENCIA FUTBOLÍSTICA CUANTITATIVA',
    titlePrefix: 'Supera a la casa de apuestas con',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Un potente motor estocástico de análisis en tiempo real. Poisson con corrección Dixon-Coles, simulador No-Vig y detección automática de valor +EV.',
    cta1: '🎯 Buscar partidos +EV',
    cta2: '⚡ Iniciar simulador Poisson',
    cta3: '⚙ Cómo funciona el Motor →',
    searchPlaceholder: 'Buscar partido, equipo o liga...',
    indicator1: '0% Margen oculto (Shin No-Vig)',
    indicator2: 'Datos en tiempo real',
    indicator3: 'Sin anuncios. Sin ruido. Puro valor.',
  },
  de: {
    badge: 'QUANTITATIVE FUSSBALL-INTELLIGENZ',
    titlePrefix: 'Schlagen Sie den Buchmacher mit der',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Eine leistungsstarke stochastische Echtzeit-Analyse-Engine. Poisson-Modell mit Dixon-Coles-Korrektur, No-Vig-Simulator und automatischer +EV-Erkennung.',
    cta1: '🎯 +EV Spiele finden',
    cta2: '⚡ Poisson-Simulator starten',
    cta3: '⚙ Wie die Engine funktioniert →',
    searchPlaceholder: 'Spiel, Team oder Liga suchen...',
    indicator1: '0% Versteckte Marge (Shin No-Vig)',
    indicator2: 'Echtzeit-Daten',
    indicator3: 'Keine Werbung. Kein Lärm. Purer Wert.',
  },
  it: {
    badge: 'INTELLIGENZA CALCISTICA QUANTITATIVA',
    titlePrefix: 'Batti il bookmaker con',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Potente motore stocastico di analisi in tempo reale. Modello di Poisson con correzione Dixon-Coles, simulatore No-Vig e rilevamento automatico di valore +EV.',
    cta1: '🎯 Trova partite +EV',
    cta2: '⚡ Avvia simulatore Poisson',
    cta3: '⚙ Come funziona il Motore →',
    searchPlaceholder: 'Cerca partita, squadra o lega...',
    indicator1: '0% Margine nascosto (Shin No-Vig)',
    indicator2: 'Dati in tempo reale',
    indicator3: 'Zero pubblicità. Puro valore.',
  },
  pt: {
    badge: 'INTELIGÊNCIA QUANTITATIVA DE FUTEBOL',
    titlePrefix: 'Supere a casa de apostas com o',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Motor estocástico de análise em tempo real. Modelo de Poisson com correção Dixon-Coles, simulador No-Vig e descoberta automática de apostas +EV.',
    cta1: '🎯 Encontrar jogos +EV',
    cta2: '⚡ Iniciar simulador Poisson',
    cta3: '⚙ Como funciona o Motor →',
    searchPlaceholder: 'Buscar jogo, equipe ou liga...',
    indicator1: '0% Margem oculta (Shin No-Vig)',
    indicator2: 'Dados em tempo real',
    indicator3: 'Sem anúncios. Sem ruído. Puro valor.',
  },
  fr: {
    badge: 'INTELLIGENCE QUANTITATIVE FOOTBALL',
    titlePrefix: 'Déjouez le bookmaker avec',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Un moteur stochastique d’analyse en temps réel. Modèle de Poisson avec correction Dixon-Coles, simulateur No-Vig et détection automatique de valeur +EV.',
    cta1: '🎯 Trouver des matchs +EV',
    cta2: '⚡ Lancer le simulateur Poisson',
    cta3: '⚙ Fonctionnement du moteur →',
    searchPlaceholder: 'Rechercher un match, une équipe ou une ligue...',
    indicator1: '0% Marge cachée (Shin No-Vig)',
    indicator2: 'Données en temps réel',
    indicator3: 'Zéro pub. Zéro bruit. Pure valeur.',
  },
  tr: {
    badge: 'KANTİTATİF FUTBOL İSTİHBARATI',
    titlePrefix: 'Bahis bürolarını geride bırakın:',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Gerçek zamanlı stokastik analiz motoru. Dixon-Coles düzeltmeli Poisson modeli, No-Vig simülatörü ve otomatik +EV değer tespiti.',
    cta1: '🎯 +EV Maçları Bul',
    cta2: '⚡ Poisson Simülatörünü Başlat',
    cta3: '⚙ Motor Nasıl Çalışır →',
    searchPlaceholder: 'Maç, takım veya lig ara...',
    indicator1: '%0 Gizli Marj (Shin No-Vig)',
    indicator2: 'Gerçek Zamanlı Veri',
    indicator3: 'Reklam Yok. Gürültü Yok. Saf Değer.',
  },
  pl: {
    badge: 'ILOŚCIOWA ANALITYKA PIŁKARSKA',
    titlePrefix: 'Pokonaj bukmachera dzięki',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Zaawansowany stochastyczny silnik analityczny w czasie rzeczywistym. Model Poissona z korektą Dixona-Colesa, symulator No-Vig i wykrywanie +EV.',
    cta1: '🎯 Znajdź mecze +EV',
    cta2: '⚡ Uruchom symulator Poissona',
    cta3: '⚙ Jak działa silnik →',
    searchPlaceholder: 'Szukaj meczu, drużyny lub ligi...',
    indicator1: '0% Ukrytej marży (Shin No-Vig)',
    indicator2: 'Dane na żywo',
    indicator3: 'Zero reklam. Czysta wartość.',
  },
  el: {
    badge: 'ΠΟΣΟΤΙΚΗ ΠΟΔΟΣΦΑΙΡΙΚΗ ΑΝΑΛΥΤΙΚΗ',
    titlePrefix: 'Κερδίστε τον μπουκ με το',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Ισχυρός στοχαστικός κινητήρας ανάλυσης σε πραγματικό χρόνο. Μοντέλο Poisson με διόρθωση Dixon-Coles, προσομοιωτής No-Vig και αυτόματη εύρεση +EV αξίας.',
    cta1: '🎯 Βρείτε αγώνες +EV',
    cta2: '⚡ Εκκίνηση προσομοιωτή Poisson',
    cta3: '⚙ Πώς λειτουργεί το Engine →',
    searchPlaceholder: 'Αναζήτηση αγώνα, ομάδας ή λίγκας...',
    indicator1: '0% Κρυφή γκανιότα (Shin No-Vig)',
    indicator2: 'Δεδομένα σε πραγματικό χρόνο',
    indicator3: 'Χωρίς διαφημίσεις. Καθαρή αξία.',
  },
  ro: {
    badge: 'INTELIGENȚĂ CANTITATIVĂ ÎN FOTBAL',
    titlePrefix: 'Învinge casele de pariuri cu',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Motor stocastic puternic de analiză în timp real. Model Poisson cu corecție Dixon-Coles, simulator No-Vig și detectare automată a valorii +EV.',
    cta1: '🎯 Găsește meciuri +EV',
    cta2: '⚡ Pornește simulatorul Poisson',
    cta3: '⚙ Cum funcționează motorul →',
    searchPlaceholder: 'Caută meci, echipă sau ligă...',
    indicator1: '0% Marjă ascunsă (Shin No-Vig)',
    indicator2: 'Date în timp real',
    indicator3: 'Zero reclame. Doar valoare pură.',
  },
  ru: {
    badge: 'КОЛИЧЕСТВЕННАЯ ФУТБОЛЬНАЯ АНАЛИТИКА',
    titlePrefix: 'Обыграйте букмекера с',
    titleHighlight: 'Oddspira Engine',
    subtitle:
      'Мощный стохастический движок анализа в реальном времени. Модель Пуассона с коррекцией Диксона-Коулза, симулятор No-Vig и автоматический поиск +EV.',
    cta1: '🎯 Найти +EV матчи',
    cta2: '⚡ Запустить симулятор Пуассона',
    cta3: '⚙ Как работает движок →',
    searchPlaceholder: 'Поиск матча, команды или лиги...',
    indicator1: '0% Скрытой маржи (Shin No-Vig)',
    indicator2: 'Данные в реальном времени',
    indicator3: 'Без рекламы. Только чистая ценность.',
  },
};

export interface HeroLeftSectionProps {
  language?: SupportedLanguage;
  showBadge?: boolean;
  onFindMatches?: () => void;
  onLaunchSimulator?: () => void;
  onHowItWorks?: () => void;
  onOpenSearch?: () => void;
  className?: string;
}

export const HeroLeftSection: React.FC<HeroLeftSectionProps> = ({
  language = 'bg',
  showBadge = true,
  onFindMatches,
  onLaunchSimulator,
  onHowItWorks,
  onOpenSearch,
  className = '',
}) => {
  const t = heroTranslations[language] || heroTranslations.en;

  return (
    <div className={`flex flex-col h-full justify-between ${className}`}>
      {/* 1. Header Badge */}
      {showBadge && (
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2EE59D]/10 border border-[#2EE59D]/30 text-xs font-mono font-bold tracking-wider text-[#2EE59D] uppercase w-fit select-none mb-2.5">
          <span aria-hidden="true" className="text-sm">
            ⚙
          </span>
          <span>{t.badge}</span>
        </div>
      )}

      {/* Main Top Block: Title, Subtitle, Search Trigger & Action CTAs */}
      <div className="flex flex-col">
        {/* 2. Main Title (H1) — Strict 2-line rhythm with solid #2EE59D accent */}
        <h1 className="text-[26px] sm:text-4xl lg:text-[36px] xl:text-[42px] font-black tracking-tight text-[#F8FAFC] leading-[1.12] mb-2">
          <span className="block">{t.titlePrefix}</span>
          <span className="block text-[#2EE59D]">{t.titleHighlight}</span>
        </h1>

        {/* 3. Subtitle Paragraph */}
        <p className="text-sm sm:text-[15px] text-[#8f9cae] leading-relaxed max-w-2xl font-normal mb-3.5">
          {t.subtitle}
        </p>

        {/* 4. Action Row: Solid High-Contrast Primary CTA + Quick Global Search Trigger */}
        <div className="flex items-center gap-2 sm:gap-2.5 mb-2.5 flex-wrap">
          {/* Primary CTA: Solid #2EE59D for high contrast on mobile & desktop */}
          <button
            type="button"
            onClick={onFindMatches}
            className="px-4 sm:px-5 py-2.5 text-xs sm:text-[13px] font-semibold text-[#08131A] bg-[#2EE59D] hover:bg-[#26c988] rounded-xl transition-colors duration-150 whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98] shrink-0"
          >
            <span>{t.cta1}</span>
          </button>

          {/* Quick Global Search Trigger */}
          {onOpenSearch && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="px-3.5 sm:px-4 py-2.5 text-xs sm:text-[13px] font-medium text-[#cbd5e1] bg-[#0B1923] hover:bg-[#112433] border border-[#1E3342] hover:border-[#2EE59D]/55 rounded-xl transition-colors duration-150 whitespace-nowrap cursor-pointer flex items-center gap-2 active:scale-[0.98]"
            >
              <svg
                className="w-4 h-4 text-[#2EE59D] shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>{t.searchPlaceholder}</span>
            </button>
          )}

          {/* Secondary Action */}
          <button
            type="button"
            onClick={onLaunchSimulator}
            className="hidden sm:flex px-3.5 py-2.5 text-xs sm:text-[13px] font-semibold text-[#F8FAFC] bg-[#0B1923] hover:bg-[#112433] border border-[#1E3342] hover:border-[#2EE59D]/50 rounded-xl transition-colors duration-150 whitespace-nowrap cursor-pointer items-center justify-center gap-1.5 active:scale-[0.98] shrink-0"
          >
            <span>{t.cta2}</span>
          </button>

          {/* Tertiary Action */}
          <button
            type="button"
            onClick={onHowItWorks}
            className="hidden xl:flex px-2 py-2.5 text-xs sm:text-[13px] font-semibold text-[#8f9cae] hover:text-[#2EE59D] transition-colors duration-150 whitespace-nowrap cursor-pointer items-center justify-center gap-1.5 shrink-0"
          >
            <span>{t.cta3}</span>
          </button>
        </div>
      </div>

      {/* 5. Indicators */}
      <div className="mt-auto pt-2 flex items-center gap-y-1 gap-x-4 text-[11px] sm:text-xs font-mono text-[#8f9cae] flex-wrap">
        <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
          <span className="text-[#2EE59D] font-bold" aria-hidden="true">
            ✔
          </span>
          <span>{t.indicator1}</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
          <span className="text-[#2EE59D] font-bold" aria-hidden="true">
            ✔
          </span>
          <span>{t.indicator2}</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
          <span className="text-[#2EE59D] font-bold" aria-hidden="true">
            ✔
          </span>
          <span>{t.indicator3}</span>
        </div>
      </div>
    </div>
  );
};
