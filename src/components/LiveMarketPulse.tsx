import { useEffect, useMemo, useState } from 'react';
import { ActiveTab, Language, Match } from '../types';
import { TeamBadge } from './TeamBadge';
import { useOddsFormat } from '../utils/oddsFormat';

interface DroppingOddApiRow {
  id: number;
  matchId: string;
  fixture: string;
  competition: string;
  market: string;
  selection: string;
  openingOdds: number;
  currentOdds: number;
  dropPercent: number;
  fairOdds: number;
  edgePercent: number;
}

interface PulseItem {
  key: string;
  kind: 'drop' | 'ev';
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  homeTeamId?: number;
  awayTeamId?: number;
  marketLabel: string;
  priceLabel: string;
  deltaLabel: string;
  matchObj?: Match;
}

interface LiveMarketPulseProps {
  language: Language;
  matches: Match[];
  setActiveTab: (tab: ActiveTab) => void;
  onOpenMatch?: (match: Match) => void;
}

const MARKET_LABEL_MAP: Record<string, { en: string; bg: string }> = {
  homewin: { en: 'Home (1)', bg: 'Домакин (1)' },
  'ft1x2.home': { en: 'Home (1)', bg: 'Домакин (1)' },
  draw: { en: 'Draw (X)', bg: 'Равен (X)' },
  'ft1x2.draw': { en: 'Draw (X)', bg: 'Равен (X)' },
  awaywin: { en: 'Away (2)', bg: 'Гост (2)' },
  'ft1x2.away': { en: 'Away (2)', bg: 'Гост (2)' },
  dc1x: { en: '1X Double Chance', bg: '1X Двоен шанс' },
  dc12: { en: '12 Double Chance', bg: '12 Двоен шанс' },
  dcx2: { en: 'X2 Double Chance', bg: 'X2 Двоен шанс' },
  o15: { en: 'Over 1.5', bg: 'Над 1.5' },
  over15: { en: 'Over 1.5', bg: 'Над 1.5' },
  'goalsou.over15': { en: 'Over 1.5', bg: 'Над 1.5' },
  u15: { en: 'Under 1.5', bg: 'Под 1.5' },
  under15: { en: 'Under 1.5', bg: 'Под 1.5' },
  'goalsou.under15': { en: 'Under 1.5', bg: 'Под 1.5' },
  o25: { en: 'Over 2.5', bg: 'Над 2.5' },
  over25: { en: 'Over 2.5', bg: 'Над 2.5' },
  'goalsou.over25': { en: 'Over 2.5', bg: 'Над 2.5' },
  u25: { en: 'Under 2.5', bg: 'Под 2.5' },
  under25: { en: 'Under 2.5', bg: 'Под 2.5' },
  'goalsou.under25': { en: 'Under 2.5', bg: 'Под 2.5' },
  o35: { en: 'Over 3.5', bg: 'Над 3.5' },
  over35: { en: 'Over 3.5', bg: 'Над 3.5' },
  'goalsou.over35': { en: 'Over 3.5', bg: 'Над 3.5' },
  u35: { en: 'Under 3.5', bg: 'Под 3.5' },
  under35: { en: 'Under 3.5', bg: 'Под 3.5' },
  'goalsou.under35': { en: 'Under 3.5', bg: 'Под 3.5' },
  btts: { en: 'BTTS Yes', bg: 'Гол/Гол Да' },
  bttsyes: { en: 'BTTS Yes', bg: 'Гол/Гол Да' },
  'btts.yes': { en: 'BTTS Yes', bg: 'Гол/Гол Да' },
  bttsno: { en: 'BTTS No', bg: 'Гол/Гол Не' },
  'btts.no': { en: 'BTTS No', bg: 'Гол/Гол Не' },
  fhhome: { en: '1H Home', bg: '1-во Пол. 1' },
  fhdraw: { en: '1H Draw', bg: '1-во Пол. X' },
  fhaway: { en: '1H Away', bg: '1-во Пол. 2' },
  fhover05: { en: '1H Over 0.5', bg: '1-во Пол. Над 0.5' },
  fhunder05: { en: '1H Under 0.5', bg: '1-во Пол. Под 0.5' },
  fhover15: { en: '1H Over 1.5', bg: '1-во Пол. Над 1.5' },
  fhunder15: { en: '1H Under 1.5', bg: '1-во Пол. Под 1.5' },
  cornersover85: { en: 'Over 8.5 Corners', bg: 'Над 8.5 Корнера' },
  cornersunder85: { en: 'Under 8.5 Corners', bg: 'Под 8.5 Корнера' },
  cornersover95: { en: 'Over 9.5 Corners', bg: 'Над 9.5 Корнера' },
  cornersunder95: { en: 'Under 9.5 Corners', bg: 'Под 9.5 Корнера' },
  cornersover105: { en: 'Over 10.5 Corners', bg: 'Над 10.5 Корнера' },
  cornersunder105: { en: 'Under 10.5 Corners', bg: 'Под 10.5 Корнера' },
  cardsover35: { en: 'Over 3.5 Cards', bg: 'Над 3.5 Картона' },
  cardsunder35: { en: 'Under 3.5 Cards', bg: 'Под 3.5 Картона' },
  cardsover45: { en: 'Over 4.5 Cards', bg: 'Над 4.5 Картона' },
  cardsunder45: { en: 'Under 4.5 Cards', bg: 'Под 4.5 Картона' },
};

