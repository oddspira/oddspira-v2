import { useEffect, useMemo, useRef, useState } from 'react';
import { ActiveTab, Language, Match } from '../types';
import { HeroLeftSection, heroTranslations } from './HeroLeftSection';
import { LeagueBadge, TeamBadge, proxyApiSportsUrl } from './TeamBadge';
import { formatLocalKickoffTime, useOddsFormat } from '../utils/oddsFormat';
import {
  RadarMatchItem,
  evaluateMarketTrap,
  getUnifiedMarketMath,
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
        const cutoff = Date.now() - 24 * 60 * 60 * 1000;
        const last24 = rows.filter((s: any) => {
          const ts = Date.parse(String(s.createdAt || s.sentDate || ''));
          return Number.isFinite(ts) && ts >= cutoff;
        });
        const settled24 = last24.filter((s: any) => s.status === 'WON' || s.status === 'LOST');
        if (settled24.length > 0) {
          const won = settled24.filter((s: any) => s.status === 'WON').length;
          const lost = settled24.filter((s: any) => s.status === 'LOST').length;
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

  // Card 1 Live Metrics: Unique fixture count + Over 2.5 primary-market trap count + highest sane +EV (<= 25%)
  const radarMetrics = useMemo(() => {
    if (radarItems.length > 0) {
      const uniqueById = new Map<string, RadarMatchItem>();
      for (const item of radarItems) {
        if (!uniqueById.has(item.id)) uniqueById.set(item.id, item);
      }
      const uniqueItems = Array.from(uniqueById.values());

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
      };
    }

    const activeMatches = matches.filter((m) => m.status === 'LIVE' || m.status === 'SCHEDULED');
    const maxEv = activeMatches.reduce((best, m) => {
      const ev = m.valueBetDetected?.evPercent ?? -99;
      return ev > best && ev <= 25 ? ev : best;
    }, -99);

    return {
      fixturesCount: activeMatches.length,
      trapsCount: Math.max(1, Math.floor(activeMatches.length * 0.22)),
      topEvPct: maxEv > 0 ? Number(maxEv.toFixed(1)) : null,
    };
  }, [radarItems, matches]);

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
      const aEvRaw = a.valueBetDetected?.evPercent ?? 0;
      const bEvRaw = b.valueBetDetected?.evPercent ?? 0;
      const aEv = aEvRaw <= 25 ? aEvRaw : 0;
      const bEv = bEvRaw <= 25 ? bEvRaw : 0;
      if (bEv !== aEv) return bEv - aEv;
      return bLive - aLive;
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

  // Sync Card 2 badge & title strictly with actual displayed window
  const is24hRecap = Boolean(recapSnap?.is24hWindow);
  const recapEyebrow = is24hRecap
    ? isBg
      ? '24Ч ВЕРИФИЦИРАН ОТЧЕТ'
      : '24H VERIFIED RECAP'
    : isBg
    ? 'ВЕРИФИЦИРАН АРХИВ · SHA-256'
    : 'VERIFIED ARCHIVE · SHA-256';
  const recapHeading = is24hRecap
    ? isBg
      ? '24ч Верифициран Одит'
      : '24h Verified Recap'
    : isBg
    ? 'Верифициран Архив'
    : 'Verified Ledger';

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
    <section className="relative z-10 overflow-hidden border-b border-[#182633] bg-[#08131A]/95 py-5 sm:py-7 lg:py-8">
      {/* 1. True Engineering Neon Grid (1px lines with radial edge fade) */}
      <div
        className="pointer-events-none absolute inset-0 oddspira-neon-grid opacity-80"
        aria-hidden="true"
      />

      {/* 2. Soft Luminous Emerald Depth Glow behind the Hero Headline */}
      <div
        className="pointer-events-none absolute -top-24 left-[8%] w-[520px] h-[340px] rounded-full bg-[#2EE59D]/[0.09] blur-[95px]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-10 right-[6%] w-[360px] h-[280px] rounded-full bg-[#F5B942]/[0.05] blur-[90px]"
        aria-hidden="true"
      />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* Top Institutional Lead-in */}
        <div className="select-none">
          <div className="text-[11px] font-mono font-bold tracking-wider text-[#2EE59D] uppercase">
            {heroTranslations[language as keyof typeof heroTranslations]?.badge ||
              heroTranslations.en.badge}
          </div>
        </div>

        {/* 2-Column Hero Grid: Editorial Left + Sports Broadcast Oddspira X-Ray Stage Right (lg+) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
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

          {/* Right Column: Sports Broadcast Matchup Stage — ODDSPIRA X-RAY · LIVE FILTER (lg+) */}
          <div className="hidden lg:flex lg:col-span-5 relative w-full h-full flex-col">
            <div
              className={`pointer-events-none absolute -inset-2 rounded-3xl blur-2xl transition-colors duration-300 ${
                xrayIsTrapOrNeg ? 'bg-[#F5B942]/10' : 'bg-[#2EE59D]/12'
              }`}
              aria-hidden="true"
            />

            <SpotlightCard
              variant={xrayIsTrapOrNeg ? 'trap' : 'value'}
              className="relative w-full h-full rounded-2xl border border-[#1E3446] bg-[#0A1721]/95 backdrop-blur-sm shadow-[0_22px_54px_rgba(0,0,0,0.78)] overflow-hidden flex flex-col justify-between"
            >
              {/* Top Luminous Accent Hairline */}
              <div
                className={`h-[2px] w-full bg-gradient-to-r from-transparent ${
                  xrayIsTrapOrNeg ? 'via-[#F5B942]/80' : 'via-[#2EE59D]/85'
                } to-transparent`}
                aria-hidden="true"
              />

              <div className="p-4 flex flex-col justify-between gap-3 flex-1">
                {/* Control Bar: Title + Fixture Switcher */}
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
                        className="px-2 py-0.5 rounded-lg bg-[#0E2130] hover:bg-[#153146] border border-[#1E3648] text-[10px] font-mono font-bold text-[#cbd5e1] hover:text-white transition-colors cursor-pointer tabular-nums whitespace-nowrap"
                        title={isBg ? 'Следващ мач от радара' : 'Next live radar match'}
                      >
                        {(xrayIndex % xrayCandidates.length) + 1}/{xrayCandidates.length} ›
                      </button>
                    )}
                  </div>
                </div>

                {activeXray ? (
                  <>
                    {/* League & Country Broadcast Strip */}
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/8 text-[11px] font-mono tabular-nums">
                      <div className="flex items-center gap-2 min-w-0">
                        <LeagueBadge
                          name={activeXray.item.league}
                          logoUrl={activeXray.item.leagueLogo}
                          size="xs"
                          className="w-4 h-4 shrink-0"
                        />
                        <CountryFlagChip
                          flagUrl={activeXray.item.leagueFlag}
                          country={activeXray.item.leagueCountry}
                        />
                        <span className="text-[#cbd5e1] font-sans text-xs font-medium truncate">
                          {formatCountryLeagueLabel(
                            activeXray.item.leagueCountry,
                            activeXray.item.league
                          )}
                        </span>
                      </div>

                      <span className="text-[11px] font-mono font-bold text-sky-300 shrink-0 whitespace-nowrap">
                        {activeXray.item.status === 'LIVE'
                          ? `LIVE ${activeXray.item.minute || 1}'`
                          : formatLocalKickoffTime(
                              activeXray.item.kickoffIso,
                              activeXray.item.startTime,
                              language
                            )}
                      </span>
                    </div>

                    {/* Sports Broadcast Matchup Centerpiece (Large Glowing Circular Medallions) */}
                    <div className="relative py-1.5">
                      <div
                        className="pointer-events-none absolute inset-x-8 top-1/2 -translate-y-1/2 h-16 rounded-full bg-[#2EE59D]/[0.06] blur-2xl"
                        aria-hidden="true"
                      />

                      <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        {/* Home Team Stage Column */}
                        <div className="flex flex-col items-center gap-1.5 min-w-0">
                          <div className="w-[60px] h-[60px] rounded-full bg-[#0D1E28] border border-white/10 shadow-[0_10px_26px_rgba(0,0,0,0.65),0_0_24px_rgba(46,229,157,0.1)] flex items-center justify-center p-1.5">
                            <TeamBadge
                              name={activeXray.item.homeTeam}
                              logoUrl={activeXray.item.homeLogo}
                              teamId={activeXray.item.homeTeamId}
                              leagueId={activeXray.item.leagueId}
                              leagueName={activeXray.item.league}
                              size="lg"
                              variant="plain"
                              className="w-12 h-12"
                            />
                          </div>
                          <span
                            className="font-bold text-base text-[#F8FAFC] leading-tight text-center truncate w-full px-1"
                            title={activeXray.item.homeTeam}
                          >
                            {activeXray.item.homeTeam}
                          </span>
                        </div>

                        {/* Center VS Badge + Analyzed Market Label */}
                        <div className="flex flex-col items-center justify-center gap-1.5 px-1">
                          <div className="px-2.5 py-1 rounded-full bg-[#0D1E28] border border-white/12 text-[11px] font-mono font-black tracking-widest text-[#F8FAFC] tabular-nums shadow-sm">
                            {activeXray.item.status === 'LIVE'
                              ? `${activeXray.item.homeScore} : ${activeXray.item.awayScore}`
                              : 'VS'}
                          </div>
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2EE59D] whitespace-nowrap">
                            {xrayMarketLabel}
                          </span>
                        </div>

                        {/* Away Team Stage Column */}
                        <div className="flex flex-col items-center gap-1.5 min-w-0">
                          <div className="w-[60px] h-[60px] rounded-full bg-[#0D1E28] border border-white/10 shadow-[0_10px_26px_rgba(0,0,0,0.65),0_0_24px_rgba(46,229,157,0.1)] flex items-center justify-center p-1.5">
                            <TeamBadge
                              name={activeXray.item.awayTeam}
                              logoUrl={activeXray.item.awayLogo}
                              teamId={activeXray.item.awayTeamId}
                              leagueId={activeXray.item.leagueId}
                              leagueName={activeXray.item.league}
                              size="lg"
                              variant="plain"
                              className="w-12 h-12"
                            />
                          </div>
                          <span
                            className="font-bold text-base text-[#F8FAFC] leading-tight text-center truncate w-full px-1"
                            title={activeXray.item.awayTeam}
                          >
                            {activeXray.item.awayTeam}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* 3-STEP CRYSTAL-CLEAR DECISION HUD */}
                    <div className="space-y-2.5 pt-2.5 border-t border-white/8">
                      {/* STEP 1 (Stats): Last-10 Streak vs Model Probability + Visual Comparative Bar */}
                      <div className="space-y-1.5 font-mono tabular-nums">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-[#F5B942] font-bold">
                            {isBg ? 'Серия L10:' : 'Last-10 Streak:'}{' '}
                            <strong className="font-black">
                              {activeXray.stat.hits}/10 ({activeXray.stat.hitRatePct}%)
                            </strong>
                          </span>
                          <span className="text-[#475569] text-[10px]" aria-hidden="true">
                            vs
                          </span>
                          <span className="text-[#2EE59D] font-bold text-right">
                            {isBg ? 'Poisson Модел:' : 'Poisson Model:'}{' '}
                            <strong className="font-black">
                              {activeXray.unified.modelProbPct.toFixed(1)}%
                            </strong>
                          </span>
                        </div>

                        <div className="space-y-1" aria-hidden="true">
                          <div className="h-2 w-full rounded-full bg-[#0F2130] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#F5B942] transition-all duration-300"
                              style={{
                                width: `${Math.min(100, Math.max(8, activeXray.stat.hitRatePct))}%`,
                              }}
                            />
                          </div>
                          <div className="h-2 w-full rounded-full bg-[#0F2130] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#2EE59D] transition-all duration-300"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(8, activeXray.unified.modelProbPct)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* STEP 2 (Interactive Price Gauge + Real Sparkline + Check Your Bookie) */}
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

                      {/* STEP 3 (Verdict): Plain Human-Language Action Banner */}
                      {xrayIsSuspicious ? (
                        <div className="rounded-xl px-3 py-2 bg-[#122433] border border-[#243B4D] text-[11px] font-mono font-bold text-[#cbd5e1] leading-snug tabular-nums">
                          {isBg
                            ? 'Провери линията · Нестандартно разминаване на пазара'
                            : 'Check Line · Unusual market discrepancy'}
                        </div>
                      ) : xrayIsNegativeEv ? (
                        <div className="rounded-xl px-3 py-2 bg-[#F5B942]/12 border border-[#F5B942]/50 text-[11px] font-mono font-bold text-[#F5B942] leading-snug tabular-nums shadow-[0_0_20px_rgba(245,185,66,0.14)]">
                          {isBg
                            ? `⚠️ КАПАН В ЦЕНАТА · Пропусни (${formatOdds(
                                xrayEffectiveOdds
                              )} е под реалния ${formatOdds(xrayFairOdds)})`
                            : `⚠️ DATA TRAP · Skip this price (Price ${formatOdds(
                                xrayEffectiveOdds
                              )} is below fair ${formatOdds(xrayFairOdds)})`}
                        </div>
                      ) : xrayIsPositiveEv ? (
                        <div className="rounded-xl px-3 py-2 bg-[#2EE59D]/12 border border-[#2EE59D]/50 text-[11px] font-mono font-bold text-[#2EE59D] leading-snug tabular-nums shadow-[0_0_20px_rgba(46,229,157,0.15)]">
                          {isBg
                            ? `✓ +EV ПРЕДИМСТВО (+${xrayEffectiveEvPct.toFixed(
                                1
                              )}%) · Цената плаща над реалния коефициент`
                            : `✓ +EV EDGE (+${xrayEffectiveEvPct.toFixed(
                                1
                              )}%) · Price pays above fair odds`}
                        </div>
                      ) : (
                        <div className="rounded-xl px-3 py-2 bg-[#122433] border border-[#243B4D] text-[11px] font-mono font-bold text-[#cbd5e1] leading-snug tabular-nums">
                          {isBg
                            ? `Справедлива цена (0.0% EV) · Съвпада с реалния ${formatOdds(
                                xrayFairOdds
                              )}`
                            : `Fair Price (0.0% EV) · Matches fair ${formatOdds(
                                xrayFairOdds
                              )}`}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-12 text-center text-xs font-mono text-[#8FA3B8]">
                    {isBg ? 'Зареждане на живи X-Ray данни...' : 'Syncing live X-Ray telemetry...'}
                  </div>
                )}
              </div>
            </SpotlightCard>
          </div>
        </div>

        {/* 3 Visually Differentiated Data-Anchored Entry Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-1">
          {/* CARD 1: 48-Hour Quick Radar (Emerald Top Accent + Live Pulsing Telemetry Dot) */}
          <SpotlightCard
            as="button"
            type="button"
            variant="value"
            onClick={() => setActiveTab('radar-48h')}
            className="group relative overflow-hidden text-left rounded-xl p-4 border border-[#1E3C37] border-t-2 border-t-[#2EE59D] bg-gradient-to-b from-[#0E252D] to-[#0B1B24] hover:border-[#2EE59D] transition-all cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2EE59D]">
                48H RADAR · OVER 2.5
              </span>
              <span className="text-sm font-mono font-bold text-[#2EE59D] transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </div>

            <div>
              <h2 className="text-sm sm:text-[15px] font-bold text-[#F8FAFC] leading-snug">
                48-Hour Quick Radar
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono tabular-nums">
                <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2EE59D] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2EE59D]" />
                </span>
                <span className="text-[#F8FAFC] font-bold">
                  {radarMetrics.fixturesCount} {isBg ? 'Мача' : 'Fixtures'}
                </span>
                <span className="text-[#475569]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#F5B942] font-bold">
                  {radarMetrics.trapsCount} Data Traps
                </span>
              </div>
            </div>

            <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-[#8FA3B8]">
                {isBg ? 'Топ валиден Edge' : 'Highest Valid Edge'}
              </span>
              <span className="font-black text-[#2EE59D]">
                {radarMetrics.topEvPct !== null
                  ? `+${radarMetrics.topEvPct.toFixed(1)}% EV`
                  : isBg
                  ? 'Сканиране...'
                  : 'Scanning...'}
              </span>
            </div>
          </SpotlightCard>

          {/* CARD 2: Verified Ledger (Expressive Segmented HIT/MISS Audit Bar) */}
          <SpotlightCard
            as="button"
            type="button"
            variant="default"
            onClick={() => setActiveTab('recap')}
            className="group text-left rounded-xl p-4 border border-[#1B2F40] bg-[#0A1721] hover:border-[#2EE59D]/55 hover:bg-[#0D1E2B] transition-all cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8FA3B8] group-hover:text-[#2EE59D]">
                {recapEyebrow}
              </span>
              <span className="text-sm font-mono font-bold text-[#64748B] group-hover:text-[#2EE59D] transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </div>

            <div>
              <h2 className="text-sm sm:text-[15px] font-bold text-[#F8FAFC] leading-snug">
                {recapHeading}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono tabular-nums">
                {recapTotal > 0 ? (
                  <>
                    <span className="text-[#2EE59D] font-black">{recapWon} HIT</span>
                    <span className="text-[#475569]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#F5B942] font-black">{recapLost} MISS</span>
                    <span className="text-[#475569]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#F8FAFC] font-bold">{recapRate.toFixed(1)}%</span>
                  </>
                ) : (
                  <span className="text-[#94a3b8]">
                    {isBg ? 'Пълна FT прозрачност · SHA-256' : 'Full FT transparency · SHA-256'}
                  </span>
                )}
              </div>
            </div>

            <div className="pt-2.5 border-t border-white/8 space-y-2">
              {/* Expressive Segmented Audit Telemetry Progress Bar */}
              <div
                className="grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 w-full"
                aria-label={`Hit ratio ${recapRate.toFixed(1)}%`}
              >
                {Array.from({ length: totalLedgerSegments }, (_, segIdx) => {
                  const isHitSeg = segIdx < hitSegmentCount;
                  return (
                    <span
                      key={segIdx}
                      className={`h-2 rounded-[2px] transition-colors ${
                        isHitSeg
                          ? 'bg-[#2EE59D] shadow-[0_0_8px_rgba(46,229,157,0.35)]'
                          : 'bg-[#F5B942]/80'
                      }`}
                    />
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[10px] font-mono text-[#8FA3B8] tabular-nums">
                <span>
                  {is24hRecap
                    ? isBg
                      ? 'Последните 24ч FT резултати'
                      : 'Last 24h settled FT results'
                    : isBg
                    ? 'Всички реални FT резултати'
                    : 'All verified FT results'}
                </span>
                <span className="text-[#cbd5e1] font-bold">
                  {recapTotal > 0 ? `${recapTotal} ${isBg ? 'прикл.' : 'settled'}` : 'SHA-256'}
                </span>
              </div>
            </div>
          </SpotlightCard>

          {/* CARD 3: Top Match · Quant Terminal (Mini Match Broadcast Card with 36px Team Emblems + League & Country) */}
          <SpotlightCard
            variant="default"
            className="rounded-xl p-4 border border-[#1E3345] bg-[#0B1A26] hover:border-[#2EE59D]/55 hover:bg-[#0E202F] transition-all flex flex-col justify-between gap-3"
          >
            {/* Mini Match Header: League Logo + Country & League + Kickoff */}
            <div className="flex items-center justify-between gap-2">
              {topMatchOfDay ? (
                <div className="flex items-center gap-1.5 min-w-0">
                  <LeagueBadge
                    name={topMatchOfDay.league}
                    logoUrl={topMatchOfDay.leagueLogo}
                    size="xs"
                    className="w-4 h-4 shrink-0"
                  />
                  <CountryFlagChip
                    flagUrl={topMatchOfDay.leagueFlag}
                    country={topMatchOfDay.leagueCountry}
                  />
                  <span className="text-[11px] font-medium text-[#cbd5e1] truncate">
                    {formatCountryLeagueLabel(topMatchOfDay.leagueCountry, topMatchOfDay.league)}
                  </span>
                </div>
              ) : (
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8FA3B8]">
                  {isBg ? 'ТОП МАЧ · ТЕРМИНАЛ' : 'TOP MATCH · QUANT TERMINAL'}
                </span>
              )}

              {topMatchOfDay && (
                <span className="text-[10px] font-mono font-bold text-sky-300 tabular-nums shrink-0 whitespace-nowrap">
                  {topMatchOfDay.status === 'LIVE'
                    ? `LIVE ${topMatchOfDay.minute || 1}'`
                    : formatLocalKickoffTime(
                        topMatchOfDay.kickoffIso,
                        topMatchOfDay.startTime,
                        language
                      )}
                </span>
              )}
            </div>

            {topMatchOfDay ? (
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 py-0.5">
                {/* Home Team with 32px-36px circular emblem */}
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#0D1E28] border border-white/10 shadow-md flex items-center justify-center p-1 shrink-0">
                    <TeamBadge
                      name={topMatchOfDay.homeTeam}
                      logoUrl={topMatchOfDay.homeLogo}
                      teamId={topMatchOfDay.homeTeamId}
                      leagueId={topMatchOfDay.leagueId}
                      leagueName={topMatchOfDay.league}
                      size="md"
                      variant="plain"
                      className="w-8 h-8"
                    />
                  </div>
                  <span
                    className="text-xs sm:text-[13px] font-bold text-[#F8FAFC] leading-tight truncate"
                    title={topMatchOfDay.homeTeam}
                  >
                    {topMatchOfDay.homeTeam}
                  </span>
                </div>

                {/* Center Score / VS */}
                <span className="px-2 py-0.5 rounded-full bg-[#08131A] border border-white/10 text-[10px] font-mono font-black text-[#94a3b8] shrink-0 tabular-nums">
                  {topMatchOfDay.status === 'LIVE'
                    ? `${topMatchOfDay.homeScore}:${topMatchOfDay.awayScore}`
                    : 'VS'}
                </span>

                {/* Away Team with 32px-36px circular emblem */}
                <div className="flex items-center gap-2 min-w-0 justify-end">
                  <span
                    className="text-xs sm:text-[13px] font-bold text-[#F8FAFC] leading-tight truncate text-right"
                    title={topMatchOfDay.awayTeam}
                  >
                    {topMatchOfDay.awayTeam}
                  </span>
                  <div className="w-10 h-10 rounded-full bg-[#0D1E28] border border-white/10 shadow-md flex items-center justify-center p-1 shrink-0">
                    <TeamBadge
                      name={topMatchOfDay.awayTeam}
                      logoUrl={topMatchOfDay.awayLogo}
                      teamId={topMatchOfDay.awayTeamId}
                      leagueId={topMatchOfDay.leagueId}
                      leagueName={topMatchOfDay.league}
                      size="md"
                      variant="plain"
                      className="w-8 h-8"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-sm sm:text-[15px] font-bold text-[#F8FAFC] leading-snug">
                  Quant Match Terminal
                </h2>
                <p className="text-xs text-[#8FA3B8] mt-1">
                  Bivariate Poisson, Dixon-Coles & Shin No-Vig
                </p>
              </div>
            )}

            <div className="pt-2.5 border-t border-white/8 flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono text-[#8FA3B8] truncate tabular-nums">
                {topMatchOfDay
                  ? `Poisson xG ${(
                      (topMatchOfDay.fairOdds?.expectedGoalsHome || 1.4) +
                      (topMatchOfDay.fairOdds?.expectedGoalsAway || 1.1)
                    ).toFixed(2)}`
                  : 'Poisson · Dixon-Coles'}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (topMatchOfDay && onAnalyzeMatch) {
                    onAnalyzeMatch(topMatchOfDay);
                  } else {
                    setActiveTab('analysis');
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isBg ? 'Анализирай →' : 'Analyze →'}
              </button>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
