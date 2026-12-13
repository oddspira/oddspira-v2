import React, { useMemo } from 'react';
import { Language, Match } from '../types';
import { PRESSURE_TIMELINE_I18N } from '../utils/analysisI18n';

export interface MatchIntelTelemetry {
  fixtureId?: string;
  status?: 'LIVE' | 'SCHEDULED' | 'FINISHED';
  statusShort?: string;
  minute?: number;
  elapsed?: number;
  homeScore?: number;
  awayScore?: number;
  hasRealStats?: boolean;
  stats?: {
    possessionHome: number;
    possessionAway: number;
    shotsHome: number;
    shotsAway: number;
    shotsOnTargetHome: number;
    shotsOnTargetAway: number;
    cornersHome: number;
    cornersAway: number;
    dangerousAttacksHome?: number;
    dangerousAttacksAway?: number;
    xgHome?: number;
    xgAway?: number;
    hasApiXg?: boolean;
  } | null;
  events?: Array<{
    min: string;
    elapsed?: number;
    extraTime?: number;
    type?: string;
    detail?: string;
    player?: string;
    team: 'home' | 'away';
    icon: string;
    title: string;
    sub: string;
    highlight?: boolean;
  }>;
}

interface RealTimePressureMeterProps {
  match: Match;
  liveIntel?: MatchIntelTelemetry | null;
  preXgHome: number;
  preXgAway: number;
  language: Language;
}

interface NormalizedTimelineEvent {
  id: string;
  elapsed: number;
  extraTime?: number;
  minLabel: string;
  kind: 'goal' | 'yellow_card' | 'red_card';
  team: 'home' | 'away';
  player: string;
  detail: string;
  icon: '⚽' | '🟨' | '🟥';
}

function parseMinuteFromString(raw: string): number {
  const m = String(raw || '').match(/\d+/);
  return m ? Number(m[0]) : 0;
}

