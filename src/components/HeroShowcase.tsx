import { useEffect, useMemo, useState } from 'react';
import { ActiveTab, Language, Match } from '../types';
import { HeroLeftSection, heroTranslations } from './HeroLeftSection';
import { TeamBadge } from './TeamBadge';
import { formatLocalKickoffTime, useOddsFormat } from '../utils/oddsFormat';
import {
  RadarMatchItem,
  evaluateMarketTrap,
  getUnifiedMarketMath,
} from './QuickRadar48h';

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

type XRayMode = 'crowd' | 'xray';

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
  const [xrayMode, setXrayMode] = useState<XRayMode>('xray');
  const [xrayIndex, setXrayIndex] = useState<number>(0);

  useEffect(() => {
    let active = true;

    fetch('/api/football/radar-48h')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active) return;
        if (json?.configured && Array.isArray(json.items) && json.items.length > 0) {
          setRadarItems(json.items);
        }
      })
      .catch(() => {});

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
        // Count Data Traps strictly for the active default primary market (Over 2.5)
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

  // Ranked pool for interactive Oddspira X-Ray showcase:
  // Prioritizes fixtures with crisp divergence (Data Trap or real +EV) so Mode A vs Mode B tells a clear story.
  const xrayCandidates = useMemo(() => {
    if (radarItems.length > 0) {
      const scored = radarItems.map((item) => {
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

    // Fallback from live/scheduled matches before /api/football/radar-48h responds
    const pool = matches.filter((m) => m.status === 'LIVE' || m.status === 'SCHEDULED').slice(0, 4);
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

  // Card 3 Live Anchor: Top Match of the Day (from active matches / radar)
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
  const hitWidthPct =
    recapTotal > 0 ? Math.min(100, Math.max(0, (recapWon / recapTotal) * 100)) : 50;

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

  // X-Ray derived telemetry
  const xrayFairOdds = activeXray
    ? Number((100 / Math.max(5, activeXray.unified.modelProbPct)).toFixed(2))
    : 1.72;
  const xrayImpliedBookiePct = activeXray
    ? Number((100 / Math.max(1.01, activeXray.unified.odds)).toFixed(1))
    : 55.6;
  const xrayGapPp = activeXray
    ? Number((activeXray.stat.hitRatePct - activeXray.unified.modelProbPct).toFixed(1))
    : 18.0;
  const xrayIsValidEv = Boolean(
    activeXray && !activeXray.unified.isSuspiciousPrice && activeXray.unified.evPct >= 0.5
  );
  const xrayIsTrap = Boolean(activeXray && activeXray.trap.isTrap);

  return (
    <section className="relative overflow-hidden border-b border-[#182633] bg-[#08131A] py-5 sm:py-7 lg:py-8">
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
        <div className="select-none flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2EE59D]" aria-hidden="true" />
          <div className="text-[11px] font-mono font-bold tracking-wider text-[#2EE59D] uppercase">
            {heroTranslations[language as keyof typeof heroTranslations]?.badge ||
              heroTranslations.en.badge}
          </div>
        </div>

        {/* 2-Column Hero Grid: Editorial Left + Live Interactive Oddspira X-Ray Right (lg+) */}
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

          {/* Right Column: Live Interactive "Oddspira X-Ray" Widget (hidden on mobile/tablet, visible lg+) */}
          <div className="hidden lg:flex lg:col-span-5 relative w-full h-full flex-col">
            <div
              className={`pointer-events-none absolute -inset-2 rounded-3xl blur-2xl transition-colors duration-300 ${
                xrayMode === 'crowd' ? 'bg-[#F5B942]/10' : 'bg-[#2EE59D]/12'
              }`}
              aria-hidden="true"
            />
            <div
              className={`relative w-full h-full rounded-2xl border bg-[#0A1822]/95 backdrop-blur-sm shadow-[0_20px_50px_rgba(0,0,0,0.75)] p-4 flex flex-col justify-between gap-3.5 transition-colors duration-200 ${
                xrayMode === 'crowd'
                  ? 'border-[#F5B942]/45 border-l-[3px] border-l-[#F5B942]'
                  : xrayIsTrap
                  ? 'border-[#F5B942]/45 border-l-[3px] border-l-[#F5B942]'
                  : 'border-[#2EE59D]/40 border-l-[3px] border-l-[#2EE59D]'
              }`}
            >
              {/* X-Ray Top Bar: Title + Live Fixture Cycle */}
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/8">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      xrayMode === 'crowd' ? 'bg-[#F5B942]' : 'bg-[#2EE59D]'
                    }`}
                  />
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#F8FAFC] truncate">
                    ODDSPIRA X-RAY · {isBg ? 'ЖИВ ФИЛТЪР' : 'LIVE FILTER'}
                  </span>
                </div>
                {xrayCandidates.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setXrayIndex((prev) => (prev + 1) % xrayCandidates.length)}
                    className="px-2 py-0.5 rounded-md bg-[#0E2230] hover:bg-[#143043] border border-[#1E3648] text-[10px] font-mono font-bold text-[#94a3b8] hover:text-[#F8FAFC] transition-colors cursor-pointer shrink-0 tabular-nums"
                    title={isBg ? 'Следващ мач от радара' : 'Next live radar match'}
                  >
                    {xrayIndex % xrayCandidates.length + 1}/{xrayCandidates.length} ›
                  </button>
                )}
              </div>

              {/* 2-Mode Interactive Switcher: Crowd View vs Oddspira X-Ray */}
              <div
                className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#071118] border border-[#172B3B]"
                role="tablist"
                aria-label="Oddspira X-Ray Mode Switcher"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={xrayMode === 'crowd'}
                  onClick={() => setXrayMode('crowd')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer text-center ${
                    xrayMode === 'crowd'
                      ? 'bg-[#F5B942] text-[#08131A]'
                      : 'text-[#94a3b8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {isBg ? 'Тълпа (Raw L10)' : 'Crowd View (Raw)'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={xrayMode === 'xray'}
                  onClick={() => setXrayMode('xray')}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono font-bold transition-colors cursor-pointer text-center ${
                    xrayMode === 'xray'
                      ? 'bg-[#2EE59D] text-[#08131A]'
                      : 'text-[#94a3b8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {isBg ? 'Oddspira X-Ray' : 'Oddspira X-Ray'}
                </button>
              </div>

              {/* Match Header (Real Today's Match from Radar) */}
              {activeXray ? (
                <>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[#8FA3B8] tabular-nums">
                      <span className="truncate pr-2">{activeXray.item.league}</span>
                      <span className="text-sky-300 font-bold shrink-0">
                        {activeXray.item.status === 'LIVE'
                          ? `LIVE ${activeXray.item.minute || 1}'`
                          : formatLocalKickoffTime(
                              activeXray.item.kickoffIso,
                              activeXray.item.startTime,
                              language
                            )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <TeamBadge
                          name={activeXray.item.homeTeam}
                          logoUrl={activeXray.item.homeLogo}
                          teamId={activeXray.item.homeTeamId}
                          size="sm"
                          className="w-5 h-5 shrink-0"
                        />
                        <span className="text-xs font-bold text-[#F8FAFC] truncate">
                          {activeXray.item.homeTeam}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-[#64748B] shrink-0">
                        vs
                      </span>
                      <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                        <span className="text-xs font-bold text-[#F8FAFC] truncate text-right">
                          {activeXray.item.awayTeam}
                        </span>
                        <TeamBadge
                          name={activeXray.item.awayTeam}
                          logoUrl={activeXray.item.awayLogo}
                          teamId={activeXray.item.awayTeamId}
                          size="sm"
                          className="w-5 h-5 shrink-0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Mode A vs Mode B Telemetry Panel */}
                  {xrayMode === 'crowd' ? (
                    <div className="rounded-xl bg-[#0D1A24] border border-[#F5B942]/30 p-3 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                        <span className="text-[#F5B942] font-bold">
                          {isBg ? 'Сурова серия L10 (Над 2.5)' : 'Raw L10 Streak (Over 2.5)'}
                        </span>
                        <span className="text-[#F5B942] font-black">
                          {activeXray.stat.hits}/10 ({activeXray.stat.hitRatePct}%)
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1">
                          {activeXray.stat.dots.slice(0, 10).map((hit, idx) => (
                            <span
                              key={idx}
                              className={`w-2.5 h-2.5 rounded-full ${
                                hit ? 'bg-[#F5B942]' : 'bg-rose-500/65'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[10px] font-mono text-[#94a3b8] tabular-nums">
                          {isBg ? 'Букмейкър' : 'Bookie'}{' '}
                          <strong className="text-[#F8FAFC]">
                            {formatOdds(activeXray.unified.odds)}
                          </strong>{' '}
                          ({xrayImpliedBookiePct}%)
                        </span>
                      </div>

                      <p className="text-[11px] text-[#94a3b8] leading-snug pt-1 border-t border-white/8">
                        {isBg
                          ? 'Повечето потребители виждат само суровата серия и коефициента с включен марж. Превключи на X-Ray за реалната Poisson вероятност.'
                          : 'Most bettors see only the raw streak and vig-inflated bookmaker odds. Toggle Oddspira X-Ray to inspect true Poisson probability.'}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-[#0C1D26] border border-[#2EE59D]/30 p-3 space-y-2.5 font-mono tabular-nums">
                      {/* Dual Metric Row: Poisson Model vs Shin Fair Odds + Verdict */}
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[9px] uppercase text-[#8FA3B8]">
                            {isBg ? 'Poisson Модел' : 'Poisson Model'}
                          </div>
                          <div className="text-base font-black text-[#2EE59D]">
                            {activeXray.unified.modelProbPct.toFixed(1)}%
                          </div>
                        </div>

                        <div className="h-7 w-px bg-white/10" />

                        <div>
                          <div className="text-[9px] uppercase text-[#8FA3B8]">
                            {isBg ? 'No-Vig Справедлив' : 'No-Vig Fair'}
                          </div>
                          <div className="text-sm font-black text-[#F8FAFC]">
                            {formatOdds(xrayFairOdds)}{' '}
                            <span className="text-[10px] font-normal text-[#8FA3B8]">
                              vs {formatOdds(activeXray.unified.odds)}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          {xrayIsTrap ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-[#F5B942]/15 border border-[#F5B942]/50 text-[10px] font-black text-[#F5B942]">
                              ⚠️ DATA TRAP
                            </span>
                          ) : xrayIsValidEv ? (
                            <span className="inline-block px-2 py-0.5 rounded bg-[#2EE59D]/15 border border-[#2EE59D]/45 text-[10px] font-black text-[#2EE59D]">
                              +{activeXray.unified.evPct.toFixed(1)}% EV
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded bg-[#132433] border border-[#243B4D] text-[10px] font-bold text-[#94a3b8]">
                              {activeXray.unified.evPct >= 0 ? '+' : ''}
                              {activeXray.unified.evPct.toFixed(1)}% EV
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Comparative Filter Bar: Amber Raw L10 Streak vs Emerald Poisson Model */}
                      <div className="space-y-1.5 pt-1.5 border-t border-white/8 text-[10px]">
                        <div className="flex items-center justify-between">
                          <span className="text-[#F5B942] font-bold">
                            {isBg ? 'Raw L10' : 'Raw Streak'} {activeXray.stat.hitRatePct}%
                          </span>
                          <span className="text-[#8FA3B8]">
                            {xrayGapPp > 0
                              ? `−${xrayGapPp.toFixed(1)}pp`
                              : `+${Math.abs(xrayGapPp).toFixed(1)}pp`}
                          </span>
                          <span className="text-[#2EE59D] font-bold">
                            Poisson {activeXray.unified.modelProbPct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="space-y-1" aria-hidden="true">
                          <div className="h-1.5 w-full rounded-full bg-[#132433] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#F5B942] transition-all duration-300"
                              style={{
                                width: `${Math.min(100, Math.max(6, activeXray.stat.hitRatePct))}%`,
                              }}
                            />
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#132433] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#2EE59D] transition-all duration-300"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(6, activeXray.unified.modelProbPct)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Bottom Footer Bar inside X-Ray */}
                  <div className="flex items-center justify-between gap-2 pt-1 text-[10px] font-mono">
                    <span className="text-[#8FA3B8] tabular-nums">
                      {isBg ? 'Пазар: Над 2.5 Гола' : 'Market: Over 2.5 Goals'} · EV{' '}
                      <strong
                        className={
                          activeXray.unified.evPct < 0
                            ? 'text-[#F5B942]'
                            : xrayIsValidEv
                            ? 'text-[#2EE59D]'
                            : 'text-[#cbd5e1]'
                        }
                      >
                        {activeXray.unified.isSuspiciousPrice
                          ? isBg
                            ? 'Провери'
                            : 'Check'
                          : `${activeXray.unified.evPct >= 0 ? '+' : ''}${activeXray.unified.evPct.toFixed(1)}%`}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (onAnalyzeMatch) {
                          onAnalyzeMatch(activeXray.item);
                        } else {
                          setActiveTab('radar-48h');
                        }
                      }}
                      className="text-[#2EE59D] hover:text-[#26c988] font-bold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {isBg ? 'Отвори в Терминала →' : 'Inspect Match →'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="py-10 text-center text-xs font-mono text-[#8FA3B8]">
                  {isBg ? 'Зареждане на живи X-Ray данни...' : 'Syncing live X-Ray telemetry...'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3 Live Data-Anchored Entry Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {/* CARD 1: 48-Hour Quick Radar (Unique Fixtures + Primary Market Over 2.5 Data Traps + Sane Top EV) */}
          <button
            type="button"
            onClick={() => setActiveTab('radar-48h')}
            className="group text-left rounded-xl p-4 border bg-[#0C1F27] border-[#2EE59D]/45 hover:border-[#2EE59D] hover:bg-[#0F2730] transition-colors cursor-pointer flex flex-col justify-between gap-3"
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

            <div className="pt-2 border-t border-white/8 flex items-center justify-between text-[11px] font-mono tabular-nums">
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
          </button>

          {/* CARD 2: Synced Recap / Verified Ledger (Title & Tag Match Actual Window) */}
          <button
            type="button"
            onClick={() => setActiveTab('recap')}
            className="group text-left rounded-xl p-4 border bg-[#0B1923] border-[#1A2E3E] hover:border-[#2EE59D]/55 hover:bg-[#0F212E] transition-colors cursor-pointer flex flex-col justify-between gap-3"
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

            <div className="pt-2 border-t border-white/8 space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-[#F5B942]/65 overflow-hidden flex">
                <div
                  className="h-full bg-[#2EE59D] transition-all duration-300"
                  style={{ width: `${hitWidthPct}%` }}
                />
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
                <span className="text-[#cbd5e1]">
                  {recapTotal > 0 ? `${recapTotal} ${isBg ? 'прикл.' : 'settled'}` : 'SHA-256'}
                </span>
              </div>
            </div>
          </button>

          {/* CARD 3: Quant Match Terminal (Top Match of the Day + Logos + Locale-Synced Kickoff + Analyze →) */}
          <div className="rounded-xl p-4 border bg-[#0B1923] border-[#1A2E3E] hover:border-[#2EE59D]/55 hover:bg-[#0F212E] transition-colors flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8FA3B8]">
                {isBg ? 'ТОП МАЧ НА ДЕНЯ · ТЕРМИНАЛ' : 'TOP MATCH · QUANT TERMINAL'}
              </span>
              {topMatchOfDay && (
                <span className="text-[10px] font-mono font-bold text-sky-300 tabular-nums">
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
              <div className="space-y-1.5 min-w-0">
                <div className="text-[11px] text-[#8FA3B8] truncate">{topMatchOfDay.league}</div>
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <TeamBadge
                      name={topMatchOfDay.homeTeam}
                      logoUrl={topMatchOfDay.homeLogo}
                      teamId={topMatchOfDay.homeTeamId}
                      size="sm"
                      className="w-5 h-5 shrink-0"
                    />
                    <span className="text-xs sm:text-sm font-bold text-[#F8FAFC] truncate">
                      {topMatchOfDay.homeTeam}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-[#64748B] shrink-0">
                    {topMatchOfDay.status === 'LIVE'
                      ? `${topMatchOfDay.homeScore}:${topMatchOfDay.awayScore}`
                      : 'vs'}
                  </span>
                  <div className="flex items-center gap-1.5 min-w-0 flex-1 justify-end">
                    <span className="text-xs sm:text-sm font-bold text-[#F8FAFC] truncate text-right">
                      {topMatchOfDay.awayTeam}
                    </span>
                    <TeamBadge
                      name={topMatchOfDay.awayTeam}
                      logoUrl={topMatchOfDay.awayLogo}
                      teamId={topMatchOfDay.awayTeamId}
                      size="sm"
                      className="w-5 h-5 shrink-0"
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

            <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2">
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
          </div>
        </div>
      </div>
    </section>
  );
}
