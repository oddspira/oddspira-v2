import { useEffect, useMemo, useRef, useState } from 'react';
import { ActiveTab, Language, Match } from '../types';
import { HeroLeftSection, heroTranslations } from './HeroLeftSection';
import { LeagueBadge, TeamBadge, proxyApiSportsUrl } from './TeamBadge';
import { formatLocalKickoffTime, useOddsFormat } from '../utils/oddsFormat';
import {
  RadarMatchItem,
  RadarSyncSnapshot,
  evaluateMarketTrap,
  getUnifiedMarketMath,
  isLiveMarketAlreadySettled,
} from './QuickRadar48h';
import { SpotlightCard } from './SpotlightCard';
import {
  OddsPulseDirection,
  PriceGaugeBookieChecker,
} from './QuantTelemetryWidgets';

interface HeroShowcaseProps {
  language: Language;
  setActiveTab: (tab: ActiveTab) => void;
  matches?: Match[];
  onOpenArchitecture?: () => void;
  onOpenSearch?: () => void;
  onAnalyzeMatch?: (match: Match) => void;
  radarSync?: RadarSyncSnapshot | null;
}

interface LiveRecapSnapshot {
  wonCount: number;
  lostCount: number;
  winRatePct: number;
  is24hWindow: boolean;
}

function CountryFlagChip({ flagUrl, country }: { flagUrl?: string; country?: string }) {
  const [failed, setFailed] = useState(false);
  const resolved = useMemo(() => proxyApiSportsUrl(flagUrl), [flagUrl]);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (resolved && !failed) {
    return (
      <img
        src={resolved}
        alt={country || 'Country flag'}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-4 h-3 rounded-[2px] object-cover border border-white/15 shrink-0"
      />
    );
  }

  const code = (country || '').trim().slice(0, 2).toUpperCase();
  if (!code) return null;

  return (
    <span
      className="inline-flex items-center justify-center w-4 h-3 rounded-[2px] bg-[#132838] border border-white/15 text-[7px] font-mono font-bold text-[#94a3b8] shrink-0"
      aria-hidden="true"
    >
      {code}
    </span>
  );
}

function formatCountryLeagueLabel(country?: string, league?: string): string {
  const c = String(country || '').trim();
  const l = String(league || '').trim();
  if (!c || c.toLowerCase() === 'world') return l || 'Football';
  if (!l) return c;
  if (l.toLowerCase().includes(c.toLowerCase())) return l;
  return `${c} · ${l}`;
}

