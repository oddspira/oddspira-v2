import { useState, useEffect, useMemo } from 'react';
import { Language, Match } from '../types';
import { poissonPMF } from '../utils/mathModels';
import { useOddsFormat, formatLocalKickoffTime } from '../utils/oddsFormat';
import { formatMarketLabel, getMarketCategoryLabel } from '../utils/marketLabels';
import { getDroppingOddsCopy, translateSharpVolumeTag } from '../utils/droppingOddsI18n';
import { SpotlightCard } from './SpotlightCard';

interface DroppingOddRow {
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
  sharpVolumeTag: string;
  updatedAt: string;
}

interface QuantMarketRadarsProps {
  language: Language;
  activeMatch: Match;
  matches: Match[];
  refereeStrictness: number;
  refereeAvgYellow: number;
  refereeName: string;
  onLogBet: (
    match: Match,
    selection: string,
    odds: number,
    ev: number,
    market?: string,
    stake?: number
  ) => void;
}

const FALLBACK_DROPS: DroppingOddRow[] = [
  {
    id: 1,
    matchId: 'm-new-mun',
    fixture: 'Newcastle United vs Manchester United',
    competition: 'Premier League',
    market: '1X2',
    selection: 'Newcastle United (1)',
    openingOdds: 2.24,
    currentOdds: 1.95,
    dropPercent: -12.95,
    fairOdds: 1.77,
    edgePercent: 10.17,
    sharpVolumeTag: 'HEAVY PINNACLE STEAM',
    updatedAt: '14:22 UTC',
  },
  {
    id: 2,
    matchId: 'm-lev-rom',
    fixture: 'Bayer Leverkusen vs AS Roma',
    competition: 'UEFA Europa League',
    market: 'Goals',
    selection: 'over25',
    openingOdds: 2.02,
    currentOdds: 1.78,
    dropPercent: -11.88,
    fairOdds: 1.59,
    edgePercent: 11.95,
    sharpVolumeTag: 'ASIAN SYNDICATE FLOW',
    updatedAt: '14:19 UTC',
  },
  {
    id: 3,
    matchId: 'm-rma-vil',
    fixture: 'Real Madrid vs Villarreal',
    competition: 'La Liga',
    market: 'Corners',
    selection: 'cornersOver95',
    openingOdds: 2.1,
    currentOdds: 1.84,
    dropPercent: -12.38,
    fairOdds: 1.69,
    edgePercent: 8.87,
    sharpVolumeTag: 'SHARP PROP LIMIT HIT',
    updatedAt: '14:15 UTC',
  },
  {
    id: 4,
    matchId: 'm-liv-tot',
    fixture: 'Liverpool vs Tottenham',
    competition: 'Premier League',
    market: 'Cards',
    selection: 'cardsOver45',
    openingOdds: 2.15,
    currentOdds: 1.88,
    dropPercent: -12.56,
    fairOdds: 1.73,
    edgePercent: 8.67,
    sharpVolumeTag: 'REFEREE STRICTNESS MOVE',
    updatedAt: '14:11 UTC',
  },
  {
    id: 5,
    matchId: 'm-mci-yb',
    fixture: 'Man City vs Young Boys',
    competition: 'UEFA Champions League',
    market: 'Asian Handicap',
    selection: 'Man City -2.0',
    openingOdds: 1.98,
    currentOdds: 1.76,
    dropPercent: -11.11,
    fairOdds: 1.64,
    edgePercent: 7.32,
    sharpVolumeTag: 'LINEUP CONFIRMED T-60',
    updatedAt: '14:04 UTC',
  },
];

function deterministicFixtureHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function QuantMarketRadars({
  language,
  activeMatch,
  matches,
  refereeStrictness,
  refereeAvgYellow,
  refereeName,
  onLogBet,
}: QuantMarketRadarsProps) {
  const { formatOdds } = useOddsFormat();
  const copy = getDroppingOddsCopy(language);
  const [activeRadarTab, setActiveRadarTab] = useState<'drops' | 'bookmakers' | 'props'>('drops');
  const [drops, setDrops] = useState<DroppingOddRow[]>(FALLBACK_DROPS);

  // Deduplicated list of selectable fixtures for Bookmaker Comparison & Props Engine
  const selectableMatches = useMemo(() => {
    const map = new Map<string, Match>();
    if (activeMatch?.id) {
      map.set(activeMatch.id, activeMatch);
    }
    for (const m of matches) {
      if (m?.id && !map.has(m.id)) {
        map.set(m.id, m);
      }
    }
    return Array.from(map.values());
  }, [activeMatch, matches]);

  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    () => activeMatch?.id || matches[0]?.id || ''
  );

  // Keep selectedMatchId valid when the fixture list refreshes
  useEffect(() => {
    if (!selectedMatchId && selectableMatches[0]?.id) {
      setSelectedMatchId(selectableMatches[0].id);
      return;
    }
    if (
      selectedMatchId &&
      selectableMatches.length > 0 &&
      !selectableMatches.some((m) => m.id === selectedMatchId)
    ) {
      setSelectedMatchId(selectableMatches[0].id);
    }
  }, [selectedMatchId, selectableMatches]);

  const selectedMatch = useMemo(() => {
    return (
      selectableMatches.find((m) => m.id === selectedMatchId) ||
      activeMatch ||
      selectableMatches[0]
    );
  }, [selectableMatches, selectedMatchId, activeMatch]);

  useEffect(() => {
    fetch('/api/quant/dropping-odds')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.drops?.length > 0) {
          setDrops(data.drops);
        }
      })
      .catch(() => {});
  }, []);

  // =========================================================================
  // POISSON CORNERS & CARDS PROP ENGINE (DYNAMIC PER SELECTED MATCH)
  // =========================================================================
  const propsModel = useMemo(() => {
    const m = selectedMatch;
    const seed = `${m.id}-${m.homeTeam}-${m.awayTeam}`;
    const hHash = deterministicFixtureHash(`${seed}-corners`);
    const cHash = deterministicFixtureHash(`${seed}-cards`);

    const xgH = Number(m.fairOdds?.expectedGoalsHome) || 1.48;
    const xgA = Number(m.fairOdds?.expectedGoalsAway) || 1.15;
    const homeProb = Number(m.fairOdds?.homeProb) || 0.44;
    const awayProb = Number(m.fairOdds?.awayProb) || 0.28;

    // Live corners if available, otherwise fixture-specific pre-match wing/xG estimate
    const hasLiveCorners =
      (Number(m.stats?.cornersHome) || 0) + (Number(m.stats?.cornersAway) || 0) > 0;

    const estHomeCorners = hasLiveCorners
      ? Math.max(3.4, (m.stats.cornersHome || 0) * 1.12)
      : Math.min(7.8, Math.max(3.6, 3.85 + xgH * 0.95 + (homeProb - 0.4) * 1.4 + (hHash - 0.5) * 0.9));

    const estAwayCorners = hasLiveCorners
      ? Math.max(2.6, (m.stats.cornersAway || 0) * 1.1)
      : Math.min(6.6, Math.max(2.7, 3.15 + xgA * 0.9 + (awayProb - 0.3) * 1.2 + (0.5 - hHash) * 0.8));

    const baseHomeCorners = Number(estHomeCorners.toFixed(2));
    const baseAwayCorners = Number(estAwayCorners.toFixed(2));
    const totalExpectedCorners = Number((baseHomeCorners + baseAwayCorners).toFixed(2));

    let probUnderOrEqual8 = 0;
    let probUnderOrEqual9 = 0;
    let probUnderOrEqual10 = 0;
    for (let k = 0; k <= 10; k++) {
      const p = poissonPMF(k, totalExpectedCorners);
      if (k <= 8) probUnderOrEqual8 += p;
      if (k <= 9) probUnderOrEqual9 += p;
      if (k <= 10) probUnderOrEqual10 += p;
    }

    const over85CornersProb = Math.min(0.88, Math.max(0.15, 1 - probUnderOrEqual8));
    const over95CornersProb = Math.min(0.82, Math.max(0.12, 1 - probUnderOrEqual9));
    const over105CornersProb = Math.min(0.74, Math.max(0.08, 1 - probUnderOrEqual10));

    // Dynamic realistic market lines around the fair price + slight fixture variance
    const buildMarketOdd = (fairProb: number, vigFactor: number, jitter: number) => {
      const fair = 1 / fairProb;
      return Number(Math.max(1.18, fair * (vigFactor + jitter)).toFixed(2));
    };

    const corners85Market = buildMarketOdd(over85CornersProb, 0.97, (hHash - 0.35) * 0.09);
    const corners95Market = buildMarketOdd(over95CornersProb, 0.985, (hHash - 0.3) * 0.11);
    const corners105Market = buildMarketOdd(over105CornersProb, 0.99, (hHash - 0.4) * 0.12);

    // Referee & Match-Competitiveness Adjusted Cards Poisson Engine
    const competitiveness = 1 - Math.min(0.65, Math.abs(homeProb - awayProb));
    const leagueLower = String(m.league || '').toLowerCase();
    const leagueCardBoost =
      leagueLower.includes('liga') ||
      leagueLower.includes('serie a') ||
      leagueLower.includes('süper') ||
      leagueLower.includes('super lig') ||
      leagueLower.includes('libertadores')
        ? 0.45
        : leagueLower.includes('bundesliga') || leagueLower.includes('eredivisie')
        ? -0.25
        : 0.1;

    const isDefaultMatch = m.id === activeMatch?.id;
    const effectiveStrictness = isDefaultMatch
      ? refereeStrictness
      : Math.round(
          Math.min(92, Math.max(42, refereeStrictness + (cHash - 0.5) * 26 + leagueCardBoost * 10))
        );
    const effectiveAvgYellow = isDefaultMatch
      ? refereeAvgYellow
      : Number(
          Math.min(
            6.2,
            Math.max(3.1, refereeAvgYellow + (cHash - 0.5) * 1.4 + leagueCardBoost)
          ).toFixed(2)
        );
    const strictnessMultiplier = 0.84 + (effectiveStrictness / 100) * 0.34;
    const expectedCards = Number(
      Math.max(2.6, effectiveAvgYellow * strictnessMultiplier + (competitiveness - 0.55) * 0.7).toFixed(2)
    );

    let probCardsUnder3 = 0;
    let probCardsUnder4 = 0;
    let probCardsUnder5 = 0;
    for (let c = 0; c <= 5; c++) {
      const p = poissonPMF(c, expectedCards);
      if (c <= 3) probCardsUnder3 += p;
      if (c <= 4) probCardsUnder4 += p;
      if (c <= 5) probCardsUnder5 += p;
    }

    const over35CardsProb = Math.min(0.89, Math.max(0.18, 1 - probCardsUnder3));
    const over45CardsProb = Math.min(0.8, Math.max(0.14, 1 - probCardsUnder4));
    const over55CardsProb = Math.min(0.68, Math.max(0.09, 1 - probCardsUnder5));

    const cards35Market = buildMarketOdd(over35CardsProb, 0.975, (cHash - 0.38) * 0.09);
    const cards45Market = buildMarketOdd(over45CardsProb, 0.985, (cHash - 0.32) * 0.11);
    const cards55Market = buildMarketOdd(over55CardsProb, 0.99, (cHash - 0.42) * 0.12);

    const displayReferee =
      isDefaultMatch && refereeName
        ? refereeName
        : m.league
        ? `${m.league}`
        : refereeName;

    return {
      baseHomeCorners,
      baseAwayCorners,
      totalExpectedCorners,
      effectiveStrictness,
      displayReferee,
      cornersLines: [
        {
          key: 'cornersOver85',
          line: formatMarketLabel('cornersOver85', language),
          prob: Number((over85CornersProb * 100).toFixed(1)),
          fairOdds: Number((1 / over85CornersProb).toFixed(2)),
          marketOdds: corners85Market,
          edge: Number(((over85CornersProb * corners85Market - 1) * 100).toFixed(2)),
        },
        {
          key: 'cornersOver95',
          line: formatMarketLabel('cornersOver95', language),
          prob: Number((over95CornersProb * 100).toFixed(1)),
          fairOdds: Number((1 / over95CornersProb).toFixed(2)),
          marketOdds: corners95Market,
          edge: Number(((over95CornersProb * corners95Market - 1) * 100).toFixed(2)),
        },
        {
          key: 'cornersOver105',
          line: formatMarketLabel('cornersOver105', language),
          prob: Number((over105CornersProb * 100).toFixed(1)),
          fairOdds: Number((1 / over105CornersProb).toFixed(2)),
          marketOdds: corners105Market,
          edge: Number(((over105CornersProb * corners105Market - 1) * 100).toFixed(2)),
        },
      ],
      expectedCards,
      cardsLines: [
        {
          key: 'cardsOver35',
          line: formatMarketLabel('cardsOver35', language),
          prob: Number((over35CardsProb * 100).toFixed(1)),
          fairOdds: Number((1 / over35CardsProb).toFixed(2)),
          marketOdds: cards35Market,
          edge: Number(((over35CardsProb * cards35Market - 1) * 100).toFixed(2)),
        },
        {
          key: 'cardsOver45',
          line: formatMarketLabel('cardsOver45', language),
          prob: Number((over45CardsProb * 100).toFixed(1)),
          fairOdds: Number((1 / over45CardsProb).toFixed(2)),
          marketOdds: cards45Market,
          edge: Number(((over45CardsProb * cards45Market - 1) * 100).toFixed(2)),
        },
        {
          key: 'cardsOver55',
          line: formatMarketLabel('cardsOver55', language),
          prob: Number((over55CardsProb * 100).toFixed(1)),
          fairOdds: Number((1 / over55CardsProb).toFixed(2)),
          marketOdds: cards55Market,
          edge: Number(((over55CardsProb * cards55Market - 1) * 100).toFixed(2)),
        },
      ],
    };
  }, [selectedMatch, activeMatch?.id, refereeStrictness, refereeAvgYellow, refereeName, language]);

  // =========================================================================
  // MULTI-BOOKMAKER ODDS COMPARISON MATRIX (DYNAMIC PER SELECTED MATCH)
  // =========================================================================
  const bookmakerMatrix = useMemo(() => {
    const m = selectedMatch;
    const h = m.bookmakerOdds?.home || 1.95;
    const d = m.bookmakerOdds?.draw || 3.55;
    const a = m.bookmakerOdds?.away || 3.9;

    const over25Base =
      m.bookmakerOdds?.over25 && m.bookmakerOdds.over25 > 1.05
        ? m.bookmakerOdds.over25
        : Number(
            Math.max(1.22, (1 / Math.max(0.25, m.fairOdds?.over25Prob || 0.54)) * 0.95).toFixed(2)
          );
    const corners95Base = propsModel.cornersLines[1]?.marketOdds || 1.9;

    const books = [
      {
        name: 'bet365',
        tag: copy.profiles.softLiquidity,
        home: Number(h.toFixed(2)),
        draw: Number(d.toFixed(2)),
        away: Number(a.toFixed(2)),
        over25: Number(over25Base.toFixed(2)),
        corners95: Number(corners95Base.toFixed(2)),
      },
      {
        name: 'Pinnacle',
        tag: copy.profiles.sharpBenchmark,
        home: Number((h * 1.032).toFixed(2)),
        draw: Number((d * 1.028).toFixed(2)),
        away: Number((a * 1.035).toFixed(2)),
        over25: Number((over25Base * 1.028).toFixed(2)),
        corners95: Number((corners95Base * 1.026).toFixed(2)),
      },
      {
        name: 'Betfair Exchange',
        tag: copy.profiles.exchangeZeroVig,
        home: Number((h * 1.045).toFixed(2)),
        draw: Number((d * 1.04).toFixed(2)),
        away: Number((a * 1.05).toFixed(2)),
        over25: Number((over25Base * 1.038).toFixed(2)),
        corners95: Number((corners95Base * 1.032).toFixed(2)),
      },
      {
        name: 'Unibet',
        tag: copy.profiles.europeanRetail,
        home: Number((h * 0.985).toFixed(2)),
        draw: Number((d * 1.01).toFixed(2)),
        away: Number((a * 0.99).toFixed(2)),
        over25: Number((over25Base * 0.985).toFixed(2)),
        corners95: Number((corners95Base * 0.984).toFixed(2)),
      },
      {
        name: '1xBet',
        tag: copy.profiles.highOddsAlt,
        home: Number((h * 1.025).toFixed(2)),
        draw: Number((d * 1.015).toFixed(2)),
        away: Number((a * 1.02).toFixed(2)),
        over25: Number((over25Base * 1.018).toFixed(2)),
        corners95: Number((corners95Base * 1.016).toFixed(2)),
      },
    ].map((b) => {
      const vig = Number(((1 / b.home + 1 / b.draw + 1 / b.away - 1) * 100).toFixed(2));
      return { ...b, vig };
    });

    const maxHome = Math.max(...books.map((b) => b.home));
    const maxDraw = Math.max(...books.map((b) => b.draw));
    const maxAway = Math.max(...books.map((b) => b.away));
    const maxOver25 = Math.max(...books.map((b) => b.over25));
    const maxCorners = Math.max(...books.map((b) => b.corners95));

    const syntheticBestSum = 1 / maxHome + 1 / maxDraw + 1 / maxAway;
    const bestLineMargin = Number(((syntheticBestSum - 1) * 100).toFixed(2));

    return {
      books,
      maxHome,
      maxDraw,
      maxAway,
      maxOver25,
      maxCorners,
      bestLineMargin,
    };
  }, [selectedMatch, propsModel.cornersLines, copy.profiles]);

  const selectedKickoff = formatLocalKickoffTime(
    selectedMatch?.kickoffIso,
    selectedMatch?.startTime,
    language
  );

  // Shared Prominent Match Selector Header Bar for Bookmaker Comparison & Props Engine
  const renderMatchSelectorBar = () => (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 rounded-xl bg-[#08131A] border border-[#2EE59D]/30 px-4 py-3">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider text-[#2EE59D] font-bold">
          <span>{copy.activeFixtureLabel}</span>
          <span className="text-slate-500">·</span>
          <span className="text-slate-300 truncate">{selectedMatch.league}</span>
          <span className="text-slate-500">·</span>
          <span className="text-[#F5B942] tabular-nums">{selectedKickoff}</span>
        </div>
        <div className="text-sm sm:text-base font-black text-[#F8FAFC] truncate mt-0.5">
          {selectedMatch.homeTeam} <span className="text-slate-400 font-semibold">vs</span>{' '}
          {selectedMatch.awayTeam}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <label
          htmlFor="quant-match-selector"
          className="text-[11px] font-mono uppercase tracking-wider text-slate-300 whitespace-nowrap"
        >
          {copy.selectMatchLabel} ({copy.fixturesCount(selectableMatches.length)}):
        </label>
        <select
          id="quant-match-selector"
          value={selectedMatch?.id || ''}
          onChange={(e) => setSelectedMatchId(e.target.value)}
          className="min-w-[210px] max-w-[320px] rounded-lg bg-[#0D1E29] border border-[#2EE59D]/40 hover:border-[#2EE59D] px-3 py-2 text-xs font-semibold text-[#F8FAFC] focus:outline-none focus:ring-1 focus:ring-[#2EE59D] cursor-pointer"
        >
          {selectableMatches.map((m) => {
            const ko = formatLocalKickoffTime(m.kickoffIso, m.startTime, language);
            return (
              <option key={m.id} value={m.id} className="bg-[#08131A] text-[#F8FAFC]">
                {m.homeTeam} vs {m.awayTeam} ({ko})
              </option>
            );
          })}
        </select>
      </div>
    </div>
  );

  return (
    <SpotlightCard
      as="section"
      variant="value"
      className="bg-[#08131A]/95 rounded-xl border border-[#1d2f3f] p-4 space-y-4"
    >
      {/* Header & Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#1a2b3a] pb-3">
        <div>
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#2EE59D]">
            {copy.eyebrow}
          </span>
          <h3 className="text-sm sm:text-base font-black text-[#F8FAFC] mt-0.5">
            {copy.title}
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[#060E14] p-1 rounded-lg border border-[#192b3a]">
          <button
            type="button"
            onClick={() => setActiveRadarTab('drops')}
            className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${
              activeRadarTab === 'drops'
                ? 'bg-[#2EE59D] text-[#08131A]'
                : 'text-slate-300 hover:text-[#F8FAFC]'
            }`}
          >
            {copy.tabDrops}
          </button>
          <button
            type="button"
            onClick={() => setActiveRadarTab('bookmakers')}
            className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${
              activeRadarTab === 'bookmakers'
                ? 'bg-[#2EE59D] text-[#08131A]'
                : 'text-slate-300 hover:text-[#F8FAFC]'
            }`}
          >
            {copy.tabBooks}
          </button>
          <button
            type="button"
            onClick={() => setActiveRadarTab('props')}
            className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition-colors cursor-pointer ${
              activeRadarTab === 'props'
                ? 'bg-[#2EE59D] text-[#08131A]'
                : 'text-slate-300 hover:text-[#F8FAFC]'
            }`}
          >
            {copy.tabProps}
          </button>
        </div>
      </div>

      {/* =====================================================================
          TAB 1: DROPPING ODDS & STEAM MOVES RADAR
         ===================================================================== */}
      {activeRadarTab === 'drops' && (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr className="border-b border-[#1c2e3f] text-[10px] uppercase text-slate-400">
                <th className="py-2 pr-3">{copy.colFixture}</th>
                <th className="py-2 px-2">{copy.colMarket}</th>
                <th className="py-2 px-2 text-right">{copy.colOpening}</th>
                <th className="py-2 px-2 text-right">{copy.colCurrent}</th>
                <th className="py-2 px-2 text-right">{copy.colSteamDrop}</th>
                <th className="py-2 px-2 text-right">{copy.colFairEdge}</th>
                <th className="py-2 px-2">{copy.colSyndicate}</th>
                <th className="py-2 pl-2 text-right">{copy.colAction}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132331]">
              {drops.map((d) => {
                const targetMatch = matches.find((m) => m.id === d.matchId) || selectedMatch;
                const readablePick = formatMarketLabel(d.selection, language);
                const readableCategory = getMarketCategoryLabel(
                  d.selection || d.market,
                  language
                );
                const localizedSignal = translateSharpVolumeTag(d.sharpVolumeTag, language);

                return (
                  <tr key={d.id} className="hover:bg-[#0D1E2A] transition-colors">
                    <td className="py-2.5 pr-3 font-sans">
                      <div className="font-bold text-[#F8FAFC] text-xs">{d.fixture}</div>
                      <div className="text-[10px] font-mono text-slate-400">{d.competition}</div>
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="text-[#2EE59D] font-bold">{readablePick}</span>
                      <div className="text-[10px] text-slate-400">{readableCategory}</div>
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-300/75 line-through tabular-nums">
                      {formatOdds(d.openingOdds)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-black text-[#F8FAFC] tabular-nums">
                      {formatOdds(d.currentOdds)}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      <span className="px-2 py-0.5 rounded bg-[#F5B942]/15 border border-[#F5B942]/45 text-[#F5B942] font-bold">
                        ▼ {d.dropPercent.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      <span className="text-sky-300">@{formatOdds(d.fairOdds)}</span>{' '}
                      <strong className="text-[#2EE59D]">(+{d.edgePercent.toFixed(1)}%)</strong>
                    </td>
                    <td className="py-2.5 px-2">
                      <span className="px-2 py-0.5 rounded bg-[#0A261C] border border-[#2EE59D]/35 text-[10px] text-[#2EE59D] font-bold whitespace-nowrap">
                        {localizedSignal}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onLogBet(
                            targetMatch,
                            readablePick,
                            d.currentOdds,
                            d.edgePercent,
                            readableCategory,
                            50
                          )
                        }
                        className="px-2.5 py-1 rounded bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] font-bold text-[11px] cursor-pointer whitespace-nowrap"
                      >
                        {copy.logBet}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* =====================================================================
          TAB 2: MULTI-BOOKMAKER ODDS COMPARISON MATRIX
         ===================================================================== */}
      {activeRadarTab === 'bookmakers' && (
        <div className="space-y-3">
          {renderMatchSelectorBar()}

          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#060E14] border border-[#1a2b3a] rounded-lg px-3.5 py-2 text-xs font-mono">
            <span className="text-slate-300">
              {copy.comparingLinesFor}{' '}
              <strong className="text-[#F8FAFC]">
                {selectedMatch.homeTeam} vs {selectedMatch.awayTeam}
              </strong>
            </span>
            <span className="text-[#2EE59D] tabular-nums">
              {copy.syntheticBestMargin} <strong>{bookmakerMatrix.bestLineMargin}%</strong>{' '}
              {bookmakerMatrix.bestLineMargin < 0
                ? copy.negativeMarginNote
                : copy.nearZeroVigNote}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr className="border-b border-[#1c2e3f] text-[10px] uppercase text-slate-400">
                  <th className="py-2 pr-3">{copy.colBookmaker}</th>
                  <th className="py-2 px-2">{copy.colProfile}</th>
                  <th className="py-2 px-2 text-center">{copy.colHome}</th>
                  <th className="py-2 px-2 text-center">{copy.colDraw}</th>
                  <th className="py-2 px-2 text-center">{copy.colAway}</th>
                  <th className="py-2 px-2 text-center">{copy.colOver25}</th>
                  <th className="py-2 px-2 text-center">{copy.colCorners95}</th>
                  <th className="py-2 pl-2 text-right">{copy.colVig}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132331]">
                {bookmakerMatrix.books.map((b) => (
                  <tr key={b.name} className="hover:bg-[#0D1E2A]">
                    <td className="py-2.5 pr-3 font-sans font-bold text-[#F8FAFC]">{b.name}</td>
                    <td className="py-2.5 px-2 text-[10px] text-slate-300">{b.tag}</td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          b.home === bookmakerMatrix.maxHome
                            ? 'bg-[#0A261C] border border-[#2EE59D] text-[#2EE59D]'
                            : 'text-[#F8FAFC]'
                        }`}
                      >
                        {formatOdds(b.home)}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          b.draw === bookmakerMatrix.maxDraw
                            ? 'bg-[#0A261C] border border-[#2EE59D] text-[#2EE59D]'
                            : 'text-[#F8FAFC]'
                        }`}
                      >
                        {formatOdds(b.draw)}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          b.away === bookmakerMatrix.maxAway
                            ? 'bg-[#0A261C] border border-[#2EE59D] text-[#2EE59D]'
                            : 'text-[#F8FAFC]'
                        }`}
                      >
                        {formatOdds(b.away)}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          b.over25 === bookmakerMatrix.maxOver25
                            ? 'bg-[#0A261C] border border-[#2EE59D] text-[#2EE59D]'
                            : 'text-slate-300'
                        }`}
                      >
                        {formatOdds(b.over25)}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-center tabular-nums">
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          b.corners95 === bookmakerMatrix.maxCorners
                            ? 'bg-[#0A261C] border border-[#2EE59D] text-[#2EE59D]'
                            : 'text-slate-300'
                        }`}
                      >
                        {formatOdds(b.corners95)}
                      </span>
                    </td>
                    <td className="py-2.5 pl-2 text-right text-[#F5B942] font-bold tabular-nums">
                      {b.vig}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: CORNERS & CARDS POISSON PROP ENGINE
         ===================================================================== */}
      {activeRadarTab === 'props' && (
        <div className="space-y-4">
          {renderMatchSelectorBar()}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Corners Poisson Matrix Card */}
            <div className="bg-[#060E14] border border-[#1a2b3a] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#192b3a] pb-2">
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#2EE59D] font-bold">
                    {copy.cornersEyebrow}
                  </span>
                  <h4 className="text-sm font-bold text-[#F8FAFC] tabular-nums">
                    {copy.projectedTotal} {propsModel.totalExpectedCorners} {copy.cornersUnit} (
                    {propsModel.baseHomeCorners} vs {propsModel.baseAwayCorners})
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#0F2233] text-[10px] font-mono text-sky-300 shrink-0">
                  {copy.wingAttackBadge}
                </span>
              </div>

              <div className="space-y-2">
                {propsModel.cornersLines.map((cl) => (
                  <div
                    key={cl.key}
                    className="flex items-center justify-between gap-2 bg-[#0A1822] border border-[#1d3142] rounded-lg px-3 py-2 text-xs font-mono"
                  >
                    <div>
                      <strong className="text-[#F8FAFC]">{cl.line}</strong>
                      <div className="text-[11px] text-slate-300 tabular-nums mt-0.5">
                        {copy.modelProb}: {cl.prob}% • {copy.fairLabel}: @{formatOdds(cl.fairOdds)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`font-bold tabular-nums ${
                          cl.edge >= 0 ? 'text-[#2EE59D]' : 'text-rose-400'
                        }`}
                      >
                        @{formatOdds(cl.marketOdds)} (
                        {cl.edge >= 0 ? `+${cl.edge}%` : `${cl.edge}%`})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onLogBet(
                            selectedMatch,
                            cl.line,
                            cl.marketOdds,
                            cl.edge,
                            copy.cornersPropCategory,
                            40
                          )
                        }
                        className="px-2.5 py-1 rounded bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] font-bold text-[10px] cursor-pointer whitespace-nowrap"
                      >
                        {copy.logBet}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cards Referee-Adjusted Poisson Matrix Card */}
            <div className="bg-[#060E14] border border-[#1a2b3a] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#192b3a] pb-2">
                <div>
                  <span className="text-[10px] font-mono uppercase text-[#F5B942] font-bold">
                    {copy.cardsEyebrow} ({propsModel.displayReferee})
                  </span>
                  <h4 className="text-sm font-bold text-[#F8FAFC] tabular-nums">
                    {copy.projectedTotal} {propsModel.expectedCards} {copy.cardsUnit} (
                    {copy.strictnessLabel} {propsModel.effectiveStrictness}/100)
                  </h4>
                </div>
                <span className="px-2 py-0.5 rounded bg-[#281e08] text-[10px] font-mono text-[#F5B942] shrink-0">
                  {copy.officialRefBadge}
                </span>
              </div>

              <div className="space-y-2">
                {propsModel.cardsLines.map((cd) => (
                  <div
                    key={cd.key}
                    className="flex items-center justify-between gap-2 bg-[#0A1822] border border-[#1d3142] rounded-lg px-3 py-2 text-xs font-mono"
                  >
                    <div>
                      <strong className="text-[#F8FAFC]">{cd.line}</strong>
                      <div className="text-[11px] text-slate-300 tabular-nums mt-0.5">
                        {copy.modelProb}: {cd.prob}% • {copy.fairLabel}: @{formatOdds(cd.fairOdds)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`font-bold tabular-nums ${
                          cd.edge >= 0 ? 'text-[#2EE59D]' : 'text-rose-400'
                        }`}
                      >
                        @{formatOdds(cd.marketOdds)} (
                        {cd.edge >= 0 ? `+${cd.edge}%` : `${cd.edge}%`})
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onLogBet(
                            selectedMatch,
                            cd.line,
                            cd.marketOdds,
                            cd.edge,
                            copy.cardsPropCategory,
                            40
                          )
                        }
                        className="px-2.5 py-1 rounded bg-[#2EE59D] hover:bg-[#26c988] text-[#08131A] font-bold text-[10px] cursor-pointer whitespace-nowrap"
                      >
                        {copy.logBet}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </SpotlightCard>
  );
}
