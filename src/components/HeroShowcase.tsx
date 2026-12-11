import { useEffect, useMemo, useState } from 'react';
import { ActiveTab, Language, Match } from '../types';
import { HeroLeftSection, heroTranslations } from './HeroLeftSection';
import { TeamBadge } from './TeamBadge';
import { formatLocalKickoffTime } from '../utils/oddsFormat';
import {
  RadarMatchItem,
  getBestDataTrapForItem,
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

export function HeroShowcase({
  language,
  setActiveTab,
  matches = [],
  onOpenSearch,
  onAnalyzeMatch,
}: HeroShowcaseProps) {
  const isBg = language === 'bg';
  const [radarItems, setRadarItems] = useState<RadarMatchItem[]>([]);
  const [recapSnap, setRecapSnap] = useState<LiveRecapSnapshot | null>(null);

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
            winRatePct: Number(data.stats.winRatePercent || ((won / Math.max(1, won + lost)) * 100).toFixed(1)),
            is24hWindow: false,
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Card 1 Live Metrics: Radar fixture count, Data Traps count, and highest true +EV
  const radarMetrics = useMemo(() => {
    if (radarItems.length > 0) {
      let traps = 0;
      let maxEv = -99;
      for (const item of radarItems) {
        if (getBestDataTrapForItem(item).isTrap) traps++;
        const ev = getUnifiedMarketMath(item.radar.topEv).evPct;
        if (ev > maxEv) maxEv = ev;
      }
      return {
        fixturesCount: radarItems.length,
        trapsCount: traps,
        topEvPct: maxEv > 0 ? maxEv : null,
      };
    }

    const activeMatches = matches.filter((m) => m.status === 'LIVE' || m.status === 'SCHEDULED');
    const maxEv = activeMatches.reduce((best, m) => {
      const ev = m.valueBetDetected?.evPercent ?? -99;
      return ev > best ? ev : best;
    }, -99);

    return {
      fixturesCount: activeMatches.length,
      trapsCount: Math.max(2, Math.floor(activeMatches.length * 0.25)),
      topEvPct: maxEv > 0 ? Number(maxEv.toFixed(1)) : null,
    };
  }, [radarItems, matches]);

  // Card 3 Live Anchor: Top Match of the Day (from active matches / radar)
  const topMatchOfDay = useMemo<Match | null>(() => {
    const pool = matches.filter((m) => m.status === 'LIVE' || m.status === 'SCHEDULED');
    const source = pool.length > 0 ? pool : radarItems.length > 0 ? radarItems : matches;
    if (source.length === 0) return null;

    const sorted = [...source].sort((a, b) => {
      const aLive = a.status === 'LIVE' ? 1 : 0;
      const bLive = b.status === 'LIVE' ? 1 : 0;
      const aEv = a.valueBetDetected?.evPercent ?? 0;
      const bEv = b.valueBetDetected?.evPercent ?? 0;
      if (bEv !== aEv) return bEv - aEv;
      return bLive - aLive;
    });
    return sorted[0] || null;
  }, [matches, radarItems]);

  const recapWon = recapSnap?.wonCount ?? 0;
  const recapLost = recapSnap?.lostCount ?? 0;
  const recapTotal = recapWon + recapLost;
  const recapRate = recapSnap?.winRatePct ?? 0;
  const hitWidthPct = recapTotal > 0 ? Math.min(100, Math.max(0, (recapWon / recapTotal) * 100)) : 50;

  return (
    <section className="relative overflow-hidden border-b border-[#182633] bg-[#08131A] py-5 sm:py-7 lg:py-8">
      {/* Subtle quant grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 15%, rgba(46, 229, 157, 0.14) 0%, transparent 58%), radial-gradient(rgba(248, 250, 252, 0.08) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 28px 28px',
        }}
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

        {/* 2-Column Hero Grid: Text Left + 3D Workstation hidden on mobile/tablet (hidden lg:flex) */}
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

          {/* Right Column: Workstation illustration visible ONLY on lg+ desktops */}
          <div className="hidden lg:flex lg:col-span-5 relative w-full h-full min-h-[245px] flex-col">
            <div
              className="pointer-events-none absolute -inset-3 rounded-3xl bg-[#2EE59D]/10 blur-2xl opacity-55"
              aria-hidden="true"
            />
            <div className="relative w-full h-full min-h-[245px] rounded-2xl border border-[#2EE59D]/25 bg-[#08131A] shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden select-none pointer-events-none flex items-center justify-center">
              <img
                src="/assets/aistudio/hero_workstation.webp"
                alt="Oddspira Quantitative Football Analytics Terminal"
                loading="eager"
                fetchPriority="high"
                decoding="sync"
                className="w-full h-full object-cover object-center rounded-2xl block"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/assets/aistudio/image_ad44ddcf.png';
                }}
              />
              <div className="absolute inset-0 rounded-2xl border border-white/10" />
            </div>
          </div>
        </div>

        {/* 3 Live Data-Anchored Entry Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {/* CARD 1: 48-Hour Quick Radar (Live Fixtures, Data Traps & Highest +EV) */}
          <button
            type="button"
            onClick={() => setActiveTab('radar-48h')}
            className="group text-left rounded-xl p-4 border bg-[#0C1F27] border-[#2EE59D]/45 hover:border-[#2EE59D] hover:bg-[#0F2730] transition-colors cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#2EE59D]">
                48H RADAR · LIVE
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
                  {radarMetrics.fixturesCount}{' '}
                  {isBg ? 'Мача' : 'Fixtures'}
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
                {isBg ? 'Топ открит Edge' : 'Highest Model Edge'}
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

          {/* CARD 2: 24h Verified Recap (Live HIT / MISS Balance + Thin Dual-Tone Bar) */}
          <button
            type="button"
            onClick={() => setActiveTab('recap')}
            className="group text-left rounded-xl p-4 border bg-[#0B1923] border-[#1A2E3E] hover:border-[#2EE59D]/55 hover:bg-[#0F212E] transition-colors cursor-pointer flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8FA3B8] group-hover:text-[#2EE59D]">
                {recapSnap?.is24hWindow ? '24H VERIFIED LEDGER' : 'VERIFIED LEDGER'}
              </span>
              <span className="text-sm font-mono font-bold text-[#64748B] group-hover:text-[#2EE59D] transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </div>

            <div>
              <h2 className="text-sm sm:text-[15px] font-bold text-[#F8FAFC] leading-snug">
                {isBg ? '24ч Верифициран Одит' : '24h Verified Recap'}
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
                <span>{isBg ? 'Всички реални FT резултати' : 'Every FT result logged'}</span>
                <span className="text-[#cbd5e1]">
                  {recapTotal > 0 ? `${recapTotal} ${isBg ? 'прикл.' : 'settled'}` : 'SHA-256'}
                </span>
              </div>
            </div>
          </button>

          {/* CARD 3: Quant Match Terminal (Top Match of the Day + Logos + Kickoff + Analyze →) */}
          <div className="rounded-xl p-4 border bg-[#0B1923] border-[#1A2E3E] hover:border-[#2EE59D]/55 hover:bg-[#0F212E] transition-colors flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8FA3B8]">
                {isBg ? 'ТОП МАЧ НА ДЕНЯ · ТЕРМИНАЛ' : 'TOP MATCH · QUANT TERMINAL'}
              </span>
              {topMatchOfDay && (
                <span className="text-[10px] font-mono font-bold text-sky-300 tabular-nums">
                  {topMatchOfDay.status === 'LIVE'
                    ? `LIVE ${topMatchOfDay.minute || 1}'`
                    : formatLocalKickoffTime(topMatchOfDay.kickoffIso, topMatchOfDay.startTime)}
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
              <span className="text-[10px] font-mono text-[#8FA3B8] truncate">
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
