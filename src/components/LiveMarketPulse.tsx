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
  marketShort: string;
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
        marketShort: d.labelKey || d.marketKey || '1X2',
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
        marketShort: d.market || '1X2',
        priceLabel: formatOdds(d.currentOdds),
        deltaLabel: `↘ -${Math.abs(d.dropPercent).toFixed(1)}%`,
        matchObj: matched,
      });
    }

    // 3. Top real +EV matches from live/upcoming matches (strictly positive EV)
    const evCandidates = matches
      .filter((m) => {
        if (m.status === 'FINISHED') return false;
        const ev = m.valueBetDetected?.evPercent;
        return typeof ev === 'number' && ev > 0.5;
      })
      .sort((a, b) => (b.valueBetDetected?.evPercent || 0) - (a.valueBetDetected?.evPercent || 0));

    for (const m of evCandidates) {
      if (items.length >= 4) break;
      const fixKey = `${m.homeTeam}-${m.awayTeam}`.toLowerCase();
      if (seenFixtures.has(fixKey)) continue;
      seenFixtures.add(fixKey);

      const sel = m.valueBetDetected?.selection;
      const ev = m.valueBetDetected?.evPercent || 0;
      const marketShort =
        sel === 'over25' ? 'O2.5' : sel === 'home' ? '1' : sel === 'away' ? '2' : sel === 'draw' ? 'X' : 'EV';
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
        marketShort,
        priceLabel: formatOdds(price),
        deltaLabel: `+${ev.toFixed(1)}% EV`,
        matchObj: m,
      });
    }

    return items.slice(0, 4);
  }, [matches, drops, formatOdds]);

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
        className="shrink-0 inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#2EE59D] hover:text-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap pr-2 border-r border-[#1A2E3E]"
        title={isBg ? 'Отвори Dropping Odds радар' : 'Open Dropping Odds radar'}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#2EE59D]" aria-hidden="true" />
        <span>{isBg ? 'MARKET PULSE' : 'MARKET PULSE'}</span>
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

            <span className="text-[10px] text-[#8FA3B8]">{item.marketShort}</span>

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
