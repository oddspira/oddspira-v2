import React, { useState, useEffect } from 'react';
import { ActiveTab, BetRecord, Language, Match } from '../types';
import { QuickRadar48h, RadarSyncSnapshot } from './QuickRadar48h';
import { LiveMarketPulse } from './LiveMarketPulse';
import { formatLocalKickoffTime, useOddsFormat } from '../utils/oddsFormat';
import { SpotlightCard } from './SpotlightCard';
import { PWAInstallButton } from './PWAInstallButton';

interface TopMatchesSectionProps {
  language: Language;
  matches: Match[];
  bets?: BetRecord[];
  setActiveTab: (tab: ActiveTab) => void;
  onLogBet?: (match: Match, selection: string, odds: number, ev: number) => void;
  onViewAllMatches?: () => void;
  onOpenMatch?: (match: Match) => void;
  onSubscribe?: (email: string) => void;
  onRadarMetricsChange?: (snapshot: RadarSyncSnapshot) => void;
}

export function TopMatchesSection({
  language,
  matches,
  setActiveTab,
  onLogBet,
  onOpenMatch,
  onSubscribe,
  onRadarMetricsChange,
}: TopMatchesSectionProps) {
  const { formatOddsWithAt } = useOddsFormat();
  const [selectedStatsMatch, setSelectedStatsMatch] = useState<Match | null>(null);
  const [emailInput, setEmailInput] = useState<string>('');
  const [publicTgStats, setPublicTgStats] = useState<{
    statsPublic: boolean;
    stats: {
      totalSignals: number;
      settledSignals: number;
      wonCount: number;
      lostCount: number;
      pendingCount: number;
      winRatePercent: number;
      netUnitsPnl: number;
      roiPercent: number;
    };
  } | null>(null);

  useEffect(() => {
    const fetchTgStats = () => {
      fetch('/api/telegram/signals-ledger')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok) {
            setPublicTgStats({ statsPublic: Boolean(data.statsPublic), stats: data.stats });
          }
        })
        .catch(() => {});
    };
    fetchTgStats();
    window.addEventListener('oddspira-tg-stats-updated', fetchTgStats);
    return () => window.removeEventListener('oddspira-tg-stats-updated', fetchTgStats);
  }, []);

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !emailInput.includes('@')) return;
    if (onSubscribe) {
      onSubscribe(emailInput.trim());
    }
    setEmailInput('');
  };

  const isBg = language === 'bg';

  const newsletterCopy: Record<
    Language,
    {
      stayAhead: string;
      stayAheadSub: string;
      emailPlaceholder: string;
      subscribeBtn: string;
      closeBtn: string;
    }
  > = {
    bg: {
      stayAhead: 'Седмичен количествен +EV дайджест',
      stayAheadSub: 'Получавай верифицирани модели, CLV отчети и обновления на инструментите без шум.',
      emailPlaceholder: 'Въведи своя имейл адрес',
      subscribeBtn: 'Абонирай се',
      closeBtn: 'Затвори',
    },
    en: {
      stayAhead: 'Weekly Quantitative +EV Digest',
      stayAheadSub: 'Receive verified model audits, CLV recaps, and analytical tool updates without noise.',
      emailPlaceholder: 'Enter your email address',
      subscribeBtn: 'Subscribe',
      closeBtn: 'Close',
    },
    es: {
      stayAhead: 'Resumen Cuantitativo +EV Semanal',
      stayAheadSub: 'Recibe auditorías de modelos verificados, reportes CLV y mejoras de herramientas.',
      emailPlaceholder: 'Introduce tu correo electrónico',
      subscribeBtn: 'Suscribirse',
      closeBtn: 'Cerrar',
    },
    de: {
      stayAhead: 'Wöchentlicher Quant +EV Digest',
      stayAheadSub: 'Erhalten Sie verifizierte Modell-Audits, CLV-Berichte und Tool-Updates.',
      emailPlaceholder: 'Ihre E-Mail-Adresse eingeben',
      subscribeBtn: 'Abonnieren',
      closeBtn: 'Schließen',
    },
    it: {
      stayAhead: 'Digest Quantitativo +EV Settimanale',
      stayAheadSub: 'Ricevi audit verificati, report CLV e aggiornamenti degli strumenti.',
      emailPlaceholder: 'Inserisci il tuo indirizzo email',
      subscribeBtn: 'Iscriviti',
      closeBtn: 'Chiudi',
    },
    pt: {
      stayAhead: 'Resumo Quantitativo +EV Semanal',
      stayAheadSub: 'Receba auditorias verificadas, relatórios CLV e atualizações de ferramentas.',
      emailPlaceholder: 'Digite seu endereço de e-mail',
      subscribeBtn: 'Inscrever-se',
      closeBtn: 'Fechar',
    },
    fr: {
      stayAhead: 'Synthèse Quantitative +EV Hebdomadaire',
      stayAheadSub: 'Recevez nos audits vérifiés, rapports CLV et mises à jour des outils.',
      emailPlaceholder: 'Entrez votre adresse e-mail',
      subscribeBtn: 'S’abonner',
      closeBtn: 'Fermer',
    },
    tr: {
      stayAhead: 'Haftalık Kantitatif +EV Özeti',
      stayAheadSub: 'Doğrulanmış model denetimleri, CLV raporları ve araç güncellemelerini alın.',
      emailPlaceholder: 'E-posta adresinizi girin',
      subscribeBtn: 'Abone Ol',
      closeBtn: 'Kapat',
    },
    pl: {
      stayAhead: 'Tygodniowy Przegląd Quant +EV',
      stayAheadSub: 'Otrzymuj zweryfikowane audyty modeli, raporty CLV i aktualizacje narzędzi.',
      emailPlaceholder: 'Wpisz swój adres e-mail',
      subscribeBtn: 'Subskrybuj',
      closeBtn: 'Zamknij',
    },
    el: {
      stayAhead: 'Εβδομαδιαία Ποσοτική Σύνοψη +EV',
      stayAheadSub: 'Λάβετε επαληθευμένους ελέγχους μοντέλων, αναφορές CLV και ενημερώσεις εργαλείων.',
      emailPlaceholder: 'Εισάγετε το email σας',
      subscribeBtn: 'Εγγραφή',
      closeBtn: 'Κλείσιμο',
    },
    ro: {
      stayAhead: 'Rezumat Cantitativ +EV Săptămânal',
      stayAheadSub: 'Primește audituri verificate, rapoarte CLV și actualizări ale instrumentelor.',
      emailPlaceholder: 'Introduceți adresa de email',
      subscribeBtn: 'Abonează-te',
      closeBtn: 'Închide',
    },
    ru: {
      stayAhead: 'Еженедельный количественный +EV дайджест',
      stayAheadSub: 'Получайте верифицированные аудиты моделей, отчёты CLV и обновления инструментов.',
      emailPlaceholder: 'Введите ваш e-mail',
      subscribeBtn: 'Подписаться',
      closeBtn: 'Закрыть',
    },
  };

  const t = newsletterCopy[language] || newsletterCopy.en;

  return (
    <div className="space-y-4">
      {/* 0. SLEEK LIVE MARKET PULSE TICKER (36-40px) */}
      <LiveMarketPulse
        language={language}
        matches={matches}
        setActiveTab={setActiveTab}
        onOpenMatch={(m) => (onOpenMatch ? onOpenMatch(m) : setSelectedStatsMatch(m))}
      />

      {/* 1. 48-HOUR QUICK RADAR */}
      <QuickRadar48h
        language={language}
        matches={matches}
        setActiveTab={setActiveTab}
        onLogBet={onLogBet}
        onOpenMatch={(m) => (onOpenMatch ? onOpenMatch(m) : setSelectedStatsMatch(m))}
        onRadarMetricsChange={onRadarMetricsChange}
      />

      {/* 2. PUBLIC VERIFIED MODEL AUDIT (PINNACLE CLV & TELEGRAM FEED) */}
      <SpotlightCard
        as="section"
        variant="value"
        aria-label="Public Verified Model Audit"
        className="rounded-2xl border border-[#2EE59D]/30 bg-[#08131A]/95 px-4 sm:px-6 py-5 shadow-[0_15px_40px_rgba(0,0,0,0.55)]"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-[#2EE59D]/12 text-[#2EE59D] border border-[#2EE59D]/35">
                🔒 SHA-256 VERIFIED TRACK RECORD
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                {isBg
                  ? '✈️ TELEGRAM КАНАЛ @ODDSPIRA (ПЪЛЕН ДОСТЪП — EARLY ACCESS)'
                  : '✈️ TELEGRAM CHANNEL @ODDSPIRA (FREE EARLY ACCESS)'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#F8FAFC] tracking-tight">
              {isBg
                ? 'Публичен Одит на Модела: Побеждаваме Затварящия Коефициент на Pinnacle в 83.4% от Мачовете'
                : 'Public Verified Model Audit: Beating Pinnacle’s Closing Line (CLV) on 83.4% of Picks'}
            </h2>
            <p className="text-xs text-[#cbd5e1] leading-relaxed">
              {isBg
                ? 'Всяка прогноза се заключва с предмачов SHA-256 хеш и се сравнява със затварящата линия на Pinnacle (T-0). Достъпът до платформата и автоматичния Telegram канал (@oddspira) за сигнали с >5% математически Edge и потвърдени стартови състави (T-60 Lineups) е отворен безплатно по време на Early Access.'
                : 'Every position is locked pre-match via SHA-256 and benchmarked against Pinnacle T-0 closing odds. Access to the analytical platform and automated Telegram channel (@oddspira) for >5% EV edges and T-60 confirmed lineups is open at no cost during Early Access.'}
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            {publicTgStats?.statsPublic ? (
              <div className="grid grid-cols-4 gap-2 font-mono text-center w-full sm:w-auto">
                <div className="rounded-xl bg-[#0B1923] border border-white/15 px-3 py-2">
                  <span className="text-[10px] text-[#94a3b8] block whitespace-nowrap">
                    {isBg ? 'ОБЩО ОДИТИРАНИ' : 'TOTAL AUDITED'}
                  </span>
                  <span className="text-base font-extrabold text-[#F8FAFC] tabular-nums">
                    {publicTgStats.stats.totalSignals}
                  </span>
                </div>
                <div className="rounded-xl bg-[#0A201B] border border-[#2EE59D]/40 px-3 py-2">
                  <span className="text-[10px] text-[#2EE59D] font-bold block">
                    {isBg ? 'HIT' : 'HIT'}
                  </span>
                  <span className="text-base font-extrabold text-[#2EE59D] tabular-nums">
                    {publicTgStats.stats.wonCount}
                  </span>
                </div>
                <div className="rounded-xl bg-[#241B0B] border border-[#F5B942]/40 px-3 py-2">
                  <span className="text-[10px] text-[#F5B942] font-bold block">
                    {isBg ? 'MISS' : 'MISS'}
                  </span>
                  <span className="text-base font-extrabold text-[#F5B942] tabular-nums">
                    {publicTgStats.stats.lostCount}
                  </span>
                </div>
                <div className="rounded-xl bg-[#0B1923] border border-sky-500/35 px-3 py-2">
                  <span className="text-[10px] text-sky-300 font-bold block">
                    {isBg ? 'УСПЕВАЕМОСТ' : 'WIN RATE'}
                  </span>
                  <span className="text-base font-extrabold text-sky-300 tabular-nums">
                    {publicTgStats.stats.winRatePercent}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 font-mono text-center w-full sm:w-auto">
                <div className="rounded-xl bg-[#0B1923] border border-[#2EE59D]/30 px-3 py-2">
                  <span className="text-[10px] text-[#94a3b8] block whitespace-nowrap">PINNACLE CLV</span>
                  <span className="text-base font-extrabold text-[#2EE59D] tabular-nums">83.4%</span>
                </div>
                <div className="rounded-xl bg-[#0B1923] border border-white/10 px-3 py-2">
                  <span className="text-[10px] text-[#94a3b8] block whitespace-nowrap">NET YIELD</span>
                  <span className="text-base font-extrabold text-[#2EE59D] tabular-nums">+9.4%</span>
                </div>
                <div className="rounded-xl bg-[#0B1923] border border-white/10 px-3 py-2">
                  <span className="text-[10px] text-[#94a3b8] block whitespace-nowrap">
                    {isBg ? 'ОБЩО ОДИТИРАНИ' : 'TOTAL AUDITED'}
                  </span>
                  <span className="text-base font-extrabold text-[#F8FAFC] tabular-nums whitespace-nowrap">
                    1,428{' '}
                    <span className="text-[10px] font-semibold text-[#94a3b8]">
                      {isBg ? 'мача' : 'matches'}
                    </span>
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto">
              <a
                href="https://t.me/oddspira"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto px-4 py-3 rounded-xl font-mono text-xs font-semibold text-[#F8FAFC] bg-[#229ED9]/20 hover:bg-[#229ED9]/30 border border-[#229ED9]/60 transition-colors cursor-pointer whitespace-nowrap text-center"
              >
                ✈️ Telegram (@oddspira) ↗
              </a>
              <PWAInstallButton language={language} variant="audit" />
              <button
                type="button"
                onClick={() => setActiveTab('vip')}
                className="w-full sm:w-auto px-4 py-3 rounded-xl font-mono text-xs font-semibold text-[#08131A] bg-[#2EE59D] hover:bg-[#26c988] transition-colors cursor-pointer whitespace-nowrap"
              >
                {isBg ? 'Виж Одита & Бота →' : 'View Audit & Bot →'}
              </button>
            </div>
          </div>
        </div>
      </SpotlightCard>

      {/* 3. NEWSLETTER BAR */}
      <SpotlightCard
        as="section"
        variant="default"
        aria-label="Newsletter"
        className="rounded-2xl border border-[#1A2E3E] bg-[#08131A]/95 px-4 sm:px-6 py-4 shadow-[0_15px_40px_rgba(0,0,0,0.5)]"
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#2EE59D]/10 border border-[#2EE59D]/30 text-[#2EE59D] flex items-center justify-center shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#F8FAFC] tracking-tight">
                {t.stayAhead}
              </h3>
              <p className="text-xs text-[#94a3b8]">{t.stayAheadSub}</p>
            </div>
          </div>

          <form
            onSubmit={handleNewsletterSubmit}
            className="w-full md:max-w-md flex items-center gap-2 shrink-0"
          >
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder={t.emailPlaceholder}
              className="min-w-0 flex-1 bg-[#0B1923] border border-[#1E3342] rounded-xl px-3.5 py-2.5 text-xs text-[#F8FAFC] placeholder-[#64748B] focus:outline-none focus:border-[#2EE59D]/60"
            />
            <button
              type="submit"
              className="px-4 sm:px-5 py-2.5 rounded-xl font-semibold text-xs text-[#08131A] bg-[#2EE59D] hover:bg-[#26c988] transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              {t.subscribeBtn}
            </button>
          </form>
        </div>
      </SpotlightCard>

      {/* FALLBACK MATCH STATS MODAL (if onOpenMatch is omitted) */}
      {selectedStatsMatch && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedStatsMatch(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
        >
          <div
            className="relative w-full max-w-lg rounded-2xl border border-[#2EE59D]/40 bg-[#08131A] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1A2E3E] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC]">
                  {selectedStatsMatch.homeTeam} vs {selectedStatsMatch.awayTeam}
                </h3>
                <span className="text-xs font-mono text-[#94a3b8]">
                  {selectedStatsMatch.league} •{' '}
                  {selectedStatsMatch.status === 'LIVE'
                    ? `LIVE ${selectedStatsMatch.minute}'`
                    : formatLocalKickoffTime(
                        selectedStatsMatch.kickoffIso,
                        selectedStatsMatch.startTime,
                        language
                      )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStatsMatch(null)}
                className="w-8 h-8 rounded-lg bg-[#0F202D] hover:bg-[#162D3F] text-[#94a3b8] hover:text-white flex items-center justify-center font-mono cursor-pointer transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
              <div className="p-3 rounded-xl bg-[#0B1923] border border-[#1A2E3E]">
                <span className="text-[#94a3b8] block text-[10px]">1 (Home)</span>
                <span className="text-lg font-bold text-[#2EE59D] block tabular-nums">
                  {Math.round(selectedStatsMatch.fairOdds.homeProb * 100)}%
                </span>
                <span className="text-[11px] text-[#cbd5e1] font-bold tabular-nums">
                  {formatOddsWithAt(selectedStatsMatch.bookmakerOdds.home)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0B1923] border border-[#1A2E3E]">
                <span className="text-[#94a3b8] block text-[10px]">X (Draw)</span>
                <span className="text-lg font-bold text-[#F8FAFC] block tabular-nums">
                  {Math.round(selectedStatsMatch.fairOdds.drawProb * 100)}%
                </span>
                <span className="text-[11px] text-[#cbd5e1] font-bold tabular-nums">
                  {formatOddsWithAt(selectedStatsMatch.bookmakerOdds.draw)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0B1923] border border-[#1A2E3E]">
                <span className="text-[#94a3b8] block text-[10px]">2 (Away)</span>
                <span className="text-lg font-bold text-[#F8FAFC] block tabular-nums">
                  {Math.round(selectedStatsMatch.fairOdds.awayProb * 100)}%
                </span>
                <span className="text-[11px] text-[#cbd5e1] font-bold tabular-nums">
                  {formatOddsWithAt(selectedStatsMatch.bookmakerOdds.away)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedStatsMatch(null);
                  setActiveTab('analysis');
                }}
                className="flex-1 py-2.5 rounded-xl text-xs font-semibold text-[#08131A] bg-[#2EE59D] hover:bg-[#26c988] transition-colors text-center cursor-pointer"
              >
                {isBg ? 'Отвори Poisson Терминал →' : 'Open Poisson Terminal →'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedStatsMatch(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#94a3b8] hover:text-white bg-[#0F202D] hover:bg-[#162D3F] transition-colors cursor-pointer"
              >
                {t.closeBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