export const RealTimePressureMeter: React.FC<RealTimePressureMeterProps> = ({
  match,
  liveIntel,
  preXgHome,
  preXgAway,
  language,
}) => {
  const t = PRESSURE_TIMELINE_I18N[language] || PRESSURE_TIMELINE_I18N.en;

  // Match intel applies strictly if it matches the currently active fixture
  const matchedIntel =
    liveIntel && (!liveIntel.fixtureId || liveIntel.fixtureId === match.id)
      ? liveIntel
      : null;

  // Determine honest match phase strictly from real API-Football statusShort / status
  const rawShort = String(matchedIntel?.statusShort || '').toUpperCase();
  const resolvedStatus = matchedIntel?.status || match.status;

  const isPreMatch =
    rawShort === 'NS' ||
    rawShort === 'TBD' ||
    rawShort === 'PST' ||
    (resolvedStatus === 'SCHEDULED' && !['1H', 'HT', '2H', 'ET', 'LIVE', 'FT', 'AET', 'PEN'].includes(rawShort));

  const isFinished =
    !isPreMatch &&
    (['FT', 'AET', 'PEN'].includes(rawShort) || resolvedStatus === 'FINISHED');

  const isHalftime = !isPreMatch && !isFinished && rawShort === 'HT';
  const isLive = !isPreMatch && !isFinished;

  // Honest elapsed minute strictly capped to real played time
  const elapsedRaw = isPreMatch
    ? 0
    : isFinished
    ? 90
    : isHalftime
    ? 45
    : Math.max(
        1,
        Number(matchedIntel?.elapsed ?? matchedIntel?.minute ?? match.minute ?? 1)
      );
  const elapsedClamped = Math.min(90, Math.max(0, elapsedRaw));
  const progressPct = isPreMatch
    ? 0
    : isFinished
    ? 100
    : Math.min(100, Number(((elapsedClamped / 90) * 100).toFixed(2)));
  const remainingMinutes = isPreMatch ? 90 : isFinished ? 0 : Math.max(0, 90 - elapsedClamped);

  const currentMinuteBadge = isPreMatch
    ? t.preMatchBadge
    : isFinished
    ? rawShort || t.finishedBadge
    : isHalftime
    ? t.halftimeBadge
    : elapsedRaw > 90
    ? `90+${elapsedRaw - 90}'`
    : `${elapsedRaw}'`;

  // Merge real accumulated statistics from API-Football (preferring fresh match-intel over live-feed)
  const intelStats = matchedIntel?.stats || null;
  const hasRealOpticalStats = Boolean(
    !isPreMatch && (matchedIntel?.hasRealStats || intelStats || match.hasRealStats)
  );

  const homeDangerous = !isPreMatch
    ? Number(intelStats?.dangerousAttacksHome ?? match.stats.dangerousAttacksHome ?? 0)
    : 0;
  const awayDangerous = !isPreMatch
    ? Number(intelStats?.dangerousAttacksAway ?? match.stats.dangerousAttacksAway ?? 0)
    : 0;

  const homeShots = !isPreMatch
    ? Number(intelStats?.shotsHome ?? match.stats.shotsHome ?? 0)
    : 0;
  const awayShots = !isPreMatch
    ? Number(intelStats?.shotsAway ?? match.stats.shotsAway ?? 0)
    : 0;

  const homeSot = !isPreMatch
    ? Number(intelStats?.shotsOnTargetHome ?? match.stats.shotsOnTargetHome ?? 0)
    : 0;
  const awaySot = !isPreMatch
    ? Number(intelStats?.shotsOnTargetAway ?? match.stats.shotsOnTargetAway ?? 0)
    : 0;

  const homeCorners = !isPreMatch
    ? Number(intelStats?.cornersHome ?? match.stats.cornersHome ?? 0)
    : 0;
  const awayCorners = !isPreMatch
    ? Number(intelStats?.cornersAway ?? match.stats.cornersAway ?? 0)
    : 0;

  const homePossession = !isPreMatch && hasRealOpticalStats
    ? Number(intelStats?.possessionHome ?? match.stats.possessionHome ?? 0)
    : 0;
  const awayPossession = !isPreMatch && hasRealOpticalStats
    ? Number(intelStats?.possessionAway ?? match.stats.possessionAway ?? 0)
    : 0;

  const hasApiLiveXg = Boolean(
    !isPreMatch &&
      (intelStats?.hasApiXg ||
        (typeof intelStats?.xgHome === 'number' && intelStats.xgHome > 0) ||
        (typeof intelStats?.xgAway === 'number' && intelStats.xgAway > 0))
  );
  const homeLiveXg = hasApiLiveXg ? Number(intelStats?.xgHome ?? 0) : null;
  const awayLiveXg = hasApiLiveXg ? Number(intelStats?.xgAway ?? 0) : null;

  // Real Attack Tempo per minute: (Dangerous Attacks + Total Shots) / elapsed
  const totalAttackActions = homeDangerous + awayDangerous + homeShots + awayShots;
  const tempoPerMin = isPreMatch
    ? 0
    : totalAttackActions / Math.max(1, elapsedRaw);

  // Real Attack Pressure Balance (Home % vs Away %) — strictly from accumulated live stats (never drawn pre-match)
  const pressureBalance = useMemo(() => {
    if (isPreMatch) {
      return { hasLiveSignal: false, homePct: 50, awayPct: 50 };
    }
    const homeScore =
      homeDangerous * 1.2 +
      homeSot * 6.0 +
      homeShots * 2.5 +
      homeCorners * 3.5 +
      (homeLiveXg ?? 0) * 18.0 +
      (homePossession > 0 ? homePossession * 0.25 : 0);
    const awayScore =
      awayDangerous * 1.2 +
      awaySot * 6.0 +
      awayShots * 2.5 +
      awayCorners * 3.5 +
      (awayLiveXg ?? 0) * 18.0 +
      (awayPossession > 0 ? awayPossession * 0.25 : 0);

    const total = homeScore + awayScore;
    if (total <= 0) {
      return { hasLiveSignal: false, homePct: 50, awayPct: 50 };
    }
    const homePct = Math.min(92, Math.max(8, Math.round((homeScore / total) * 100)));
    return {
      hasLiveSignal: true,
      homePct,
      awayPct: 100 - homePct,
    };
  }, [
    isPreMatch,
    homeDangerous,
    awayDangerous,
    homeSot,
    awaySot,
    homeShots,
    awayShots,
    homeCorners,
    awayCorners,
    homeLiveXg,
    awayLiveXg,
    homePossession,
    awayPossession,
  ]);

  // Filter ONLY official Goals (⚽) and Yellow/Red Cards (🟨/🟥) up to elapsed minute
  const timelineEvents = useMemo<NormalizedTimelineEvent[]>(() => {
    if (isPreMatch) return [];

    const out: NormalizedTimelineEvent[] = [];

    if (matchedIntel?.events && matchedIntel.events.length > 0) {
      matchedIntel.events.forEach((ev, idx) => {
        const rawType = String(ev.type || '').toLowerCase();
        const rawDetail = String(ev.detail || ev.sub || '').toLowerCase();
        const isGoal = rawType === 'goal' || ev.icon === '⚽';
        const isRed =
          (rawType === 'card' && rawDetail.includes('red')) || ev.icon === '🟥';
        const isYellow =
          (rawType === 'card' && !rawDetail.includes('red')) || ev.icon === '🟨';

        if (!isGoal && !isRed && !isYellow) return;

        const evMin =
          typeof ev.elapsed === 'number' && ev.elapsed > 0
            ? ev.elapsed
            : parseMinuteFromString(ev.min);

        if (isLive && evMin > Math.max(elapsedRaw + 5, 1)) return;

        const cleanPlayer =
          ev.player ||
          String(ev.title || '')
            .replace(/^GOAL!\s*/i, '')
            .trim() ||
          (ev.team === 'home' ? match.homeTeam : match.awayTeam);

        out.push({
          id: `intel-${idx}-${evMin}-${cleanPlayer}`,
          elapsed: Math.max(1, evMin),
          extraTime: ev.extraTime,
          minLabel: ev.min || `${Math.max(1, evMin)}'`,
          kind: isGoal ? 'goal' : isRed ? 'red_card' : 'yellow_card',
          team: ev.team === 'away' ? 'away' : 'home',
          player: cleanPlayer,
          detail: ev.detail || (isGoal ? t.goalLabel : isRed ? t.redCardLabel : t.yellowCardLabel),
          icon: isGoal ? '⚽' : isRed ? '🟥' : '🟨',
        });
      });
    } else if (Array.isArray(match.events) && match.events.length > 0) {
      match.events.forEach((ev, idx) => {
        if (ev.type !== 'goal' && ev.type !== 'yellow_card' && ev.type !== 'red_card') return;
        const evMin = Math.max(1, Number(ev.minute || 1));
        if (isLive && evMin > Math.max(elapsedRaw + 5, 1)) return;

        out.push({
          id: `feed-${idx}-${evMin}-${ev.type}`,
          elapsed: evMin,
          minLabel: `${evMin}'`,
          kind: ev.type,
          team: ev.team,
          player: ev.description || (ev.team === 'home' ? match.homeTeam : match.awayTeam),
          detail:
            ev.type === 'goal'
              ? t.goalLabel
              : ev.type === 'red_card'
              ? t.redCardLabel
              : t.yellowCardLabel,
          icon: ev.type === 'goal' ? '⚽' : ev.type === 'red_card' ? '🟥' : '🟨',
        });
      });
    }

    return out.sort((a, b) => a.elapsed - b.elapsed || (a.extraTime || 0) - (b.extraTime || 0));
  }, [
    isPreMatch,
    isLive,
    elapsedRaw,
    matchedIntel?.events,
    match.events,
    match.homeTeam,
    match.awayTeam,
    t.goalLabel,
    t.yellowCardLabel,
    t.redCardLabel,
  ]);

  const timelineTicks = [
    { min: 0, label: "0'" },
    { min: 15, label: "15'" },
    { min: 30, label: "30'" },
    { min: 45, label: "45'" },
    { min: 60, label: "60'" },
    { min: 75, label: "75'" },
    { min: 90, label: "90'" },
  ];

  return (
    <section className="rounded-2xl border border-[#1E3342] bg-[#08131A] p-4 sm:p-6 space-y-5">
      {/* Header Row: Title, Match Phase Status & Attack Tempo */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#142633] pb-4">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base sm:text-lg font-bold tracking-tight text-[#F8FAFC]">
              {t.title}
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-bold tabular-nums border ${
                isPreMatch
                  ? 'bg-[#F5B942]/10 text-[#F5B942] border-[#F5B942]/35'
                  : isFinished
                  ? 'bg-[#142633] text-[#94A3B8] border-[#253C4D]'
                  : 'bg-[#2EE59D]/12 text-[#2EE59D] border-[#2EE59D]/40'
              }`}
            >
              {isLive && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#2EE59D] motion-safe:animate-pulse" />
              )}
              {isLive && !isHalftime ? `${t.liveBadge} · ${currentMinuteBadge}` : currentMinuteBadge}
            </span>
          </div>
          <p className="text-xs text-[#94A3B8] leading-relaxed">{t.subtitle}</p>
        </div>

        {/* Real Attack Tempo Box */}
        <div className="flex items-center justify-between sm:justify-end gap-4 sm:text-right shrink-0 pt-1 sm:pt-0">
          <div>
            <div className="text-[11px] text-[#94A3B8] font-medium">{t.tempoLabel}</div>
            <div className="text-lg sm:text-xl font-mono font-bold tabular-nums text-[#F8FAFC] leading-tight">
              {tempoPerMin.toFixed(2)}{' '}
              <span className="text-xs font-normal text-[#94A3B8]">{t.perMinUnit}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Attack Pressure Balance (Live/Finished) OR Pre-xG Baseline Notice (Pre-Match) */}
      <div className="space-y-3">
        {isPreMatch ? (
          <div className="rounded-xl border border-[#1A2E3B] bg-[#0B1923] px-3.5 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-[#CBD5E1]">{t.preMatchXgBalanceLabel}</span>
              <span className="font-mono text-[11px] text-[#F5B942] tabular-nums">
                {t.preMatchBadge} · 0.00 {t.perMinUnit}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 text-sm font-mono tabular-nums">
              <div className="min-w-0 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#2EE59D] shrink-0" />
                <span className="text-[#F8FAFC] font-semibold truncate">{match.homeTeam}</span>
                <span className="text-[#2EE59D] font-bold shrink-0">
                  {preXgHome.toFixed(2)} λ
                </span>
              </div>
              <div className="min-w-0 flex items-center gap-2 text-right">
                <span className="text-[#38BDF8] font-bold shrink-0">
                  {preXgAway.toFixed(2)} λ
                </span>
                <span className="text-[#F8FAFC] font-semibold truncate">{match.awayTeam}</span>
                <span className="w-2 h-2 rounded-full bg-[#38BDF8] shrink-0" />
              </div>
            </div>

            <p className="text-[11px] text-[#94A3B8]">{t.preMatchNotice}</p>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-[#94A3B8] font-medium">{t.pressureBalanceLabel}</span>
              {!pressureBalance.hasLiveSignal && (
                <span className="text-[11px] text-[#F5B942]">{t.awaitingLiveStats}</span>
              )}
            </div>

            {/* Team names & live pressure percentages */}
            <div className="flex items-center justify-between gap-3 text-xs sm:text-sm font-mono tabular-nums">
              <div className="min-w-0 flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#2EE59D] shrink-0" />
                <span className="text-[#F8FAFC] font-semibold truncate">{match.homeTeam}</span>
                <span className="text-[#2EE59D] font-bold shrink-0">
                  {pressureBalance.homePct}%
                </span>
              </div>
              <div className="min-w-0 flex items-center gap-2">
                <span className="text-[#38BDF8] font-bold shrink-0">
                  {pressureBalance.awayPct}%
                </span>
                <span className="text-[#F8FAFC] font-semibold truncate">{match.awayTeam}</span>
                <span className="w-2.5 h-2.5 rounded-sm bg-[#38BDF8] shrink-0" />
              </div>
            </div>

            {/* Two-color Attack Pressure Balance Bar (#2EE59D Home vs #38BDF8 Away) */}
            <div
              className="w-full h-3 rounded-full bg-[#0D1E29] overflow-hidden flex border border-[#1A2F3D]"
              role="img"
              aria-label={`${match.homeTeam} ${pressureBalance.homePct}% vs ${match.awayTeam} ${pressureBalance.awayPct}%`}
            >
              <div
                className="h-full bg-[#2EE59D] transition-[width] duration-300 ease-out"
                style={{ width: `${pressureBalance.homePct}%` }}
              />
              <div className="w-[2px] h-full bg-[#08131A] shrink-0" />
              <div
                className="h-full bg-[#38BDF8] transition-[width] duration-300 ease-out"
                style={{ width: `${pressureBalance.awayPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Two Clean Team Stat Cards (Home vs Away) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {/* Home Team Metrics Card */}
          <div className="rounded-xl border border-[#19303E] bg-[#0B1822] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#142633]">
              <div className="min-w-0 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#2EE59D] shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-[#F8FAFC] truncate">
                  {match.homeTeam}
                </span>
              </div>
              <span className="text-xs font-mono font-bold tabular-nums text-[#2EE59D] shrink-0">
                {isPreMatch
                  ? `${t.preXgLabel}: ${preXgHome.toFixed(2)}`
                  : `${t.liveXgLabel}: ${homeLiveXg !== null ? homeLiveXg.toFixed(2) : '—'}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
              <div className="min-w-0">
                <div className="text-[10px] text-[#94A3B8] truncate">
                  {t.dangerousAttacksLabel}
                </div>
                <div className="text-sm sm:text-base font-bold text-[#F8FAFC] mt-0.5">
                  {isPreMatch ? '—' : homeDangerous}
                </div>
              </div>
              <div className="min-w-0 border-x border-[#142633] px-1">
                <div className="text-[10px] text-[#94A3B8] truncate">
                  {t.shotsOnTargetLabel}
                </div>
                <div className="text-sm sm:text-base font-bold text-[#F8FAFC] mt-0.5">
                  {isPreMatch ? '—' : `${homeSot} / ${homeShots}`}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-[#94A3B8] truncate">
                  {t.cornersLabel} · {t.possessionLabel}
                </div>
                <div className="text-sm sm:text-base font-bold text-[#F8FAFC] mt-0.5">
                  {isPreMatch
                    ? '—'
                    : `${homeCorners} · ${homePossession > 0 ? `${homePossession}%` : '—'}`}
                </div>
              </div>
            </div>
          </div>

          {/* Away Team Metrics Card */}
          <div className="rounded-xl border border-[#19303E] bg-[#0B1822] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#142633]">
              <div className="min-w-0 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#38BDF8] shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-[#F8FAFC] truncate">
                  {match.awayTeam}
                </span>
              </div>
              <span className="text-xs font-mono font-bold tabular-nums text-[#38BDF8] shrink-0">
                {isPreMatch
                  ? `${t.preXgLabel}: ${preXgAway.toFixed(2)}`
                  : `${t.liveXgLabel}: ${awayLiveXg !== null ? awayLiveXg.toFixed(2) : '—'}`}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
              <div className="min-w-0">
                <div className="text-[10px] text-[#94A3B8] truncate">
                  {t.dangerousAttacksLabel}
                </div>
                <div className="text-sm sm:text-base font-bold text-[#F8FAFC] mt-0.5">
                  {isPreMatch ? '—' : awayDangerous}
                </div>
              </div>
              <div className="min-w-0 border-x border-[#142633] px-1">
                <div className="text-[10px] text-[#94A3B8] truncate">
                  {t.shotsOnTargetLabel}
                </div>
                <div className="text-sm sm:text-base font-bold text-[#F8FAFC] mt-0.5">
                  {isPreMatch ? '—' : `${awaySot} / ${awayShots}`}
                </div>
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-[#94A3B8] truncate">
                  {t.cornersLabel} · {t.possessionLabel}
                </div>
                <div className="text-sm sm:text-base font-bold text-[#F8FAFC] mt-0.5">
                  {isPreMatch
                    ? '—'
                    : `${awayCorners} · ${awayPossession > 0 ? `${awayPossession}%` : '—'}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Honest Chronological Match Timeline (0' -> elapsed' -> 90') */}
      <div className="space-y-3 pt-2 border-t border-[#142633]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#F8FAFC]">{t.timelineTitle}</span>
          <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
            <span className="text-[#2EE59D]">
              {t.elapsedLabel}: {elapsedClamped}&apos;
            </span>
            <span className="text-[#64748B]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#94A3B8]">
              {t.remainingLabel}: {remainingMinutes} {t.minUnit}
            </span>
          </div>
        </div>

        {/* Visual Timeline Track with Event Pins (strictly inside played range) */}
        <div className="pt-6 pb-7 px-1">
          <div className="relative w-full h-3 rounded-full bg-[#0D1A24] border border-[#1B2F3D]">
            {/* Unplayed dark pattern background label (only if enough space remains) */}
            {remainingMinutes >= 15 && (
              <div
                className="absolute inset-y-0 right-0 flex items-center justify-end pr-2 pointer-events-none overflow-hidden"
                style={{ left: `${progressPct}%` }}
              >
                <span className="text-[9px] font-mono uppercase tracking-wider text-[#475569] truncate">
                  {t.unplayedZoneLabel} · {remainingMinutes} {t.minUnit}
                </span>
              </div>
            )}

            {/* Played Progress Fill strictly up to elapsed / 90 */}
            {progressPct > 0 && (
              <div
                className="h-full rounded-l-full bg-gradient-to-r from-[#2EE59D]/45 via-[#2EE59D]/75 to-[#2EE59D] transition-[width] duration-300"
                style={{
                  width: `${progressPct}%`,
                  borderTopRightRadius: progressPct >= 99.5 ? '9999px' : '2px',
                  borderBottomRightRadius: progressPct >= 99.5 ? '9999px' : '2px',
                }}
              />
            )}

            {/* Halftime subtle hairline divider at 50% (45') */}
            <div
              className="absolute top-0 bottom-0 w-px bg-[#253D4F] pointer-events-none"
              style={{ left: '50%' }}
            />

            {/* Live Pulsing Current-Minute Marker */}
            {isLive && (
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 flex flex-col items-center"
                style={{ left: `${progressPct}%` }}
              >
                <span className="absolute -top-6 px-1.5 py-0.5 rounded bg-[#2EE59D] text-[#08131A] text-[10px] font-mono font-extrabold tabular-nums whitespace-nowrap shadow">
                  {currentMinuteBadge}
                </span>
                <span className="relative flex h-3.5 w-3.5 items-center justify-center">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[#2EE59D] opacity-60 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#2EE59D] ring-2 ring-[#08131A]" />
                </span>
              </div>
            )}

            {/* Real API-Football Events (Goals & Cards) pinned at exact minute */}
            {timelineEvents.map((ev) => {
              const rawPos = (Math.min(90, Math.max(0, ev.elapsed)) / 90) * 100;
              // Keep icons strictly inside played segment and visible within container bounds
              const cappedPos = Math.min(progressPct || 100, rawPos);
              const leftPct = Math.min(98, Math.max(2, cappedPos));
              const isHomeEv = ev.team === 'home';

              return (
                <div
                  key={ev.id}
                  title={`${ev.minLabel} · ${ev.player} (${ev.detail})`}
                  className={`absolute -translate-x-1/2 z-10 flex flex-col items-center group cursor-default ${
                    isHomeEv ? 'bottom-full mb-1' : 'top-full mt-1'
                  }`}
                  style={{ left: `${leftPct}%` }}
                >
                  <span
                    className={`text-xs leading-none select-none drop-shadow ${
                      ev.kind === 'goal' ? 'scale-110' : ''
                    }`}
                  >
                    {ev.icon}
                  </span>
                  <span
                    className={`w-px h-1.5 ${
                      isHomeEv ? 'bg-[#2EE59D]/70 mt-0.5' : 'bg-[#38BDF8]/70 order-first mb-0.5'
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Axis Tick Labels (0', 15', 30', 45', 60', 75', 90') */}
          <div className="relative w-full h-4 mt-2 font-mono text-[10px] text-[#64748B] tabular-nums select-none">
            {timelineTicks.map((tk) => {
              const leftPct = (tk.min / 90) * 100;
              const alignClass =
                tk.min === 0
                  ? 'translate-x-0'
                  : tk.min === 90
                  ? '-translate-x-full'
                  : '-translate-x-1/2';
              const isPlayedTick = !isPreMatch && tk.min <= elapsedClamped;
              return (
                <span
                  key={tk.min}
                  className={`absolute top-0 ${alignClass} ${
                    isPlayedTick ? 'text-[#CBD5E1] font-semibold' : 'text-[#475569]'
                  }`}
                  style={{ left: `${leftPct}%` }}
                >
                  {tk.label}
                </span>
              );
            })}
          </div>
        </div>

        {/* Compact Real Match Events List (Goals & Cards) OR Honest Empty State */}
        <div className="space-y-2">
          <div className="text-[11px] font-medium text-[#94A3B8]">{t.eventsTitle}</div>

          {timelineEvents.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {timelineEvents.map((ev) => {
                const isHomeEv = ev.team === 'home';
                return (
                  <div
                    key={`chip-${ev.id}`}
                    className="inline-flex items-center gap-1.5 max-w-full rounded-lg border border-[#1B3140] bg-[#0B1923] px-2.5 py-1 text-xs"
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        isHomeEv ? 'bg-[#2EE59D]' : 'bg-[#38BDF8]'
                      }`}
                    />
                    <span className="font-mono font-bold tabular-nums text-[#F5B942] shrink-0">
                      {ev.minLabel}
                    </span>
                    <span className="shrink-0" aria-hidden="true">
                      {ev.icon}
                    </span>
                    <span className="text-[#F8FAFC] font-medium truncate max-w-[160px] sm:max-w-[220px]">
                      {ev.player}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-[#152836] bg-[#0A1720] px-3 py-2 text-xs text-[#94A3B8]">
              {isPreMatch
                ? t.noEventsPreMatch
                : isFinished
                ? t.noEventsFinished
                : t.noEventsLive}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