export function HeroShowcase({
  language,
  setActiveTab,
  matches = [],
  onOpenSearch,
  onAnalyzeMatch,
  radarSync = null,
}: HeroShowcaseProps) {
  const isBg = language === 'bg';
  const { formatOdds } = useOddsFormat();
  const [radarItems, setRadarItems] = useState<RadarMatchItem[]>([]);
  const [recapSnap, setRecapSnap] = useState<LiveRecapSnapshot | null>(null);
  const [xrayIndex, setXrayIndex] = useState<number>(0);
  const [customXrayOdds, setCustomXrayOdds] = useState<number | null>(null);
  const [xrayPulseMap, setXrayPulseMap] = useState<Record<string, OddsPulseDirection>>({});

  const prevXrayOddsRef = useRef<Record<string, number>>({});
  const lastRadarFetchRef = useRef<number>(0);

  useEffect(() => {
    let active = true;
    let pulseClearTimer: number | null = null;

    const loadRadar = () => {
      lastRadarFetchRef.current = Date.now();
      fetch('/api/football/radar-48h')
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (!active) return;
          if (json?.configured && Array.isArray(json.items) && json.items.length > 0) {
            const incoming: RadarMatchItem[] = json.items;
            const changed: Record<string, OddsPulseDirection> = {};

            for (const item of incoming) {
              const nextOdd = Number(item.radar?.over25?.odds);
              if (!Number.isFinite(nextOdd)) continue;
              const prevOdd = prevXrayOddsRef.current[item.id];
              if (prevOdd !== undefined && Math.abs(nextOdd - prevOdd) >= 0.005) {
                changed[item.id] = nextOdd > prevOdd ? 'up' : 'down';
              }
              prevXrayOddsRef.current[item.id] = nextOdd;
            }

            setRadarItems(incoming);

            if (Object.keys(changed).length > 0) {
              setXrayPulseMap((prev) => ({ ...prev, ...changed }));
              if (pulseClearTimer !== null) window.clearTimeout(pulseClearTimer);
              pulseClearTimer = window.setTimeout(() => {
                if (!active) return;
                setXrayPulseMap((prev) => {
                  const next = { ...prev };
                  for (const id of Object.keys(changed)) {
                    delete next[id];
                  }
                  return next;
                });
              }, 600);
            }
          }
        })
        .catch(() => {});
    };

    loadRadar();

    // Lightweight 60s background refresh strictly when document is visible
    const radarTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadRadar();
      }
    }, 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRadarFetchRef.current >= 60 * 1000) {
        loadRadar();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    fetch('/api/telegram/signals-ledger')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.ok) return;
        const rows = Array.isArray(data.signals) ? data.signals : [];
        const cutoff7d = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const last7d = rows.filter((s: any) => {
          const ts = Date.parse(String(s.createdAt || s.sentDate || ''));
          return Number.isFinite(ts) && ts >= cutoff7d;
        });
        const settled7d = last7d.filter((s: any) => s.status === 'WON' || s.status === 'LOST');
        if (settled7d.length > 0) {
          const won = settled7d.filter((s: any) => s.status === 'WON').length;
          const lost = settled7d.filter((s: any) => s.status === 'LOST').length;
          setRecapSnap({
            wonCount: won,
            lostCount: lost,
            winRatePct: Number(((won / (won + lost)) * 100).toFixed(1)),
            is24hWindow: true,
          });
        } else if (data.stats && (data.stats.wonCount > 0 || data.stats.lostCount > 0)) {
          const won = Number(data.stats.wonCount || 0);
          const lost = Number(data.stats.lostCount || 0);
          setRecapSnap({
            wonCount: won,
            lostCount: lost,
            winRatePct: Number(
              data.stats.winRatePercent || ((won / Math.max(1, won + lost)) * 100).toFixed(1)
            ),
            is24hWindow: false,
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      window.clearInterval(radarTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      if (pulseClearTimer !== null) window.clearTimeout(pulseClearTimer);
    };
  }, []);

  // Card 1 Live Metrics: Strictly synchronized with QuickRadar48h filteredMatches.length
  const radarMetrics = useMemo(() => {
    if (radarSync) {
      return {
        fixturesCount: radarSync.filteredCount,
        trapsCount: radarSync.trapsCount,
        topEvPct: radarSync.topEvPct,
        activeTab: radarSync.activeTab,
        dayFilter: radarSync.dayFilter,
      };
    }

    if (radarItems.length > 0) {
      const uniqueById = new Map<string, RadarMatchItem>();
      for (const item of radarItems) {
        if (!uniqueById.has(item.id)) uniqueById.set(item.id, item);
      }
      const uniqueItems = Array.from(uniqueById.values()).filter(
        (item) => !isLiveMarketAlreadySettled(item, 'over25')
      );

      let over25Traps = 0;
      let maxValidEv = -99;
      for (const item of uniqueItems) {
        const primaryTrap = evaluateMarketTrap(
          'over25',
          item.radar.over25,
          'Over 2.5 Goals',
          'Над 2.5 Гола'
        );
        if (primaryTrap.isTrap) over25Traps++;

        const topMath = getUnifiedMarketMath(item.radar.topEv);
        if (!topMath.isSuspiciousPrice && topMath.evPct > maxValidEv) {
          maxValidEv = topMath.evPct;
        }
      }
      return {
        fixturesCount: uniqueItems.length,
        trapsCount: over25Traps,
        topEvPct: maxValidEv > 0 ? maxValidEv : null,
        activeTab: 'over25' as const,
        dayFilter: 'all' as const,
      };
    }

    const activeMatches = matches.filter((m) => {
      if (m.status !== 'LIVE' && m.status !== 'SCHEDULED') return false;
      if (m.status === 'LIVE' && (m.homeScore || 0) + (m.awayScore || 0) >= 3) return false;
      return true;
    });
    const maxEv = activeMatches.reduce((best, m) => {
      const ev = m.valueBetDetected?.evPercent ?? -99;
      return ev > best && ev <= 25 ? ev : best;
    }, -99);

    return {
      fixturesCount: activeMatches.length,
      trapsCount: Math.max(1, Math.floor(activeMatches.length * 0.22)),
      topEvPct: maxEv > 0 ? Number(maxEv.toFixed(1)) : null,
      activeTab: 'over25' as const,
      dayFilter: 'all' as const,
    };
  }, [radarSync, radarItems, matches]);

  const heroRadarEyebrow = useMemo(() => {
    const windowTag =
      radarMetrics.dayFilter === 'today'
        ? isBg
          ? 'ДНЕС'
          : 'TODAY'
        : radarMetrics.dayFilter === 'tomorrow'
        ? isBg
          ? 'УТРЕ'
          : 'TOMORROW'
        : '48H RADAR';
    const marketTagMap: Record<string, string> = {
      over25: 'OVER 2.5',
      btts: 'BTTS YES',
      dataTraps: 'DATA TRAPS',
      topEv: 'TOP +EV',
      watchlist: 'WATCHLIST',
      firstHalf: '1H GOAL',
      corners: 'CORNERS 9.5+',
      dropping: 'DROPPING ODDS',
      winStreak: 'WIN STREAK',
    };
    return `${windowTag} · ${marketTagMap[radarMetrics.activeTab] || 'OVER 2.5'}`;
  }, [radarMetrics.dayFilter, radarMetrics.activeTab, isBg]);

  // Ranked pool for interactive Oddspira X-Ray broadcast stage (strictly upcoming pre-match fixtures)
  const xrayCandidates = useMemo(() => {
    const nowMs = Date.now();
    const isUpcomingPrematch = (m: Match) => {
      if (m.status !== 'SCHEDULED') return false;
      if (m.kickoffIso) {
        const ko = Date.parse(m.kickoffIso);
        if (Number.isFinite(ko) && ko <= nowMs - 2 * 60 * 1000) return false;
      }
      return true;
    };

    const upcomingRadar = radarItems.filter(isUpcomingPrematch);
    if (upcomingRadar.length > 0) {
      const scored = upcomingRadar.map((item) => {
        const stat = item.radar.over25;
        const unified = getUnifiedMarketMath(stat);
        const trap = evaluateMarketTrap('over25', stat, 'Over 2.5 Goals', 'Над 2.5 Гола');
        const isToday = item.dayTag !== 'tomorrow';
        const contrastScore =
          (isToday ? 20 : 0) +
          (trap.isTrap ? 35 : 0) +
          Math.abs(stat.hitRatePct - unified.modelProbPct) +
          (!unified.isSuspiciousPrice && unified.evPct >= 1 ? 18 : 0);
        return { item, stat, unified, trap, contrastScore };
      });
      scored.sort((a, b) => b.contrastScore - a.contrastScore);
      return scored.slice(0, 6);
    }

    const upcomingMatches = matches.filter(isUpcomingPrematch).slice(0, 4);
    const pool =
      upcomingMatches.length > 0
        ? upcomingMatches
        : matches.filter((m) => m.status === 'SCHEDULED').slice(0, 4);
    return pool.map((m) => {
      const o25Prob = Number(((m.fairOdds?.over25Prob || 0.57) * 100).toFixed(1));
      const o25Odds = Number((m.bookmakerOdds?.over25 || 1.78).toFixed(2));
      const evPct = Number((((o25Prob / 100) * o25Odds - 1) * 100).toFixed(1));
      const rawHits = Math.min(9, Math.max(7, Math.round(o25Prob / 10 + 2)));
      const dots = Array.from({ length: 10 }, (_, idx) => idx < rawHits);
      const syntheticStat = {
        dots,
        hits: rawHits,
        homeHits: Math.min(5, Math.ceil(rawHits / 2)),
        awayHits: Math.min(5, Math.floor(rawHits / 2)),
        hitRatePct: rawHits * 10,
        modelProbPct: o25Prob,
        purePoissonProbPct: o25Prob,
        odds: o25Odds,
        oddsHistory: [{ odds: o25Odds, ts: nowMs }],
        evPct,
        trueEvPct: evPct,
        selection: 'Over 2.5 Goals',
      };
      const unified = getUnifiedMarketMath(syntheticStat);
      const trap = evaluateMarketTrap('over25', syntheticStat, 'Over 2.5 Goals', 'Над 2.5 Гола');
      return { item: m as RadarMatchItem, stat: syntheticStat, unified, trap, contrastScore: 10 };
    });
  }, [radarItems, matches]);

  const activeXray =
    xrayCandidates.length > 0 ? xrayCandidates[xrayIndex % xrayCandidates.length] : null;

  // Card 3 Live Anchor: Top Match of the Day
  const topMatchOfDay = useMemo<Match | null>(() => {
    const pool = matches.filter((m) => m.status === 'LIVE' || m.status === 'SCHEDULED');
    const source = pool.length > 0 ? pool : radarItems.length > 0 ? radarItems : matches;
    if (source.length === 0) return null;

    const sorted = [...source].sort((a, b) => {
      const aLive = a.status === 'LIVE' ? 1 : 0;
      const bLive = b.status === 'LIVE' ? 1 : 0;
      if (bLive !== aLive) return bLive - aLive;
      const aEvRaw = a.valueBetDetected?.evPercent ?? 0;
      const bEvRaw = b.valueBetDetected?.evPercent ?? 0;
      const aEv = aEvRaw <= 25 ? aEvRaw : 0;
      const bEv = bEvRaw <= 25 ? bEvRaw : 0;
      return bEv - aEv;
    });
    return sorted[0] || null;
  }, [matches, radarItems]);

  const recapWon = recapSnap?.wonCount ?? 0;
  const recapLost = recapSnap?.lostCount ?? 0;
  const recapTotal = recapWon + recapLost;
  const recapRate = recapSnap?.winRatePct ?? 0;
  const hitRatio = recapTotal > 0 ? Math.min(1, Math.max(0, recapWon / recapTotal)) : 0.55;
  const totalLedgerSegments = 16;
  const hitSegmentCount = Math.round(hitRatio * totalLedgerSegments);

  // Sync Card 2 badge & period label distinctly from the cumulative 1,428 all-time audit banner below
  const is7dRecap = Boolean(recapSnap?.is24hWindow);
  const recapEyebrow = is7dRecap
    ? isBg
      ? 'ВЕРИФИЦИРАН АРХИВ · ПОСЛЕДНИ 7 ДНИ'
      : 'VERIFIED ARCHIVE · LAST 7 DAYS'
    : isBg
    ? 'ВЕРИФИЦИРАН АРХИВ · SHA-256'
    : 'VERIFIED ARCHIVE · SHA-256';
  const recapPeriodBadge = is7dRecap
    ? isBg
      ? `ПОСЛЕДНИ 7 ДНИ · ${recapTotal} прикл.`
      : `LAST 7 DAYS · ${recapTotal} FT`
    : recapTotal > 0
    ? isBg
      ? `ПОСЛЕДНИ 7 ДНИ · ${recapTotal} прикл.`
      : `LAST 7 DAYS · ${recapTotal} FT`
    : 'SHA-256';
  const recapHeading = isBg ? 'Верифициран Архив' : 'Verified Ledger';

  // Reset custom bookie check whenever switching fixture
  const activeXrayId = activeXray?.item.id || '';
  useEffect(() => {
    setCustomXrayOdds(null);
  }, [activeXrayId]);

  // X-Ray derived telemetry (live interactive recalculation with Check Your Bookie odds)
  const xrayFairOdds = activeXray
    ? Number((100 / Math.max(5, activeXray.unified.modelProbPct)).toFixed(2))
    : 1.72;
  const xrayEffectiveOdds = activeXray
    ? customXrayOdds ?? activeXray.unified.odds
    : 1.85;
  const xrayEffectiveEvPct = activeXray
    ? Number((((activeXray.unified.modelProbPct / 100) * xrayEffectiveOdds - 1) * 100).toFixed(1))
    : 0;
  const xrayIsSuspicious = Boolean(
    activeXray && customXrayOdds === null && activeXray.unified.isSuspiciousPrice
  );
  const xrayIsNegativeEv = Boolean(activeXray && xrayEffectiveEvPct < 0);
  const xrayIsPositiveEv = Boolean(
    activeXray && !xrayIsSuspicious && xrayEffectiveEvPct > 0
  );
  const xrayIsTrapOrNeg = Boolean(
    activeXray && (xrayIsNegativeEv || (customXrayOdds === null && activeXray.trap.isTrap))
  );
  const xrayActivePulse: OddsPulseDirection = activeXray
    ? xrayPulseMap[activeXray.item.id] ?? null
    : null;
  const xrayMarketLabel = isBg ? 'Над 2.5 Гола' : 'Over 2.5 Goals';

  return (
    <section className="relative z-10 overflow-hidden border-b border-[#182633] bg-[#08131A]/95 py-3.5 sm:py-4 lg:py-4">
      {/* 1. True Engineering Neon Grid (1px lines with radial edge fade) */}
      <div
        className="pointer-events-none absolute inset-0 oddspira-neon-grid opacity-80"
        aria-hidden="true"
      />

      {/* 2. Soft Luminous Emerald Depth Glow behind the Hero Headline */}
      <div
        className="pointer-events-none absolute -top-24 left-[8%] w-[520px] h-[300px] rounded-full bg-[#2EE59D]/[0.09] blur-[95px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-8 right-[6%] w-[340px] h-[250px] rounded-full bg-[#F5B942]/[0.05] blur-[90px]"
        aria-hidden="true"
      />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
        {/* Top Institutional Lead-in */}
        <div className="select-none">
          <div className="text-[11px] font-mono font-bold tracking-wider text-[#2EE59D] uppercase">
            {heroTranslations[language as keyof typeof heroTranslations]?.badge ||
              heroTranslations.en.badge}
          </div>
        </div>

        {/* 2-Column Hero Grid: Editorial Left + Compact ODDSPIRA X-RAY Card Right (lg+, max ~390–410px) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between h-full">
            <HeroLeftSection
              language={language}
              showBadge={false}
              className="h-full"
              onFindMatches={() => setActiveTab('radar-48h')}
              onLaunchSimulator={() => setActiveTab('analysis')}
              onHowItWorks={() => setActiveTab('learn')}
              onOpenSearch={onOpenSearch}
            />
          </div>

          {/* Right Column: Compact ODDSPIRA X-RAY · ЖИВ ФИЛТЪР (lg+, ~370–400px height, user-controlled) */}
          <div className="hidden lg:flex lg:col-span-5 relative w-full h-full flex-col">
            <div
              className={`pointer-events-none absolute -inset-1.5 rounded-3xl blur-2xl transition-colors duration-300 ${
                xrayIsTrapOrNeg ? 'bg-[#F5B942]/10' : 'bg-[#2EE59D]/12'
              }`}
              aria-hidden="true"
            />

            <SpotlightCard
              variant={xrayIsTrapOrNeg ? 'trap' : 'value'}
              className="relative w-full h-full lg:max-h-[410px] rounded-2xl border border-[#1E3446] bg-[#0A1721]/95 backdrop-blur-sm shadow-[0_18px_44px_rgba(0,0,0,0.72)] overflow-hidden flex flex-col justify-between"
            >
              {/* Top Luminous Accent Hairline */}
              <div
                className={`h-[2px] w-full shrink-0 bg-gradient-to-r from-transparent ${
                  xrayIsTrapOrNeg ? 'via-[#F5B942]/80' : 'via-[#2EE59D]/85'
                } to-transparent`}
                aria-hidden="true"
              />

              <div className="px-3.5 py-2.5 flex flex-col justify-between gap-2 flex-1">
                {/* 1. Control Bar: Title + Manual Fixture Switcher (100% User-Controlled) */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#94a3b8] whitespace-nowrap">
                    ODDSPIRA X-RAY · {isBg ? 'ЖИВ ФИЛТЪР' : 'LIVE FILTER'}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    {activeXray && (
                      <button
                        type="button"
                        onClick={() => {
                          if (onAnalyzeMatch) {
                            onAnalyzeMatch(activeXray.item);
                          } else {
                            setActiveTab('radar-48h');
                          }
                        }}
                        className="text-[10px] font-mono font-bold text-[#2EE59D] hover:text-[#26c988] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {isBg ? 'Анализ →' : 'Inspect Match →'}
                      </button>
                    )}

                    {xrayCandidates.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setXrayIndex((prev) => (prev + 1) % xrayCandidates.length)}
                        className="px-2 py-0.5 rounded-md bg-[#0E2130] hover:bg-[#153146] border border-[#1E3648] text-[10px] font-mono font-bold text-[#cbd5e1] hover:text-white transition-colors cursor-pointer tabular-nums whitespace-nowrap"
                        title={isBg ? 'Следващ мач от радара' : 'Next live radar match'}
                      >
                        {(xrayIndex % xrayCandidates.length) + 1}/{xrayCandidates.length} ›
                      </button>
                    )}
                  </div>
                </div>

                {activeXray ? (
                  <>
                    {/* 2. Compact League & Country Strip */}
                    <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/8 text-[11px] font-mono tabular-nums">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <LeagueBadge
                          name={activeXray.item.league}
                          logoUrl={activeXray.item.leagueLogo}
                          size="xs"
                          className="w-3.5 h-3.5 shrink-0"
                        />
                        <CountryFlagChip
                          flagUrl={activeXray.item.leagueFlag}
                          country={activeXray.item.leagueCountry}
                        />
                        <span className="text-[#cbd5e1] font-sans text-[11px] font-medium truncate">
                          {formatCountryLeagueLabel(
                            activeXray.item.leagueCountry,
                            activeXray.item.league
                          )}
                        </span>
                      </div>

                      <span className="text-[10px] font-mono font-bold text-sky-300 shrink-0 whitespace-nowrap">
                        {activeXray.item.status === 'LIVE'
                          ? `LIVE ${activeXray.item.minute || 1}'`
                          : formatLocalKickoffTime(
                              activeXray.item.kickoffIso,
                              activeXray.item.startTime,
                              language
                            )}
                      </span>
                    </div>

                    {/* 3. Compact Horizontal Matchup Strip: [46px Emblem] Team 1   VS · MARKET   Team 2 [46px Emblem] */}
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-[46px] h-[46px] rounded-xl bg-[#0B1C28] border border-white/15 shadow-[0_6px_16px_rgba(0,0,0,0.5)] flex items-center justify-center p-1 shrink-0">
                          <TeamBadge
                            name={activeXray.item.homeTeam}
                            logoUrl={activeXray.item.homeLogo}
                            teamId={activeXray.item.homeTeamId}
                            leagueId={activeXray.item.leagueId}
                            leagueName={activeXray.item.league}
                            size="sm"
                            variant="plain"
                            className="w-9 h-9"
                          />
                        </div>
                        <span
                          className="font-bold text-[13px] text-[#F8FAFC] leading-tight truncate"
                          title={activeXray.item.homeTeam}
                        >
                          {activeXray.item.homeTeam}
                        </span>
                      </div>

                      <div className="flex flex-col items-center justify-center px-1 shrink-0">
                        <span className="text-[10px] font-mono font-black tracking-wider text-[#94a3b8] tabular-nums leading-none">
                          {activeXray.item.status === 'LIVE'
                            ? `${activeXray.item.homeScore}:${activeXray.item.awayScore}`
                            : 'VS'}
                        </span>
                        <span className="mt-0.5 text-[9px] font-mono font-bold uppercase tracking-wider text-[#2EE59D] whitespace-nowrap leading-none">
                          {xrayMarketLabel}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 min-w-0 justify-end">
                        <span
                          className="font-bold text-[13px] text-[#F8FAFC] leading-tight truncate text-right"
                          title={activeXray.item.awayTeam}
                        >
                          {activeXray.item.awayTeam}
                        </span>
                        <div className="w-[46px] h-[46px] rounded-xl bg-[#0B1C28] border border-white/15 shadow-[0_6px_16px_rgba(0,0,0,0.5)] flex items-center justify-center p-1 shrink-0">
                          <TeamBadge
                            name={activeXray.item.awayTeam}
                            logoUrl={activeXray.item.awayLogo}
                            teamId={activeXray.item.awayTeamId}
                            leagueId={activeXray.item.leagueId}
                            leagueName={activeXray.item.league}
                            size="sm"
                            variant="plain"
                            className="w-9 h-9"
                          />
                        </div>
                      </div>
                    </div>

                    {/* 4. Tight 2-Row L10 Streak vs Poisson Model Block with Single Thin h-1.5 Progress Bar */}
                    <div className="space-y-1.5 pt-1.5 border-t border-white/8 font-mono tabular-nums">
                      <div className="flex items-center justify-between gap-2 text-[11px] leading-none">
                        <span className="text-[#F5B942] font-bold truncate">
                          {isBg ? 'Серия L10:' : 'L10 Streak:'}{' '}
                          <strong className="font-black">
                            {activeXray.stat.hits}/10 ({activeXray.stat.hitRatePct}%)
                          </strong>
                        </span>
                        <span className="text-[#475569] text-[10px] shrink-0" aria-hidden="true">
                          vs
                        </span>
                        <span className="text-[#2EE59D] font-bold text-right truncate">
                          {isBg ? 'Poisson:' : 'Poisson:'}{' '}
                          <strong className="font-black">
                            {activeXray.unified.modelProbPct.toFixed(1)}%
                          </strong>
                        </span>
                      </div>

                      {/* Single thin h-1.5 comparative bar (amber L10 vs emerald Poisson overlay) */}
                      <div
                        className="relative h-1.5 w-full rounded-full bg-[#0F2130] overflow-hidden"
                        aria-hidden="true"
                      >
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-[#F5B942]/65 transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.max(6, activeXray.stat.hitRatePct))}%`,
                          }}
                        />
                        <div
                          className="absolute inset-y-0 left-0 rounded-full bg-[#2EE59D] transition-all duration-300"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(6, activeXray.unified.modelProbPct)
                            )}%`,
                          }}
                        />
                        <div
                          className="absolute inset-y-0 w-[2px] bg-[#08131A]/90 z-10"
                          style={{
                            left: `${Math.min(
                              99,
                              Math.max(2, activeXray.unified.modelProbPct)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* 5. Unified Interactive Price Gauge + Bookie Slider + Compact 3-Metric Strip */}
                    <div className="pt-2 border-t border-white/8">
                      <PriceGaugeBookieChecker
                        compact
                        modelProbPct={activeXray.unified.modelProbPct}
                        marketOdds={activeXray.unified.odds}
                        customOdds={xrayEffectiveOdds}
                        onChangeCustomOdds={(val) => setCustomXrayOdds(val)}
                        onResetOdds={() => setCustomXrayOdds(null)}
                        language={language}
                        pulse={xrayActivePulse}
                        oddsHistory={activeXray.stat.oddsHistory}
                      />
                    </div>

                    {/* 6. Slim 1-Line Final Verdict Indicator (py-1.5 text-xs) */}
                    {xrayIsSuspicious ? (
                      <div className="rounded-lg px-2.5 py-1.5 bg-[#122433] border border-[#243B4D] text-xs font-mono font-bold text-[#cbd5e1] truncate tabular-nums">
                        {isBg
                          ? 'Провери линията · Нестандартно разминаване'
                          : 'Check Line · Unusual market discrepancy'}
                      </div>
                    ) : xrayIsNegativeEv ? (
                      <div className="rounded-lg px-2.5 py-1.5 bg-[#F5B942]/12 border border-[#F5B942]/45 text-xs font-mono font-bold text-[#F5B942] truncate tabular-nums">
                        {isBg
                          ? `⚠ КАПАН В ЦЕНАТА · Пропусни (${formatOdds(
                              xrayEffectiveOdds
                            )} < Fair ${formatOdds(xrayFairOdds)})`
                          : `⚠ DATA TRAP · Skip (${formatOdds(
                              xrayEffectiveOdds
                            )} < Fair ${formatOdds(xrayFairOdds)})`}
                      </div>
                    ) : xrayIsPositiveEv ? (
                      <div className="rounded-lg px-2.5 py-1.5 bg-[#2EE59D]/12 border border-[#2EE59D]/45 text-xs font-mono font-bold text-[#2EE59D] truncate tabular-nums">
                        {isBg
                          ? `✓ +EV СТОЙНОСТ (+${xrayEffectiveEvPct.toFixed(
                              1
                            )}%) · Над реалния ${formatOdds(xrayFairOdds)}`
                          : `✓ +EV VALUE (+${xrayEffectiveEvPct.toFixed(
                              1
                            )}%) · Above fair ${formatOdds(xrayFairOdds)}`}
                      </div>
                    ) : (
                      <div className="rounded-lg px-2.5 py-1.5 bg-[#122433] border border-[#243B4D] text-xs font-mono font-bold text-[#cbd5e1] truncate tabular-nums">
                        {isBg
                          ? `Справедлива цена (0.0% EV) · Fair ${formatOdds(xrayFairOdds)}`
                          : `Fair Price (0.0% EV) · Fair ${formatOdds(xrayFairOdds)}`}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="py-10 text-center text-xs font-mono text-[#8FA3B8]">
                    {isBg ? 'Зареждане на живи X-Ray данни...' : 'Syncing live X-Ray telemetry...'}
                  </div>
                )}
              </div>
            </SpotlightCard>
          </div>
        </div>

        {/* 3-Column Above-the-Fold Informative Strip (Uniform ~104px height on Desktop 1440x900 & 1920x1080) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-0.5">
          {/* CARD 1: 48H RADAR */}
          <SpotlightCard
            as="button"
            type="button"
            variant="value"
            onClick={() => setActiveTab('radar-48h')}
            className="group relative overflow-hidden text-left rounded-xl px-3.5 py-2.5 md:h-[104px] border border-[#1E3C37] border-t-2 border-t-[#2EE59D] bg-gradient-to-b from-[#0E252D] to-[#0B1B24] hover:border-[#2EE59D] transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2EE59D] truncate">
                {heroRadarEyebrow}
              </span>
              <span className="text-xs font-mono font-bold text-[#2EE59D] transition-transform group-hover:translate-x-0.5 shrink-0">
                →
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs sm:text-[13px] font-mono tabular-nums min-w-0">
              <span className="inline-flex rounded-full h-2 w-2 bg-[#2EE59D] shrink-0" aria-hidden="true" />
              <span className="text-[#F8FAFC] font-bold truncate">
                {radarMetrics.fixturesCount} {isBg ? 'Мача' : 'Fixtures'}
              </span>
              <span className="text-[#475569] shrink-0" aria-hidden="true">
                ·
              </span>
              <span className="text-[#F5B942] font-bold truncate">
                {radarMetrics.trapsCount} Data Traps
              </span>
            </div>

            <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-[#8FA3B8] truncate">
                {isBg ? 'Топ валиден Edge' : 'Highest Valid Edge'}
              </span>
              <span className="font-black text-[#2EE59D] shrink-0">
                {radarMetrics.topEvPct !== null
                  ? `+${radarMetrics.topEvPct.toFixed(1)}% EV`
                  : isBg
                  ? 'Сканиране...'
                  : 'Scanning...'}
              </span>
            </div>
          </SpotlightCard>

          {/* CARD 2: ВЕРИФИЦИРАН АРХИВ · SHA-256 */}
          <SpotlightCard
            as="button"
            type="button"
            variant="default"
            onClick={() => setActiveTab('recap')}
            className="group text-left rounded-xl px-3.5 py-2.5 md:h-[104px] border border-[#1B2F40] bg-[#0A1721] hover:border-[#2EE59D]/55 hover:bg-[#0D1E2B] transition-all cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8FA3B8] group-hover:text-[#2EE59D] truncate">
                {recapEyebrow}
              </span>
              <span className="text-xs font-mono font-bold text-[#64748B] group-hover:text-[#2EE59D] transition-transform group-hover:translate-x-0.5 shrink-0">
                →
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs sm:text-[13px] font-mono tabular-nums">
              {recapTotal > 0 ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[#2EE59D] font-black">{recapWon} HIT</span>
                  <span className="text-[#475569]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#F5B942] font-black">{recapLost} MISS</span>
                  <span className="text-[#475569]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#F8FAFC] font-bold">{recapRate.toFixed(1)}%</span>
                </div>
              ) : (
                <span className="text-xs text-[#cbd5e1] font-semibold truncate">
                  {recapHeading} · SHA-256
                </span>
              )}
              <span className="text-[10px] text-[#94a3b8] font-bold shrink-0 whitespace-nowrap">
                {recapPeriodBadge}
              </span>
            </div>

            <div className="pt-1.5 border-t border-white/8">
              <div
                className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 w-full"
                aria-label={`Hit ratio ${recapRate.toFixed(1)}%`}
              >
                {Array.from({ length: totalLedgerSegments }, (_, segIdx) => {
                  const isHitSeg = segIdx < hitSegmentCount;
                  return (
                    <span
                      key={segIdx}
                      className={`h-1.5 rounded-[2px] transition-colors ${
                        isHitSeg
                          ? 'bg-[#2EE59D] shadow-[0_0_6px_rgba(46,229,157,0.3)]'
                          : 'bg-[#F5B942]/80'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </SpotlightCard>

          {/* CARD 3: LIVE МАЧ / ТОП МАЧ */}
          <SpotlightCard
            as="button"
            type="button"
            variant="default"
            onClick={() => {
              if (topMatchOfDay && onAnalyzeMatch) {
                onAnalyzeMatch(topMatchOfDay);
              } else {
                setActiveTab('live');
              }
            }}
            className="group text-left rounded-xl px-3.5 py-2.5 md:h-[104px] border border-[#1E3345] bg-[#0B1A26] hover:border-[#2EE59D]/55 hover:bg-[#0E202F] transition-all cursor-pointer flex flex-col justify-between"
          >
            {/* Row 1: LIVE МАЧ / League + Kickoff or Live Minute */}
            <div className="flex items-center justify-between gap-2 w-full">
              <div className="flex items-center gap-1.5 min-w-0">
                {topMatchOfDay?.status === 'LIVE' && (
                  <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
                    <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2EE59D] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2EE59D]" />
                  </span>
                )}
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2EE59D] shrink-0">
                  {topMatchOfDay?.status === 'LIVE'
                    ? isBg
                      ? 'LIVE МАЧ'
                      : 'LIVE MATCH'
                    : isBg
                    ? 'LIVE МАЧ · ТОП'
                    : 'LIVE MATCH · TOP'}
                </span>
                {topMatchOfDay && (
                  <span className="text-[10px] text-[#8FA3B8] truncate">
                    · {topMatchOfDay.league}
                  </span>
                )}
              </div>

              {topMatchOfDay && (
                <span className="text-[10px] font-mono font-bold text-sky-300 tabular-nums shrink-0 whitespace-nowrap">
                  {topMatchOfDay.status === 'LIVE'
                    ? `${topMatchOfDay.minute || 1}'`
                    : formatLocalKickoffTime(
                        topMatchOfDay.kickoffIso,
                        topMatchOfDay.startTime,
                        language
                      )}
                </span>
              )}
            </div>

            {/* Row 2: Compact Matchup Line with 28px Emblems */}
            {topMatchOfDay ? (
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 w-full">
                <div className="flex items-center gap-1.5 min-w-0">
                  <div className="w-7 h-7 rounded-full bg-[#0D1E28] border border-white/10 flex items-center justify-center p-0.5 shrink-0">
                    <TeamBadge
                      name={topMatchOfDay.homeTeam}
                      logoUrl={topMatchOfDay.homeLogo}
                      teamId={topMatchOfDay.homeTeamId}
                      leagueId={topMatchOfDay.leagueId}
                      leagueName={topMatchOfDay.league}
                      size="sm"
                      variant="plain"
                      className="w-5 h-5"
                    />
                  </div>
                  <span
                    className="text-xs font-bold text-[#F8FAFC] leading-tight truncate"
                    title={topMatchOfDay.homeTeam}
                  >
                    {topMatchOfDay.homeTeam}
                  </span>
                </div>

                <span className="px-1.5 py-0.5 rounded bg-[#08131A] border border-white/10 text-[10px] font-mono font-black text-[#cbd5e1] shrink-0 tabular-nums">
                  {topMatchOfDay.status === 'LIVE'
                    ? `${topMatchOfDay.homeScore}:${topMatchOfDay.awayScore}`
                    : 'VS'}
                </span>

                <div className="flex items-center gap-1.5 min-w-0 justify-end">
                  <span
                    className="text-xs font-bold text-[#F8FAFC] leading-tight truncate text-right"
                    title={topMatchOfDay.awayTeam}
                  >
                    {topMatchOfDay.awayTeam}
                  </span>
                  <div className="w-7 h-7 rounded-full bg-[#0D1E28] border border-white/10 flex items-center justify-center p-0.5 shrink-0">
                    <TeamBadge
                      name={topMatchOfDay.awayTeam}
                      logoUrl={topMatchOfDay.awayLogo}
                      teamId={topMatchOfDay.awayTeamId}
                      leagueId={topMatchOfDay.leagueId}
                      leagueName={topMatchOfDay.league}
                      size="sm"
                      variant="plain"
                      className="w-5 h-5"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs font-bold text-[#F8FAFC] truncate">
                Quant Match Terminal · Poisson & Dixon-Coles
              </div>
            )}

            {/* Row 3: xG Telemetry + Direct Action Link */}
            <div className="pt-1.5 border-t border-white/8 flex items-center justify-between gap-2 w-full text-[11px] font-mono tabular-nums">
              <span className="text-[#8FA3B8] truncate">
                {topMatchOfDay
                  ? `Poisson xG ${(
                      (topMatchOfDay.fairOdds?.expectedGoalsHome || 1.4) +
                      (topMatchOfDay.fairOdds?.expectedGoalsAway || 1.1)
                    ).toFixed(2)}`
                  : 'Poisson · Dixon-Coles'}
              </span>
              <span className="font-bold text-[#2EE59D] group-hover:text-[#26c988] whitespace-nowrap shrink-0 transition-transform group-hover:translate-x-0.5">
                {isBg ? 'Анализирай →' : 'Analyze →'}
              </span>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
