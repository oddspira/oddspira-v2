import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActiveTab, Language, Match } from '../types';
import { TeamBadge } from './TeamBadge';
import { useOddsFormat } from '../utils/oddsFormat';

interface LineMovementApiItem {
  key: string;
  matchId: string;
  direction: 'dropping' | 'rising';
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  homeTeamId?: number;
  awayTeamId?: number;
  league: string;
  kickoffIso?: string;
  startTime?: string;
  marketKey: string;
  marketLabel: string;
  openingOdds: number;
  currentOdds: number;
  deltaPct: number;
  fairOdds: number;
  evPct: number;
  hasPositiveEv: boolean;
}

interface LiveMarketPulseProps {
  language: Language;
  matches: Match[];
  setActiveTab: (tab: ActiveTab) => void;
  onOpenMatch?: (match: Match) => void;
}

const MARKET_LABEL_MAP: Record<string, { en: string; bg: string }> = {
  homewin: { en: '1X2 · 1', bg: '1X2 · 1' },
  'ft1x2.home': { en: '1X2 · 1', bg: '1X2 · 1' },
  '1x2·1': { en: '1X2 · 1', bg: '1X2 · 1' },
  draw: { en: '1X2 · X', bg: '1X2 · X' },
  'ft1x2.draw': { en: '1X2 · X', bg: '1X2 · X' },
  '1x2·x': { en: '1X2 · X', bg: '1X2 · X' },
  awaywin: { en: '1X2 · 2', bg: '1X2 · 2' },
  'ft1x2.away': { en: '1X2 · 2', bg: '1X2 · 2' },
  '1x2·2': { en: '1X2 · 2', bg: '1X2 · 2' },
  dc1x: { en: '1X', bg: '1X' },
  dc12: { en: '12', bg: '12' },
  dcx2: { en: 'X2', bg: 'X2' },
  o15: { en: 'O 1.5', bg: 'Над 1.5' },
  over15: { en: 'O 1.5', bg: 'Над 1.5' },
  u15: { en: 'U 1.5', bg: 'Под 1.5' },
  under15: { en: 'U 1.5', bg: 'Под 1.5' },
  o25: { en: 'O 2.5', bg: 'Над 2.5' },
  over25: { en: 'O 2.5', bg: 'Над 2.5' },
  'goalsou.over25': { en: 'O 2.5', bg: 'Над 2.5' },
  u25: { en: 'U 2.5', bg: 'Под 2.5' },
  under25: { en: 'U 2.5', bg: 'Под 2.5' },
  'goalsou.under25': { en: 'U 2.5', bg: 'Под 2.5' },
  o35: { en: 'O 3.5', bg: 'Над 3.5' },
  over35: { en: 'O 3.5', bg: 'Над 3.5' },
  u35: { en: 'U 3.5', bg: 'Под 3.5' },
  under35: { en: 'U 3.5', bg: 'Под 3.5' },
  btts: { en: 'BTTS', bg: 'Гол/Гол' },
  bttsyes: { en: 'BTTS', bg: 'Гол/Гол' },
  'btts.yes': { en: 'BTTS', bg: 'Гол/Гол' },
  bttsno: { en: 'BTTS No', bg: 'Няма Г/Г' },
  'btts.no': { en: 'BTTS No', bg: 'Няма Г/Г' },
};

export function formatPulseMarketLabel(raw: string | undefined, isBg: boolean): string {
  const clean = String(raw || '').trim();
  if (!clean) return '1X2';
  const normalized = clean.toLowerCase().replace(/[\s_-]+/g, '');
  const exact = MARKET_LABEL_MAP[normalized] || MARKET_LABEL_MAP[clean.toLowerCase()];
  if (exact) return isBg ? exact.bg : exact.en;
  return clean;
}

function shortTeamName(name: string): string {
  const clean = String(name || '').trim();
  if (clean.length <= 13) return clean;
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    const first = parts[0];
    const last = parts[parts.length - 1];
    if (first.length <= 3) return `${first} ${last}`.slice(0, 14);
    if (last.length <= 6 && first.length + last.length + 1 <= 15) return `${first} ${last}`;
    return first.slice(0, 13);
  }
  return clean.slice(0, 13);
}

