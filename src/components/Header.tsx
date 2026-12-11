import { useEffect, useRef, useState } from 'react';
import { ActiveTab, Language, Match } from '../types';
import { BrandLogo } from './BrandLogo';
import { UserProfile } from './JoinOddspiraModal';
import { useOddsFormat, OddsFormat, formatLocalKickoffTime } from '../utils/oddsFormat';

interface HeaderProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  onOpenSearch: () => void;
  onOpenJoinModal: () => void;
  onOpenAdmin?: () => void;
  currentUser?: UserProfile | null;
  onLogout?: () => void;
  matches?: Match[];
  onOpenMatch?: (match: Match) => void;
}

type DropdownGroup = 'radar' | 'matches' | 'terminal' | 'verified';

export function Header({
  activeTab,
  setActiveTab,
  language,
  setLanguage,
  onOpenSearch,
  onOpenJoinModal,
  onOpenAdmin,
  currentUser,
  onLogout,
  matches = [],
  onOpenMatch,
}: HeaderProps) {
  const { format: oddsFormat, setFormat: setOddsFormat, formatOdds } = useOddsFormat();
  const [openDropdown, setOpenDropdown] = useState<DropdownGroup | null>(null);
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const navRef = useRef<HTMLDivElement | null>(null);

  const [readAlertIds, setReadAlertIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('oddspira_read_alerts_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setIsAlertsOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isBg = language === 'bg';

  // Build live notifications from active matches and +EV signals
  const liveNotifications = matches
    .filter((m) => m.status === 'LIVE' || Boolean(m.valueBetDetected))
    .slice(0, 6)
    .map((m) => {
      const ev = m.valueBetDetected?.evPercent || 5.4;
      const sel = m.valueBetDetected?.selection;
      const pickName =
        sel === 'home'
          ? `1 (${m.homeTeam})`
          : sel === 'away'
          ? `2 (${m.awayTeam})`
          : sel === 'draw'
          ? isBg
            ? 'Равенство (X)'
            : 'Draw (X)'
          : isBg
          ? 'Над 2.5 Гола'
          : 'Over 2.5 Goals';
      const baseOver25Fair =
        m.fairOdds.fairOver25Odds || Number((1 / Math.max(0.2, m.fairOdds.over25Prob)).toFixed(2));
      const pickOdd =
        sel === 'home'
          ? m.bookmakerOdds.home
          : sel === 'away'
          ? m.bookmakerOdds.away
          : sel === 'draw'
          ? m.bookmakerOdds.draw
          : m.bookmakerOdds.over25 || Number((baseOver25Fair * (1 + ev / 100)).toFixed(2));
      const fairOdd = Number((pickOdd / (1 + ev / 100)).toFixed(2));

      const isLive = m.status === 'LIVE';
      return {
        id: `alert-${m.id}-${m.homeScore}-${m.awayScore}`,
        matchObj: m,
        tag: isLive
          ? `${isBg ? 'НА ЖИВО' : 'LIVE'} ${m.minute || 1}' (${m.homeScore} - ${m.awayScore})`
          : `+${ev.toFixed(1)}% +EV`,
        match: `${m.homeTeam} vs ${m.awayTeam}`,
        league: m.league,
        pick: isBg
          ? `${pickName} · Коеф. ${formatOdds(pickOdd)} (Fair ${formatOdds(fairOdd)})`
          : `${pickName} · Odds ${formatOdds(pickOdd)} (Fair ${formatOdds(fairOdd)})`,
        time: isLive
          ? isBg
            ? 'Сега'
            : 'Now'
          : formatLocalKickoffTime(m.kickoffIso, m.startTime, language),
      };
    });

  const unreadAlerts = liveNotifications.filter((al) => !readAlertIds.includes(al.id));
  const unreadCount = unreadAlerts.length;

  const markAlertRead = (id: string) => {
    setReadAlertIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id].slice(-60);
      try {
        localStorage.setItem('oddspira_read_alerts_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const markAllAlertsRead = () => {
    const allIds = liveNotifications.map((a) => a.id);
    setReadAlertIds((prev) => {
      const next = Array.from(new Set([...prev, ...allIds])).slice(-60);
      try {
        localStorage.setItem('oddspira_read_alerts_v1', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleGoHome = () => {
    setOpenDropdown(null);
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTo = (tab: ActiveTab) => {
    setOpenDropdown(null);
    setActiveTab(tab);
  };

  const cycleOddsFormat = () => {
    const order: OddsFormat[] = ['DEC', 'US', 'UK'];
    const idx = order.indexOf(oddsFormat);
    setOddsFormat(order[(idx + 1) % order.length]);
  };

  // Active group detection for the 5 core sections
  const isRadarActive = activeTab === 'radar-48h' || activeTab === 'dropping-odds';
  const isMatchesActive =
    activeTab === 'live' || activeTab === 'matches' || activeTab === 'competitions';
  const isTerminalActive =
    activeTab === 'analysis' ||
    activeTab === 'poisson' ||
    activeTab === 'tools' ||
    activeTab === 'calculators';
  const isVerifiedActive = activeTab === 'recap' || activeTab === 'vip';
  const isBetsActive = activeTab === 'bets' || activeTab === 'bankroll';
  const isLearnActive = activeTab === 'learn';

  const t = isBg
    ? {
        tagline: 'Количествен футболен анализ & No-Vig радар',
        radar: 'Радар',
        radar48h: '48-Hour Quick Radar',
        radar48hSub: 'Топ серии L10, Poisson вероятности & Data Traps',
        droppingOdds: 'Dropping Odds',
        droppingOddsSub: 'Рязко движение на линии и Sharp потоци',
        matches: 'Мачове',
        liveFixtures: 'На живо & Програма',
        liveFixturesSub: 'Резултати в реално време и +EV филтри',
        leagues: 'Лиги & Класирания',
        leaguesSub: 'Топ европейски и световни първенства',
        terminal: 'Терминал',
        masterAnalysis: 'Master Analysis',
        masterAnalysisSub: 'Bivariate Poisson, Dixon-Coles & Shin No-Vig',
        calculators: '5 Quant Калкулатора',
        calculatorsSub: 'No-Vig, EV, Kelly, Parlay & Monte Carlo',
        verified: 'Верифицирани',
        dailyRecap: '24ч Дневен Одит',
        dailyRecapSub: 'Пълна прозрачност с FT резултати (HIT & MISS)',
        trackRecordVip: 'Track Record & VIP',
        trackRecordVipSub: 'Пълен архив на модела и Telegram канал',
        myBets: 'Залози',
        guides: 'Ръководства',
        search: 'Търсене',
        logout: 'Изход',
        login: 'Вход',
        homeTitle: 'Oddspira — Начална страница',
        searchTitle: 'Търсене на мач, отбор или играч',
        alertsTitle: 'ИЗВЕСТИЯ НА ЖИВО & +EV СИГНАЛИ',
        markRead: 'Прочетени ✓',
        noAlerts: 'Няма нови известия в момента.',
        oddsTitle: 'Формат на коефициентите (DEC / US / UK)',
      }
    : {
        tagline: 'Quantitative Football Analytics & No-Vig Radar',
        radar: 'Radar',
        radar48h: '48-Hour Quick Radar',
        radar48hSub: 'Top L10 streaks, Poisson probabilities & Data Traps',
        droppingOdds: 'Dropping Odds',
        droppingOddsSub: 'Sharp line movement & market anomalies',
        matches: 'Matches',
        liveFixtures: 'Live & Fixtures',
        liveFixturesSub: 'Real-time scores, xG & +EV filters',
        leagues: 'Leagues & Standings',
        leaguesSub: 'Global competitions & league tables',
        terminal: 'Terminal',
        masterAnalysis: 'Master Analysis',
        masterAnalysisSub: 'Bivariate Poisson, Dixon-Coles & Shin No-Vig',
        calculators: '5 Quant Calculators',
        calculatorsSub: 'No-Vig, EV, Kelly, Parlay & Monte Carlo',
        verified: 'Verified',
        dailyRecap: '24h Daily Recap',
        dailyRecapSub: 'Full FT transparency: every HIT & MISS logged',
        trackRecordVip: 'Track Record & VIP',
        trackRecordVipSub: 'Full verified archive & Telegram feed',
        myBets: 'My Bets',
        guides: 'Guides',
        search: 'Search',
        logout: 'Log out',
        login: 'Sign in',
        homeTitle: 'Oddspira — Home',
        searchTitle: 'Search matches, teams or players',
        alertsTitle: 'LIVE ALERTS & +EV SIGNALS',
        markRead: 'Mark read ✓',
        noAlerts: 'No new alerts right now.',
        oddsTitle: 'Odds Format (DEC / US / UK)',
      };

  const dropdownMenus: Record<
    DropdownGroup,
    { label: string; isActive: boolean; items: { tab: ActiveTab; title: string; sub: string; badge?: string }[] }
  > = {
    radar: {
      label: t.radar,
      isActive: isRadarActive,
      items: [
        { tab: 'radar-48h', title: t.radar48h, sub: t.radar48hSub, badge: '48H' },
        { tab: 'dropping-odds', title: t.droppingOdds, sub: t.droppingOddsSub, badge: 'SHARP' },
      ],
    },
    matches: {
      label: t.matches,
      isActive: isMatchesActive,
      items: [
        { tab: 'live', title: t.liveFixtures, sub: t.liveFixturesSub },
        { tab: 'competitions', title: t.leagues, sub: t.leaguesSub },
      ],
    },
    terminal: {
      label: t.terminal,
      isActive: isTerminalActive || isLearnActive,
      items: [
        { tab: 'analysis', title: t.masterAnalysis, sub: t.masterAnalysisSub, badge: 'QUANT' },
        { tab: 'tools', title: t.calculators, sub: t.calculatorsSub },
        {
          tab: 'learn',
          title: t.guides,
          sub: isBg
            ? 'Методология: Bivariate Poisson, No-Vig & Kelly'
            : 'Methodology: Bivariate Poisson, No-Vig & Kelly',
        },
      ],
    },
    verified: {
      label: t.verified,
      isActive: isVerifiedActive,
      items: [
        { tab: 'recap', title: t.dailyRecap, sub: t.dailyRecapSub, badge: '24H' },
        { tab: 'vip', title: t.trackRecordVip, sub: t.trackRecordVipSub },
      ],
    },
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 w-full bg-[#08131A]/92 backdrop-blur-md border-b border-[#182633] select-none shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
        {/* Subtle luminous emerald hairline bridging Header into Neon Grid Hero */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#2EE59D]/45 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.22] oddspira-neon-grid"
          aria-hidden="true"
        />
        <div className="relative max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 h-[60px] md:h-[72px] flex items-center justify-between gap-3 lg:gap-5">
          {/* Oddspira Brand Logo (Full ODDSPIRA clearly visible on mobile & desktop) */}
          <button
            type="button"
            onClick={handleGoHome}
            className="flex items-center text-left whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity duration-150 focus:outline-none cursor-pointer"
            title={t.homeTitle}
          >
            <BrandLogo showSubtitle={false} tagline={t.tagline} className="h-8 sm:h-9 xl:h-10" />
          </button>

          {/* Desktop 5-Section Navigation with Clean Dropdown Submenus */}
          <nav
            ref={navRef}
            aria-label="Primary Navigation"
            className="hidden md:flex items-center justify-center flex-1 min-w-0 px-2 h-full text-[13px] xl:text-sm font-medium gap-1.5 lg:gap-2.5 xl:gap-4"
          >
            {(['radar', 'matches', 'terminal', 'verified'] as DropdownGroup[]).map((groupKey) => {
              const group = dropdownMenus[groupKey];
              const isOpen = openDropdown === groupKey;
              return (
                <div
                  key={groupKey}
                  className="relative h-full flex items-center shrink-0"
                  onMouseEnter={() => setOpenDropdown(groupKey)}
                  onMouseLeave={() => setOpenDropdown((cur) => (cur === groupKey ? null : cur))}
                >
                  <button
                    type="button"
                    onClick={() => setOpenDropdown((cur) => (cur === groupKey ? null : groupKey))}
                    aria-expanded={isOpen}
                    className={`relative h-full flex items-center gap-1 px-2 lg:px-3 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                      group.isActive
                        ? 'text-[#2EE59D] font-semibold'
                        : 'text-[#94a3b8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span>{group.label}</span>
                    <svg
                      className={`w-3.5 h-3.5 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#2EE59D]' : 'opacity-70'
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                    {group.isActive && (
                      <span className="absolute bottom-0 left-2 right-2 h-[2.5px] bg-[#2EE59D] rounded-t-sm" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="absolute left-0 top-[68px] w-72 rounded-xl bg-[#0B1923] border border-[#1E3342] shadow-[0_18px_50px_rgba(0,0,0,0.75)] p-1.5 z-50">
                      {group.items.map((item) => {
                        const itemActive =
                          activeTab === item.tab ||
                          (item.tab === 'live' && activeTab === 'matches') ||
                          (item.tab === 'analysis' && activeTab === 'poisson') ||
                          (item.tab === 'tools' && activeTab === 'calculators');
                        return (
                          <button
                            key={item.tab}
                            type="button"
                            onClick={() => navigateTo(item.tab)}
                            className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer flex flex-col gap-0.5 ${
                              itemActive
                                ? 'bg-[#2EE59D]/12 border border-[#2EE59D]/35'
                                : 'hover:bg-[#112433] border border-transparent'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`text-xs font-bold ${
                                  itemActive ? 'text-[#2EE59D]' : 'text-[#F8FAFC]'
                                }`}
                              >
                                {item.title}
                              </span>
                              {item.badge && (
                                <span className="px-1.5 py-0.5 rounded bg-[#08131A] border border-[#243B4D] text-[9px] font-mono font-bold text-[#2EE59D]">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-[#8FA3B8] leading-snug">
                              {item.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* 5. My Bets */}
            <button
              type="button"
              onClick={() => navigateTo('bets')}
              className={`relative h-full flex items-center px-2 lg:px-3 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                isBetsActive
                  ? 'text-[#2EE59D] font-semibold'
                  : 'text-[#94a3b8] hover:text-[#F8FAFC]'
              }`}
            >
              <span>{t.myBets}</span>
              {isBetsActive && (
                <span className="absolute bottom-0 left-2 right-2 h-[2.5px] bg-[#2EE59D] rounded-t-sm" />
              )}
            </button>
          </nav>

          {/* Right Controls: Guides Icon · Search · Odds Format · Alerts · Admin · Compact Lang · Profile/Login */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Guides Clean Icon with Tooltip */}
            <button
              type="button"
              onClick={() => navigateTo('learn')}
              className={`hidden md:inline-flex items-center justify-center w-8 h-8 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                isLearnActive
                  ? 'bg-[#2EE59D]/12 border-[#2EE59D]/40 text-[#2EE59D]'
                  : 'border-transparent text-[#94a3b8] hover:text-[#F8FAFC] hover:bg-[#0F202D] hover:border-[#1E3342]'
              }`}
              title={t.guides}
              aria-label={t.guides}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </button>

            {/* Global Search Trigger */}
            <button
              type="button"
              onClick={onOpenSearch}
              className="flex items-center justify-center w-8 h-8 rounded-lg text-[#94a3b8] hover:text-[#F8FAFC] hover:bg-[#0F202D] border border-transparent hover:border-[#1E3342] transition-colors cursor-pointer shrink-0"
              title={t.searchTitle}
              aria-label={t.searchTitle}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.1"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            {/* Odds Format Switcher: Segmented on lg+, compact cycle button on mobile/tablet */}
            <div
              className="hidden lg:inline-flex items-center rounded-lg bg-[#0B1923] border border-[#1E3342] p-0.5 font-mono text-[10px] font-bold tabular-nums"
              title={t.oddsTitle}
              role="group"
              aria-label={t.oddsTitle}
            >
              {(['DEC', 'US', 'UK'] as OddsFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setOddsFormat(fmt)}
                  className={`px-1.5 py-1 rounded-md transition-colors cursor-pointer ${
                    oddsFormat === fmt
                      ? 'bg-[#2EE59D] text-[#08131A]'
                      : 'text-[#8FA3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={cycleOddsFormat}
              className="lg:hidden px-2 h-8 rounded-lg bg-[#0B1923] border border-[#1E3342] text-[10px] font-mono font-bold text-[#2EE59D] tabular-nums hover:border-[#2EE59D]/60 transition-colors cursor-pointer"
              title={t.oddsTitle}
            >
              {oddsFormat}
            </button>

            {/* Live Alerts Bell (Hidden on extra-narrow mobile to keep top bar uncluttered) */}
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setIsAlertsOpen((prev) => !prev)}
                className="relative flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#0B1923] hover:bg-[#112433] border border-[#1E3342] text-xs font-mono text-white cursor-pointer"
                title={t.alertsTitle}
                aria-label={t.alertsTitle}
              >
                <svg
                  className="w-3.5 h-3.5 text-[#cbd5e1]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                {unreadCount > 0 ? (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#2EE59D] text-[#08131A] text-[10px] font-black tabular-nums">
                    {unreadCount}
                  </span>
                ) : (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#152837] text-[#8FA3B8] text-[10px] font-bold tabular-nums">
                    0
                  </span>
                )}
              </button>

              {isAlertsOpen && (
                <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[64px] sm:top-auto sm:mt-2 w-auto sm:w-96 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#0B1923] border border-[#2EE59D]/45 shadow-2xl p-3.5 z-50 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-[#1A2E3E] pb-2">
                    <span className="text-[10px] font-mono font-bold uppercase text-[#2EE59D]">
                      {t.alertsTitle} ({unreadCount})
                    </span>
                    <div className="flex items-center gap-2.5">
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAlertsRead}
                          className="text-[10px] font-semibold text-[#2EE59D] hover:underline cursor-pointer"
                        >
                          {t.markRead}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsAlertsOpen(false)}
                        className="text-xs text-[#8FA3B8] hover:text-white cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {liveNotifications.length > 0 ? (
                    <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                      {liveNotifications.map((al) => {
                        const isRead = readAlertIds.includes(al.id);
                        return (
                          <div
                            key={al.id}
                            onClick={() => {
                              markAlertRead(al.id);
                              setIsAlertsOpen(false);
                              if (onOpenMatch) {
                                onOpenMatch(al.matchObj);
                              } else {
                                setActiveTab('live');
                              }
                            }}
                            className={`p-2.5 rounded-xl border cursor-pointer transition-colors ${
                              isRead
                                ? 'bg-[#08131A]/70 border-[#162634] opacity-70 hover:opacity-100'
                                : 'bg-[#0E1E2B] hover:bg-[#142A3B] border-[#213B4F]'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono">
                              <span className="text-[#2EE59D] font-bold">{al.tag}</span>
                              <span className="text-[#64748b] tabular-nums">{al.time}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2 mt-0.5">
                              <div className="text-xs font-bold text-[#F8FAFC] truncate">
                                {al.match}
                              </div>
                              <span className="text-[10px] text-[#8FA3B8] shrink-0">
                                {al.league}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-[#cbd5e1] mt-0.5 tabular-nums">
                              {al.pick}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-6 text-center text-xs text-[#8FA3B8]">{t.noAlerts}</div>
                  )}
                </div>
              )}
            </div>

            {/* Admin Control Button (Only shown for admins) */}
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="flex items-center justify-center w-8 h-8 md:w-auto md:h-auto md:px-2 md:py-1.5 rounded-lg bg-[#0D211B] hover:bg-[#133228] border border-[#2EE59D]/40 text-[11px] font-mono font-bold text-[#2EE59D] transition-colors cursor-pointer whitespace-nowrap"
                title="Admin Panel"
              >
                <span aria-hidden="true">⚙</span>
                <span className="hidden lg:inline ml-1">Admin</span>
              </button>
            )}

            {/* Compact Language Selector (EN / BG / etc. — 12 Global Markets) */}
            <div className="relative inline-flex items-center shrink-0">
              <select
                aria-label="Language selection"
                title="Select Platform Language (12 Global Markets)"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="bg-[#0B1923] border border-[#1E3342] rounded-lg px-2 h-8 text-[11px] font-mono font-bold text-[#F8FAFC] focus:outline-none focus:border-[#2EE59D] cursor-pointer hover:border-[#2D4A60] transition-colors w-[54px] text-center"
              >
                <option value="bg">BG</option>
                <option value="en">EN</option>
                <option value="es">ES</option>
                <option value="de">DE</option>
                <option value="it">IT</option>
                <option value="pt">PT</option>
                <option value="fr">FR</option>
                <option value="tr">TR</option>
                <option value="pl">PL</option>
                <option value="el">EL</option>
                <option value="ro">RO</option>
                <option value="ru">RU</option>
              </select>
            </div>

            {/* Profile / Login Button */}
            {currentUser ? (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('bets')}
                  className="flex items-center gap-1.5 px-2 md:px-2.5 h-8 md:h-auto md:py-1.5 rounded-lg bg-[#0D211B] border border-[#2EE59D]/40 text-xs font-semibold text-[#F8FAFC] hover:border-[#2EE59D] transition-colors cursor-pointer"
                  title={currentUser.name}
                >
                  <span className="w-5 h-5 rounded-full bg-[#2EE59D] text-[#08131A] font-black text-[10px] flex items-center justify-center uppercase shrink-0">
                    {currentUser.name.charAt(0)}
                  </span>
                  <span className="hidden md:inline max-w-[90px] truncate">{currentUser.name}</span>
                </button>
                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="hidden sm:inline-flex px-2 py-1.5 rounded-lg bg-[#0B1923] border border-[#1E3342] hover:border-red-500/40 text-[11px] font-medium text-[#8FA3B8] hover:text-red-300 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.logout}
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenJoinModal}
                className="flex items-center justify-center gap-1.5 w-8 h-8 md:w-auto md:h-auto md:px-3.5 md:py-2 rounded-lg font-semibold text-xs text-[#08131A] bg-[#2EE59D] hover:bg-[#26c988] transition-colors whitespace-nowrap cursor-pointer active:scale-[0.98]"
                title={t.login}
                aria-label={t.login}
              >
                <svg
                  className="w-4 h-4 md:hidden"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2.2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <span className="hidden md:inline tracking-tight font-bold">
                  {isBg ? 'Вход / Регистрация' : 'Join Oddspira'}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Single-bar responsive header spacer */}
      <div className="h-[60px] md:h-[72px] w-full shrink-0" aria-hidden="true" />
    </>
  );
}