export function formatPulseMarketLabel(raw: string | undefined, isBg: boolean): string {
  const clean = String(raw || '').trim();
  if (!clean) return '1X2';
  const normalized = clean.toLowerCase().replace(/[\s_-]+/g, '');
  const exact = MARKET_LABEL_MAP[normalized] || MARKET_LABEL_MAP[clean.toLowerCase()];
  if (exact) return isBg ? exact.bg : exact.en;

  // Smart fallback for any other dot-path or camelCase market key
  const camelMatch = clean.match(/^(cards|corners|goals|fh|firstHalf)(Over|Under)(\d{2,3})$/i);
  if (camelMatch) {
    const [, rawCat, dir, rawNum] = camelMatch;
    const line = `${rawNum.slice(0, -1)}.${rawNum.slice(-1)}`;
    const isOver = dir.toLowerCase() === 'over';
    const catLower = rawCat.toLowerCase();
    if (catLower === 'cards') {
      return isBg
        ? `${isOver ? 'Над' : 'Под'} ${line} Картона`
        : `${isOver ? 'Over' : 'Under'} ${line} Cards`;
    }
    if (catLower === 'corners') {
      return isBg
        ? `${isOver ? 'Над' : 'Под'} ${line} Корнера`
        : `${isOver ? 'Over' : 'Under'} ${line} Corners`;
    }
    if (catLower === 'fh' || catLower === 'firsthalf') {
      return isBg
        ? `1-во Пол. ${isOver ? 'Над' : 'Под'} ${line}`
        : `1H ${isOver ? 'Over' : 'Under'} ${line}`;
    }
    return isBg
      ? `${isOver ? 'Над' : 'Под'} ${line}`
      : `${isOver ? 'Over' : 'Under'} ${line}`;
  }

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

export function LiveMarketPulse({
  language,
  matches,
  setActiveTab,
  onOpenMatch,
}: LiveMarketPulseProps) {
  const { formatOdds } = useOddsFormat();
  const [drops, setDrops] = useState<DroppingOddApiRow[]>([]);
  const isBg = language === 'bg';

  useEffect(() => {
    let active = true;
    fetch('/api/quant/dropping-odds')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data?.drops) && data.drops.length > 0) {
          setDrops(data.drops.slice(0, 4));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const pulseItems = useMemo<PulseItem[]>(() => {
    const items: PulseItem[] = [];
    const seenFixtures = new Set<string>();

    // 1. Real pre-match dropping odds directly from live matches feed
    const liveDrops = matches
      .filter((m) => m.droppingOdds && m.droppingOdds.dropPercent >= 3.5)
      .sort((a, b) => (b.droppingOdds?.dropPercent || 0) - (a.droppingOdds?.dropPercent || 0))
      .slice(0, 2);

    for (const m of liveDrops) {
      const d = m.droppingOdds!;
      const fixKey = `${m.homeTeam}-${m.awayTeam}`.toLowerCase();
      seenFixtures.add(fixKey);
      items.push({
        key: `mdrop-${m.id}`,
        kind: 'drop',
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        homeLogo: m.homeLogo,
        awayLogo: m.awayLogo,
        homeTeamId: m.homeTeamId,
        awayTeamId: m.awayTeamId,
        marketLabel: formatPulseMarketLabel(d.labelKey || d.marketKey || '1X2', isBg),
        priceLabel: formatOdds(d.currentOdds),
        deltaLabel: `↘ -${Math.abs(d.dropPercent).toFixed(1)}%`,
        matchObj: m,
      });
    }

    // 2. Real dropping odds rows from /api/quant/dropping-odds
    for (const d of drops) {
      if (items.length >= 2) break;
      const [rawHome, rawAway] = String(d.fixture || '').split(/\s+vs\s+/i);
      const home = (rawHome || d.fixture || 'Home').trim();
      const away = (rawAway || '').trim();
      const fixKey = `${home}-${away}`.toLowerCase();
      if (seenFixtures.has(fixKey)) continue;
      seenFixtures.add(fixKey);

      const matched = matches.find(
        (m) =>
          m.id === d.matchId ||
          `${m.homeTeam} vs ${m.awayTeam}`.toLowerCase() === String(d.fixture || '').toLowerCase()
      );
      items.push({
        key: `adrop-${d.id}`,
        kind: 'drop',
        homeTeam: matched?.homeTeam || home,
        awayTeam: matched?.awayTeam || away || d.competition,
        homeLogo: matched?.homeLogo,
        awayLogo: matched?.awayLogo,
        homeTeamId: matched?.homeTeamId,
        awayTeamId: matched?.awayTeamId,
        marketLabel: formatPulseMarketLabel(d.market || '1X2', isBg),
        priceLabel: formatOdds(d.currentOdds),
        deltaLabel: `↘ -${Math.abs(d.dropPercent).toFixed(1)}%`,
        matchObj: matched,
      });
    }

    // 3. Top real sane +EV matches from live/upcoming matches (strictly 0.5% < EV <= 25%)
    const evCandidates = matches
      .filter((m) => {
        if (m.status === 'FINISHED') return false;
        const ev = m.valueBetDetected?.evPercent;
        return typeof ev === 'number' && ev > 0.5 && ev <= 25;
      })
      .sort((a, b) => (b.valueBetDetected?.evPercent || 0) - (a.valueBetDetected?.evPercent || 0));

    for (const m of evCandidates) {
      if (items.length >= 4) break;
      const fixKey = `${m.homeTeam}-${m.awayTeam}`.toLowerCase();
      if (seenFixtures.has(fixKey)) continue;
      seenFixtures.add(fixKey);

      const sel = m.valueBetDetected?.selection;
      const ev = m.valueBetDetected?.evPercent || 0;
      const rawKey =
        sel === 'over25' ? 'over25' : sel === 'home' ? 'homeWin' : sel === 'away' ? 'awayWin' : sel === 'draw' ? 'draw' : '1X2';
      const price =
        sel === 'over25'
          ? m.bookmakerOdds.over25 || 1.85
          : sel === 'home'
          ? m.bookmakerOdds.home
          : sel === 'away'
          ? m.bookmakerOdds.away
          : m.bookmakerOdds.draw;

      items.push({
        key: `ev-${m.id}`,
        kind: 'ev',
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        homeLogo: m.homeLogo,
        awayLogo: m.awayLogo,
        homeTeamId: m.homeTeamId,
        awayTeamId: m.awayTeamId,
        marketLabel: formatPulseMarketLabel(rawKey, isBg),
        priceLabel: formatOdds(price),
        deltaLabel: `+${ev.toFixed(1)}% EV`,
        matchObj: m,
      });
    }

    return items.slice(0, 4);
  }, [matches, drops, formatOdds, isBg]);

  if (pulseItems.length === 0) return null;

  return (
    <div
      role="region"
      aria-label={isBg ? 'Пазарен пулс на живо' : 'Live Market Pulse'}
      className="h-10 rounded-xl border border-[#1A2E3E] bg-[#0B1923]/95 px-2.5 sm:px-3.5 flex items-center gap-2.5 overflow-hidden"
    >
      {/* Left Anchor Label */}
      <button
        type="button"
        onClick={() => setActiveTab('dropping-odds')}
        className="shrink-0 inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#2EE59D] hover:text-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap pr-2.5 border-r border-[#1A2E3E]"
        title={isBg ? 'Отвори Dropping Odds радар' : 'Open Dropping Odds radar'}
      >
        <span>MARKET PULSE</span>
      </button>

      {/* Scrollable Horizontal Ticker Row (zero vertical bloat on mobile) */}
      <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {pulseItems.map((item, idx) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              if (item.matchObj && onOpenMatch) {
                onOpenMatch(item.matchObj);
              } else {
                setActiveTab(item.kind === 'drop' ? 'dropping-odds' : 'radar-48h');
              }
            }}
            className={`shrink-0 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-[#112433] transition-colors cursor-pointer whitespace-nowrap text-[11px] font-mono ${
              idx > 0 ? 'border-l border-[#162837] pl-2.5 rounded-l-none' : ''
            }`}
          >
            <span className="inline-flex items-center -space-x-1 shrink-0">
              <TeamBadge
                name={item.homeTeam}
                logoUrl={item.homeLogo}
                teamId={item.homeTeamId}
                size="sm"
                className="w-4 h-4"
              />
              {item.awayTeam && (
                <TeamBadge
                  name={item.awayTeam}
                  logoUrl={item.awayLogo}
                  teamId={item.awayTeamId}
                  size="sm"
                  className="w-4 h-4"
                />
              )}
            </span>

            <span className="font-sans font-semibold text-[#F8FAFC] text-[11px]">
              {shortTeamName(item.homeTeam)}
              {item.awayTeam ? ` – ${shortTeamName(item.awayTeam)}` : ''}
            </span>

            <span className="text-[10px] text-[#8FA3B8]">{item.marketLabel}</span>

            <span className="text-[11px] font-bold text-[#cbd5e1] tabular-nums">
              {item.priceLabel}
            </span>

            <span
              className={`text-[10px] font-bold tabular-nums ${
                item.kind === 'drop' ? 'text-[#F5B942]' : 'text-[#2EE59D]'
              }`}
            >
              {item.deltaLabel}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