const ITEMS_PER_PAGE = 3;
const MAX_ITEMS = 12; // Up to 4 pages x 3 items = 12 matches

export function LiveMarketPulse({
  language,
  matches,
  setActiveTab,
  onOpenMatch,
}: LiveMarketPulseProps) {
  const { formatOdds } = useOddsFormat();
  const isBg = language === 'bg';

  const [directionTab, setDirectionTab] = useState<'dropping' | 'rising'>('dropping');
  const [pageIdx, setPageIdx] = useState(0);
  const [apiDropping, setApiDropping] = useState<LineMovementApiItem[]>([]);
  const [apiRising, setApiRising] = useState<LineMovementApiItem[]>([]);
  const [loading, setLoading] = useState(true);
  const lastFetchRef = useRef<number>(0);
  const userSelectedTabRef = useRef<boolean>(false);

  const loadLineMovement = useCallback(async () => {
    lastFetchRef.current = Date.now();
    try {
      const r = await fetch('/api/football/line-movement');
      if (!r.ok) return;
      const data = await r.json();
      if (data?.ok) {
        setApiDropping(Array.isArray(data.dropping) ? data.dropping.slice(0, MAX_ITEMS) : []);
        setApiRising(Array.isArray(data.rising) ? data.rising.slice(0, MAX_ITEMS) : []);
      }
    } catch {
      // keep existing live data silently
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLineMovement();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadLineMovement();
      }
    }, 60 * 1000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastFetchRef.current >= 60 * 1000) {
        loadLineMovement();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loadLineMovement]);

  // Index upcoming matches by ID for instant click-through to Match Analysis
  const matchLookup = useMemo(() => {
    const map = new Map<string, Match>();
    for (const m of matches) {
      map.set(m.id, m);
    }
    return map;
  }, [matches]);

  // Strictly upcoming live fallback from `matches` prop if SQLite history is still warming up (ZERO static mocks)
  const fallbackUpcomingDropping = useMemo<LineMovementApiItem[]>(() => {
    const nowMs = Date.now();
    const horizonMs = nowMs + 48 * 60 * 60 * 1000;
    const result: LineMovementApiItem[] = [];

    for (const m of matches) {
      if (m.status !== 'SCHEDULED') continue;
      if (m.kickoffIso) {
        const ko = Date.parse(m.kickoffIso);
        if (Number.isFinite(ko) && (ko <= nowMs - 2 * 60 * 1000 || ko > horizonMs)) continue;
      }
      if (!m.droppingOdds || Number(m.droppingOdds.dropPercent) < 1.2) continue;

      const d = m.droppingOdds;
      const openVal = Number(d.openingOdds || 0);
      const currVal = Number(d.currentOdds || 0);
      if (openVal <= 1.05 || currVal <= 1.05 || currVal >= openVal) continue;

      const key = String(d.labelKey || d.marketKey || 'homeWin');
      const fairProb =
        key === 'awayWin'
          ? m.fairOdds?.awayProb || 0.35
          : key === 'draw'
          ? m.fairOdds?.drawProb || 0.28
          : key === 'over25'
          ? m.fairOdds?.over25Prob || 0.52
          : key === 'bttsYes'
          ? m.fairOdds?.bttsProb || 0.52
          : m.fairOdds?.homeProb || 0.48;
      const fairOdds = Number((1 / Math.max(0.08, fairProb)).toFixed(2));
      const evPct = Number(((fairProb * currVal - 1) * 100).toFixed(1));
      const hasPositiveEv = currVal > fairOdds && evPct >= 0.5 && evPct <= 25.0;

      result.push({
        key: `live-drop-${m.id}`,
        matchId: m.id,
        direction: 'dropping',
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        homeLogo: m.homeLogo,
        awayLogo: m.awayLogo,
        homeTeamId: m.homeTeamId,
        awayTeamId: m.awayTeamId,
        league: m.league,
        kickoffIso: m.kickoffIso,
        startTime: m.startTime,
        marketKey: key,
        marketLabel: formatPulseMarketLabel(key, isBg),
        openingOdds: Number(openVal.toFixed(2)),
        currentOdds: Number(currVal.toFixed(2)),
        deltaPct: Number((-Math.abs(Number(d.dropPercent))).toFixed(1)),
        fairOdds,
        evPct,
        hasPositiveEv,
      });
    }

    return result.sort((a, b) => a.deltaPct - b.deltaPct).slice(0, MAX_ITEMS);
  }, [matches, isBg]);

  const droppingList = apiDropping.length > 0 ? apiDropping : fallbackUpcomingDropping;
  const risingList = apiRising;

  // Smart Default Tab: on initial hydration (before manual user click), pick the more active tab
  // if Dropping has 0 matches or fewer than 2 while Rising has strictly more matches.
  useEffect(() => {
    if (userSelectedTabRef.current) return;
    const dropCount = droppingList.length;
    const riseCount = risingList.length;
    if ((dropCount === 0 && riseCount > 0) || (dropCount < 2 && riseCount > dropCount)) {
      setDirectionTab('rising');
      setPageIdx(0);
    } else if (dropCount >= 2 && directionTab !== 'dropping') {
      setDirectionTab('dropping');
      setPageIdx(0);
    }
  }, [droppingList.length, risingList.length, directionTab]);

  const activeList = directionTab === 'dropping' ? droppingList : risingList;
  const otherTab: 'dropping' | 'rising' = directionTab === 'dropping' ? 'rising' : 'dropping';
  const otherList = otherTab === 'dropping' ? droppingList : risingList;

  const totalPages = Math.max(1, Math.ceil(activeList.length / ITEMS_PER_PAGE));
  const safePageIdx = Math.min(pageIdx, totalPages - 1);

  const visibleItems = useMemo(() => {
    const start = safePageIdx * ITEMS_PER_PAGE;
    return activeList.slice(start, start + ITEMS_PER_PAGE);
  }, [activeList, safePageIdx]);

  const handleTabSwitch = (nextTab: 'dropping' | 'rising') => {
    userSelectedTabRef.current = true;
    setDirectionTab(nextTab);
    setPageIdx(0);
  };

  const handlePrevPage = () => {
    setPageIdx((prev) => (prev <= 0 ? totalPages - 1 : prev - 1));
  };

  const handleNextPage = () => {
    setPageIdx((prev) => (prev + 1 >= totalPages ? 0 : prev + 1));
  };

  // Adaptive grid columns: 3+ visible -> md:grid-cols-3, 1 or 2 visible -> md:grid-cols-2 (zero empty space)
  const gridColsClass =
    visibleItems.length >= 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2';

  return (
    <section
      aria-label="Market Pulse Line Movement"
      className="rounded-xl border border-[#1B2F40] bg-[#08131A]/95 px-3 sm:px-4 py-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.45)]"
    >
      {/* TOP BAR: Title + Dropping/Rising Tab Switcher | Manual Pagination (1/N < >) + All link */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-[#162837]">
        {/* Left: Live Indicator + Title + 2-Tab Switcher */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2EE59D] opacity-65" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2EE59D]" />
            </span>
            <span className="text-[10px] sm:text-[11px] font-mono font-black uppercase tracking-wider text-[#F8FAFC] whitespace-nowrap">
              MARKET PULSE <span className="text-[#475569]">·</span>{' '}
              <span className="text-[#2EE59D]">LINE MOVEMENT</span>
            </span>
          </div>

          <div
            role="tablist"
            aria-label={isBg ? 'Движение на коефициентите' : 'Line movement direction'}
            className="inline-flex items-center rounded-lg bg-[#0C1B26] border border-[#1B3042] p-0.5 font-mono text-[10px] sm:text-[11px] tabular-nums"
          >
            <button
              type="button"
              role="tab"
              aria-selected={directionTab === 'dropping'}
              onClick={() => handleTabSwitch('dropping')}
              className={`px-2 py-1 rounded-md font-bold transition-colors cursor-pointer whitespace-nowrap ${
                directionTab === 'dropping'
                  ? 'bg-[#0F2A24] text-[#2EE59D] border border-[#2EE59D]/40'
                  : 'text-[#94a3b8] hover:text-[#F8FAFC] border border-transparent'
              }`}
            >
              ↓ {isBg ? 'Падащи' : 'Dropping'} ({droppingList.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={directionTab === 'rising'}
              onClick={() => handleTabSwitch('rising')}
              className={`px-2 py-1 rounded-md font-bold transition-colors cursor-pointer whitespace-nowrap ${
                directionTab === 'rising'
                  ? 'bg-[#29200C] text-[#F5B942] border border-[#F5B942]/45'
                  : 'text-[#94a3b8] hover:text-[#F8FAFC] border border-transparent'
              }`}
            >
              ↑ {isBg ? 'Качващи се' : 'Rising'} ({risingList.length})
            </button>
          </div>
        </div>

        {/* Right: Compact Manual Pagination (1/N  <  >) + All Link */}
        <div className="flex items-center gap-2 shrink-0 ml-auto font-mono text-[10px] sm:text-[11px] tabular-nums">
          {activeList.length > ITEMS_PER_PAGE && (
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#0C1B26] border border-[#1B3042] px-1.5 py-0.5">
              <span className="text-[#cbd5e1] font-bold px-1">
                {safePageIdx + 1}/{totalPages}
              </span>
              <button
                type="button"
                onClick={handlePrevPage}
                aria-label={isBg ? 'Предишна страница' : 'Previous page'}
                className="w-5 h-5 rounded flex items-center justify-center text-[#94a3b8] hover:text-[#F8FAFC] hover:bg-[#152B3B] transition-colors cursor-pointer"
              >
                &lt;
              </button>
              <button
                type="button"
                onClick={handleNextPage}
                aria-label={isBg ? 'Следваща страница' : 'Next page'}
                className="w-5 h-5 rounded flex items-center justify-center text-[#94a3b8] hover:text-[#F8FAFC] hover:bg-[#152B3B] transition-colors cursor-pointer"
              >
                &gt;
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('dropping-odds')}
            className="text-[11px] font-mono font-bold text-[#94a3b8] hover:text-[#2EE59D] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isBg ? 'Всички →' : 'All →'}
          </button>
        </div>
      </div>

      {/* BODY: Adaptive Grid (3+ -> 3 cols, 2 -> 2 cols, 1 -> match + Market Overview card, 0 -> single compact bar) */}
      {visibleItems.length > 0 ? (
        <div className={`grid ${gridColsClass} gap-2.5`}>
          {visibleItems.map((item) => {
            const matchObj = matchLookup.get(item.matchId);
            const isDrop = item.direction === 'dropping';
            const marketText = formatPulseMarketLabel(item.marketKey || item.marketLabel, isBg);
            const deltaFormatted = `${item.deltaPct > 0 ? '+' : ''}${item.deltaPct.toFixed(1)}%`;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  if (matchObj && onOpenMatch) {
                    onOpenMatch(matchObj);
                  } else {
                    setActiveTab('dropping-odds');
                  }
                }}
                className="group text-left rounded-lg border border-[#182C3C] bg-[#0B1924] hover:border-[#2EE59D]/45 hover:bg-[#0E202E] px-2.5 py-2 transition-colors cursor-pointer min-w-0 flex flex-col justify-center gap-1"
                title={`${item.homeTeam} – ${item.awayTeam} (${item.league})`}
              >
                {/* Line 1: [Emblem] Team 1 – Team 2  +  Oddspira EV Filter Badge */}
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <TeamBadge
                      name={item.homeTeam}
                      logoUrl={item.homeLogo}
                      teamId={item.homeTeamId}
                      size="sm"
                      className="w-4 h-4 shrink-0"
                    />
                    <span className="text-[11px] sm:text-xs font-bold text-[#F8FAFC] group-hover:text-white truncate">
                      {shortTeamName(item.homeTeam)}{' '}
                      <span className="text-[#64748B] font-normal">–</span>{' '}
                      {shortTeamName(item.awayTeam)}
                    </span>
                  </div>

                  {item.hasPositiveEv ? (
                    <span className="px-1.5 py-0.5 rounded bg-[#2EE59D]/14 border border-[#2EE59D]/40 text-[10px] font-mono font-black text-[#2EE59D] tabular-nums whitespace-nowrap shrink-0">
                      +{item.evPct.toFixed(1)}% EV
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-[#F5B942]/12 border border-[#F5B942]/40 text-[10px] font-mono font-bold text-[#F5B942] tabular-nums whitespace-nowrap shrink-0">
                      {isBg ? 'Без EV' : 'No EV'}
                    </span>
                  )}
                </div>

                {/* Line 2: Market · ↓ 2.18 -> 1.94 (-11.0%)  OR  ↑ 2.35 -> 2.68 (+14.0%) */}
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums min-w-0">
                  <span className="text-[#94a3b8] font-semibold truncate">{marketText}</span>
                  <div className="flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <span
                      className={`font-black ${isDrop ? 'text-[#2EE59D]' : 'text-[#F5B942]'}`}
                      aria-hidden="true"
                    >
                      {isDrop ? '↓' : '↑'}
                    </span>
                    <span className="text-[#94a3b8]">{formatOdds(item.openingOdds)}</span>
                    <span className="text-[#475569]" aria-hidden="true">
                      →
                    </span>
                    <span className="font-black text-[#F8FAFC]">
                      {formatOdds(item.currentOdds)}
                    </span>
                    <span
                      className={`font-bold ${isDrop ? 'text-[#2EE59D]' : 'text-[#F5B942]'}`}
                    >
                      ({deltaFormatted})
                    </span>
                  </div>
                </div>
              </button>
            );
          })}

          {/* Companion Market Overview card when exactly 1 match is visible so row fills 100% cleanly */}
          {visibleItems.length === 1 && (
            <div className="rounded-lg border border-[#182C3C] bg-[#0A1721] px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 min-w-0">
              <div className="min-w-0">
                <div className="text-[11px] font-mono font-bold text-[#2EE59D] truncate">
                  {isBg ? 'Пазарен обзор' : 'Market Overview'}
                </div>
                <p className="text-[11px] text-[#94a3b8] leading-snug truncate">
                  {isBg
                    ? 'Следи ранните движения на коефициентите и реалния +EV превес'
                    : 'Track early odds movements and real +EV edge'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('dropping-odds')}
                className="px-2.5 py-1.5 rounded-lg bg-[#0E2522] hover:bg-[#143630] border border-[#2EE59D]/40 text-[11px] font-mono font-bold text-[#2EE59D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isBg ? 'Отвори Dropping Odds скенера →' : 'Open Dropping Odds Scanner →'}
              </button>
            </div>
          )}
        </div>
      ) : (
        /* 0 Matches: Single Compact Horizontal Row (py-3 px-4) — Zero Empty Placeholder Cards */
        <div className="rounded-lg border border-[#162837] bg-[#0A1721] py-3 px-4 flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-xs font-mono text-[#94a3b8]">
            {loading
              ? isBg
                ? 'Сканиране на предстоящите пазарни линии (API-Football)...'
                : 'Scanning upcoming pre-match line movements (API-Football)...'
              : isBg
              ? 'Няма резки движения в тази посока в текущия прозорец'
              : 'No sharp line movements in this direction in the current window'}
          </span>

          {!loading && (
            <div className="flex items-center gap-2 shrink-0">
              {otherList.length > 0 ? (
                <button
                  type="button"
                  onClick={() => handleTabSwitch(otherTab)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                    otherTab === 'dropping'
                      ? 'bg-[#0F2A24] hover:bg-[#143830] border-[#2EE59D]/45 text-[#2EE59D]'
                      : 'bg-[#29200C] hover:bg-[#35290F] border-[#F5B942]/45 text-[#F5B942]'
                  }`}
                >
                  {otherTab === 'dropping'
                    ? `↓ ${isBg ? 'Виж Падащи' : 'View Dropping'} (${otherList.length})`
                    : `↑ ${isBg ? 'Виж Качващи се' : 'View Rising'} (${otherList.length})`}
                </button>
              ) : null}

              <button
                type="button"
                onClick={() => setActiveTab('dropping-odds')}
                className="px-2.5 py-1 rounded-lg bg-[#0E2130] hover:bg-[#153146] border border-[#1E3648] text-[11px] font-mono font-bold text-[#F8FAFC] hover:text-[#2EE59D] transition-colors cursor-pointer whitespace-nowrap"
              >
                Dropping Odds →
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
