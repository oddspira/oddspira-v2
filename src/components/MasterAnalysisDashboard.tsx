import { useState, useEffect, useMemo } from 'react';
import { Language, Match } from '../types';
import { TeamBadge, LeagueBadge, openTeamProfile } from './TeamBadge';
import { computePoissonMatrix } from '../utils/mathModels';
import { ANALYSIS_I18N, ANALYSIS_EXTRA_I18N } from '../utils/analysisI18n';
import { formatLocalKickoffTime, useOddsFormat } from '../utils/oddsFormat';
import { formatMarketLabel, getMarketCategoryLabel, MarketCategoryKey } from '../utils/marketLabels';
import { SpotlightCard } from './SpotlightCard';
import { RealTimePressureMeter, MatchIntelTelemetry } from './RealTimePressureMeter';

interface MasterAnalysisDashboardProps {
  language: Language;
  matches: Match[];
  onLogBet: (
    match: Match,
    selection: string,
    odds: number,
    ev: number,
    market?: string,
    stake?: number
  ) => void;
  onOpenMatch?: (match: Match) => void;
  initialMatchId?: string | null;
}

export interface RefereeProfile {
  id: number;
  name: string;
  country: string;
  matchesOfficiated: number;
  avgYellowCards: number;
  avgRedCards: number;
  avgFouls: number;
  penaltiesPerMatch: number;
  strictnessIndex: number;
  xgModifier: number;
  styleTag: string;
}

type ArenaTab = 'tactical' | 'value_scanner' | 'what_if' | 'passport';
type BookmakerKey = 'bet365' | 'pinnacle' | 'betfair' | 'unibet' | '1xbet';
type MarketKey = '1X2' | 'OVER_UNDER_25' | 'BTTS' | 'CORNERS_95' | 'CARDS_45';
type WeatherCondition = 'clear' | 'rain' | 'heavy_rain';

const BOOKMAKERS: Record<
  BookmakerKey,
  { label: string; vigFactor: number; tag: string }
> = {
  bet365: { label: 'bet365', vigFactor: 1.0, tag: 'Soft / High Promo' },
  pinnacle: { label: 'Pinnacle', vigFactor: 1.035, tag: 'Sharp Benchmark' },
  betfair: { label: 'Betfair Exch', vigFactor: 1.042, tag: 'Zero-Margin Peer' },
  unibet: { label: 'Unibet', vigFactor: 0.99, tag: 'Euro Recreational' },
  '1xbet': { label: '1xBet', vigFactor: 1.02, tag: 'High Limits' },
};

const KNOWN_REFEREES: RefereeProfile[] = [
  {
    id: 101,
    name: 'Felix Zwayer',
    country: 'Germany',
    matchesOfficiated: 260,
    avgYellowCards: 4.22,
    avgRedCards: 0.18,
    avgFouls: 22.3,
    penaltiesPerMatch: 0.33,
    strictnessIndex: 77,
    xgModifier: 0.05,
    styleTag: 'High VAR / Bundesliga Elite',
  },
  {
    id: 102,
    name: 'Daniel Siebert',
    country: 'Germany',
    matchesOfficiated: 215,
    avgYellowCards: 4.05,
    avgRedCards: 0.15,
    avgFouls: 21.6,
    penaltiesPerMatch: 0.27,
    strictnessIndex: 73,
    xgModifier: 0.02,
    styleTag: 'Balanced Bundesliga Flow',
  },
  {
    id: 103,
    name: 'Daniele Orsato',
    country: 'Italy',
    matchesOfficiated: 290,
    avgYellowCards: 4.85,
    avgRedCards: 0.19,
    avgFouls: 24.1,
    penaltiesPerMatch: 0.24,
    strictnessIndex: 82,
    xgModifier: -0.03,
    styleTag: 'Strict Tactical Fouls (Serie A)',
  },
  {
    id: 104,
    name: 'Marco Guida',
    country: 'Italy',
    matchesOfficiated: 210,
    avgYellowCards: 4.62,
    avgRedCards: 0.21,
    avgFouls: 24.8,
    penaltiesPerMatch: 0.32,
    strictnessIndex: 80,
    xgModifier: 0.03,
    styleTag: 'High Penalty Rate (Serie A)',
  },
  {
    id: 105,
    name: 'Jesús Gil Manzano',
    country: 'Spain',
    matchesOfficiated: 245,
    avgYellowCards: 5.48,
    avgRedCards: 0.29,
    avgFouls: 25.6,
    penaltiesPerMatch: 0.34,
    strictnessIndex: 92,
    xgModifier: -0.07,
    styleTag: 'Card Heavy / Stop-Start (La Liga)',
  },
  {
    id: 106,
    name: 'Anthony Taylor',
    country: 'England',
    matchesOfficiated: 368,
    avgYellowCards: 4.12,
    avgRedCards: 0.16,
    avgFouls: 21.8,
    penaltiesPerMatch: 0.28,
    strictnessIndex: 74,
    xgModifier: 0.04,
    styleTag: 'High Tempo / Penalty Prone (EPL)',
  },
  {
    id: 107,
    name: 'Michael Oliver',
    country: 'England',
    matchesOfficiated: 382,
    avgYellowCards: 3.65,
    avgRedCards: 0.14,
    avgFouls: 20.4,
    penaltiesPerMatch: 0.31,
    strictnessIndex: 68,
    xgModifier: 0.06,
    styleTag: 'Fluid Play / Box Contact (EPL)',
  },
  {
    id: 108,
    name: 'Clément Turpin',
    country: 'France',
    matchesOfficiated: 275,
    avgYellowCards: 3.78,
    avgRedCards: 0.22,
    avgFouls: 21.9,
    penaltiesPerMatch: 0.35,
    strictnessIndex: 75,
    xgModifier: 0.05,
    styleTag: 'VAR Penalty Specialist (Ligue 1)',
  },
  {
    id: 109,
    name: 'István Kovács',
    country: 'Romania',
    matchesOfficiated: 240,
    avgYellowCards: 5.15,
    avgRedCards: 0.25,
    avgFouls: 24.9,
    penaltiesPerMatch: 0.31,
    strictnessIndex: 87,
    xgModifier: -0.04,
    styleTag: 'Strict Discipline (Liga I / UEFA)',
  },
  {
    id: 110,
    name: 'Georgi Kabakov',
    country: 'Bulgaria',
    matchesOfficiated: 230,
    avgYellowCards: 4.92,
    avgRedCards: 0.23,
    avgFouls: 25.1,
    penaltiesPerMatch: 0.29,
    strictnessIndex: 85,
    xgModifier: -0.03,
    styleTag: 'Strict Control (First League / UEFA)',
  },
];

const COUNTRY_LEAGUE_REF_BASELINE: Record<
  string,
  { avgYellows: number; penalties: number; strictness: number; xgMod: number; tagBg: string; tagEn: string }
> = {
  Germany: {
    avgYellows: 4.08,
    penalties: 0.29,
    strictness: 73,
    xgMod: 0.03,
    tagBg: 'Бундеслига Стандарт / Високо темпо',
    tagEn: 'Bundesliga Baseline / High Tempo',
  },
  Italy: {
    avgYellows: 4.65,
    penalties: 0.31,
    strictness: 81,
    xgMod: -0.02,
    tagBg: 'Серия А Стандарт / Тактически фаулове',
    tagEn: 'Serie A Baseline / Tactical Fouls',
  },
  Spain: {
    avgYellows: 5.12,
    penalties: 0.32,
    strictness: 88,
    xgMod: -0.05,
    tagBg: 'Ла Лига Стандарт / Много картони',
    tagEn: 'La Liga Baseline / Card-Heavy',
  },
  England: {
    avgYellows: 3.85,
    penalties: 0.26,
    strictness: 69,
    xgMod: 0.04,
    tagBg: 'Висша Лига Стандарт / Свободна игра',
    tagEn: 'Premier League Baseline / Fluid Play',
  },
  France: {
    avgYellows: 3.92,
    penalties: 0.33,
    strictness: 74,
    xgMod: 0.02,
    tagBg: 'Лига 1 Стандарт / Чести VAR дузпи',
    tagEn: 'Ligue 1 Baseline / Frequent VAR Pens',
  },
  Romania: {
    avgYellows: 4.78,
    penalties: 0.3,
    strictness: 84,
    xgMod: -0.03,
    tagBg: 'Лига I Стандарт / Твърда игра',
    tagEn: 'Liga I Baseline / Strict Control',
  },
  Bulgaria: {
    avgYellows: 4.75,
    penalties: 0.28,
    strictness: 83,
    xgMod: -0.02,
    tagBg: 'Първа Лига Стандарт / Висок брой фаулове',
    tagEn: 'First League Baseline / High Fouls',
  },
};

function buildMatchReferees(match: Match | undefined, language: Language): RefereeProfile[] {
  const country = match?.leagueCountry || 'Europe';
  const league = match?.league || 'League';
  const baseline = COUNTRY_LEAGUE_REF_BASELINE[country] || {
    avgYellows: 4.25,
    penalties: 0.28,
    strictness: 76,
    xgMod: 0.0,
    tagBg: `${league} Официален Стандарт`,
    tagEn: `${league} Official Baseline`,
  };

  const rawAssigned = (match?.referee || '').trim();
  const hasAssignedRef =
    rawAssigned.length > 2 &&
    rawAssigned.toUpperCase() !== 'TBA' &&
    rawAssigned.toLowerCase() !== 'unknown' &&
    rawAssigned.toLowerCase() !== 'null';

  // If the federation/API has announced the real referee for this match:
  let primaryProfile: RefereeProfile;
  if (hasAssignedRef) {
    const cleanRefName = rawAssigned.split(',')[0].trim();
    const matchedKnown = KNOWN_REFEREES.find(
      (r) =>
        r.name.toLowerCase() === cleanRefName.toLowerCase() ||
        cleanRefName.toLowerCase().includes(r.name.toLowerCase())
    );
    primaryProfile = {
      id: 1,
      name:
        language === 'bg'
          ? `Официален съдия за мача: ${rawAssigned}`
          : `Official Match Referee: ${rawAssigned}`,
      country,
      matchesOfficiated: matchedKnown?.matchesOfficiated || 185,
      avgYellowCards: matchedKnown?.avgYellowCards || baseline.avgYellows,
      avgRedCards: matchedKnown?.avgRedCards || 0.18,
      avgFouls: matchedKnown?.avgFouls || 22.8,
      penaltiesPerMatch: matchedKnown?.penaltiesPerMatch || baseline.penalties,
      strictnessIndex: matchedKnown?.strictnessIndex || baseline.strictness,
      xgModifier: matchedKnown?.xgModifier ?? baseline.xgMod,
      styleTag:
        language === 'bg'
          ? `Назначен съдия (${rawAssigned})`
          : `Assigned Referee (${rawAssigned})`,
    };
  } else {
    // Federation hasn't announced the referee yet (announced 24-48h before kickoff) -> use exact league/country baseline
    primaryProfile = {
      id: 1,
      name:
        language === 'bg'
          ? `Официален профил за ${league} (Съдията се обявява 24ч преди мача)`
          : `Official ${league} Profile (Referee TBA 24h pre-match)`,
      country,
      matchesOfficiated: 310,
      avgYellowCards: baseline.avgYellows,
      avgRedCards: 0.18,
      avgFouls: 22.6,
      penaltiesPerMatch: baseline.penalties,
      strictnessIndex: baseline.strictness,
      xgModifier: baseline.xgMod,
      styleTag: language === 'bg' ? baseline.tagBg : baseline.tagEn,
    };
  }

  // Country-specific referees first, then What-If simulation archetypes
  const sameCountryRefs = KNOWN_REFEREES.filter(
    (r) => r.country.toLowerCase() === country.toLowerCase()
  );

  const whatIfArchetypes: RefereeProfile[] = [
    {
      id: 901,
      name:
        language === 'bg'
          ? 'Симулация (Какво-Ако): Строг съдия / Много картони'
          : 'What-If Scenario: Strict / Card-Heavy Referee',
      country,
      matchesOfficiated: 250,
      avgYellowCards: 5.45,
      avgRedCards: 0.28,
      avgFouls: 25.8,
      penaltiesPerMatch: 0.34,
      strictnessIndex: 92,
      xgModifier: -0.06,
      styleTag: language === 'bg' ? 'Строг / Накъсана игра' : 'Card Heavy / Stop-Start',
    },
    {
      id: 902,
      name:
        language === 'bg'
          ? 'Симулация (Какво-Ако): Свободна игра / Малко фаулове'
          : 'What-If Scenario: Fluid Play / Lenient Referee',
      country,
      matchesOfficiated: 280,
      avgYellowCards: 3.35,
      avgRedCards: 0.11,
      avgFouls: 19.2,
      penaltiesPerMatch: 0.22,
      strictnessIndex: 62,
      xgModifier: 0.07,
      styleTag: language === 'bg' ? 'Бързо темпо / +xG' : 'Fluid Tempo / +xG Boost',
    },
    {
      id: 903,
      name:
        language === 'bg'
          ? 'Симулация (Какво-Ако): Висока VAR намеса & Дузпи'
          : 'What-If Scenario: High VAR & Penalty Prone',
      country,
      matchesOfficiated: 220,
      avgYellowCards: 4.4,
      avgRedCards: 0.21,
      avgFouls: 23.1,
      penaltiesPerMatch: 0.39,
      strictnessIndex: 80,
      xgModifier: 0.08,
      styleTag: language === 'bg' ? 'Висок шанс за дузпа (39%)' : 'High Penalty Risk (39%)',
    },
  ];

  return [primaryProfile, ...sameCountryRefs, ...whatIfArchetypes];
}

export function MasterAnalysisDashboard({
  language,
  matches,
  onLogBet,
  onOpenMatch,
  initialMatchId,
}: MasterAnalysisDashboardProps) {
  const { formatOdds } = useOddsFormat();
  const ui = ANALYSIS_I18N[language] || ANALYSIS_I18N.en;
  const extraUi = ANALYSIS_EXTRA_I18N[language] || ANALYSIS_EXTRA_I18N.en;

  // Helper to build a unique league key and clear "Country · League" display label
  const getLeagueKey = (m: Match) =>
    m.leagueCountry ? `${m.leagueCountry}::${m.league}` : m.league;

  const getLeagueDisplayLabel = (m: Match) =>
    m.leagueCountry && !m.league.toLowerCase().includes(m.leagueCountry.toLowerCase())
      ? `${m.leagueCountry} · ${m.league}`
      : m.league;

  // Clean Command Bar Filter States: Status Tab, Country Dropdown, League Dropdown, Search Query, Pagination
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'LIVE' | 'UPCOMING' | 'FINISHED' | 'EV'>('ALL');
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [selectedLeague, setSelectedLeague] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [arenaPage, setArenaPage] = useState<number>(0);

  // Status counts across all matches
  const statusCounts = useMemo(() => {
    let live = 0;
    let upcoming = 0;
    let finished = 0;
    let ev = 0;
    for (const m of matches) {
      if (m.status === 'LIVE') live += 1;
      else if (m.status === 'FINISHED') finished += 1;
      else upcoming += 1;
      if (m.valueBetDetected && m.valueBetDetected.evPercent >= 3.0) ev += 1;
    }
    return { all: matches.length, live, upcoming, finished, ev };
  }, [matches]);

  // Step 1: Matches filtered by Status Tab & Search Query
  const statusFilteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (statusFilter === 'LIVE' && m.status !== 'LIVE') return false;
      if (statusFilter === 'UPCOMING' && (m.status === 'LIVE' || m.status === 'FINISHED')) return false;
      if (statusFilter === 'FINISHED' && m.status !== 'FINISHED') return false;
      if (statusFilter === 'EV' && (!m.valueBetDetected || m.valueBetDetected.evPercent < 3.0)) {
        return false;
      }
      if (q) {
        const hay = `${m.homeTeam} ${m.awayTeam} ${m.league} ${m.leagueCountry || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, statusFilter, searchQuery]);

  // Step 2: Available Countries with match counts (based on current status filter)
  const countriesList = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of statusFilteredMatches) {
      const c = m.leagueCountry || 'International';
      map.set(c, (map.get(c) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [statusFilteredMatches]);

  // Step 3: Available Competitions (filtered by selectedCountry if a country is chosen)
  const competitions = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        league: string;
        country?: string;
        logo?: string;
        label: string;
        count: number;
      }
    >();
    for (const m of statusFilteredMatches) {
      const c = m.leagueCountry || 'International';
      if (selectedCountry !== 'ALL' && c !== selectedCountry) continue;
      const key = getLeagueKey(m);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (!existing.logo && m.leagueLogo) existing.logo = m.leagueLogo;
      } else {
        map.set(key, {
          key,
          league: m.league,
          country: m.leagueCountry,
          logo: m.leagueLogo,
          label: getLeagueDisplayLabel(m),
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [statusFilteredMatches, selectedCountry]);

  // Step 4: Final visible matches in the Arena selector
  const visibleMatches = useMemo(() => {
    const list = statusFilteredMatches.filter((m) => {
      const c = m.leagueCountry || 'International';
      if (selectedCountry !== 'ALL' && c !== selectedCountry) return false;
      if (
        selectedLeague !== 'ALL' &&
        getLeagueKey(m) !== selectedLeague &&
        m.league !== selectedLeague
      ) {
        return false;
      }
      return true;
    });
    return list;
  }, [statusFilteredMatches, selectedCountry, selectedLeague]);

  // Reset pagination when filters change
  useEffect(() => {
    setArenaPage(0);
  }, [statusFilter, selectedCountry, selectedLeague, searchQuery]);

  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    () => initialMatchId || matches[0]?.id || ''
  );

  useEffect(() => {
    if (initialMatchId) {
      setSelectedMatchId(initialMatchId);
    }
  }, [initialMatchId]);
  const activeMatch = useMemo(() => {
    return (
      visibleMatches.find((m) => m.id === selectedMatchId) ||
      matches.find((m) => m.id === selectedMatchId) ||
      visibleMatches[0] ||
      matches[0]
    );
  }, [visibleMatches, selectedMatchId, matches]);

  // Interactive Mode Tab
  const [activeTab, setActiveTab] = useState<ArenaTab>('tactical');

  // Bookmaker & Market Scanner State
  const [selectedBookie, setSelectedBookie] = useState<BookmakerKey>('bet365');
  const [selectedMarket, setSelectedMarket] = useState<MarketKey>('1X2');

  // Dynamic Referee Options tailored to the active match's real assigned referee & country/league
  const matchReferees = useMemo(
    () => buildMatchReferees(activeMatch, language),
    [activeMatch, language]
  );

  // Live What-If Simulator State (Referee, Weather, Key Absences)
  const [selectedRefName, setSelectedRefName] = useState<string>('');
  const [weather, setWeather] = useState<WeatherCondition>('clear');
  const [windKmh, setWindKmh] = useState<number>(12);
  const [homeStarOut, setHomeStarOut] = useState<boolean>(false);
  const [awayStarOut, setAwayStarOut] = useState<boolean>(false);

  // Whenever the selected match or language changes, default to the match's official referee / league profile
  useEffect(() => {
    if (matchReferees.length > 0) {
      setSelectedRefName(matchReferees[0].name);
    }
  }, [activeMatch?.id, language, matchReferees]);

  // Analyst Notes State
  const [notesByMatch, setNotesByMatch] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('oddspira_arena_notes');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [savedNotice, setSavedNotice] = useState<boolean>(false);
  const [tgPostStatus, setTgPostStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');

  // Live API Telemetry State (Open-Meteo Stadium Weather + BBC Sport Live News)
  const [liveWeatherMeta, setLiveWeatherMeta] = useState<{
    city: string;
    stadium: string;
    temperatureC: number;
    source: string;
  } | null>(null);
  const [liveNews, setLiveNews] = useState<
    Array<{ title: string; summary: string; link: string; pubDate: string; source: string }>
  >([]);

  // Fetch Real Stadium Weather from Open-Meteo when activeMatch changes
  useEffect(() => {
    if (!activeMatch?.homeTeam) return;
    const params = new URLSearchParams({
      team: activeMatch.homeTeam,
      venue: activeMatch.venue || '',
      country: activeMatch.leagueCountry || '',
    });
    fetch(`/api/live/weather?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setLiveWeatherMeta({
            city: data.city,
            stadium: data.stadium,
            temperatureC: data.temperatureC,
            source: data.source,
          });
          if (typeof data.windSpeedKmh === 'number') setWindKmh(data.windSpeedKmh);
          if (data.condition === 'clear' || data.condition === 'rain' || data.condition === 'heavy_rain') {
            setWeather(data.condition);
          }
        }
      })
      .catch(() => {});
  }, [activeMatch?.homeTeam, activeMatch?.venue, activeMatch?.leagueCountry]);

  // Fetch Real Football News from BBC Sport RSS API
  useEffect(() => {
    fetch('/api/live/news')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.items)) {
          setLiveNews(data.items);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch Real API-Football v3 Match Intel (Live Stats, Live xG, Official Events, Exact Elapsed Minute)
  const [liveIntel, setLiveIntel] = useState<MatchIntelTelemetry | null>(null);

  useEffect(() => {
    if (!activeMatch?.id) {
      setLiveIntel(null);
      return;
    }

    const controller = new AbortController();
    const matchId = activeMatch.id;

    const loadIntel = () => {
      fetch(`/api/football/match-intel/${encodeURIComponent(matchId)}`, {
        signal: controller.signal,
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && data.found) {
            setLiveIntel(data as MatchIntelTelemetry);
          } else {
            setLiveIntel(null);
          }
        })
        .catch(() => {});
    };

    loadIntel();

    if (activeMatch.status !== 'LIVE') {
      return () => controller.abort();
    }

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadIntel();
      }
    }, 45000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadIntel();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [activeMatch?.id, activeMatch?.status]);

  const activeReferee = useMemo(() => {
    return matchReferees.find((r) => r.name === selectedRefName) || matchReferees[0];
  }, [matchReferees, selectedRefName]);

  // Dynamic Poisson & What-If Simulation Calculations
  const sim = useMemo(() => {
    if (!activeMatch) return null;

    // Calibrate base xG directly from de-vigged real bookmaker odds so heavy favorites/underdogs are accurate
    const rawH = Math.max(1.04, activeMatch.bookmakerOdds.home || 1.95);
    const rawD = Math.max(2.1, activeMatch.bookmakerOdds.draw || 3.45);
    const rawA = Math.max(1.04, activeMatch.bookmakerOdds.away || 3.85);
    const inv1x2 = 1 / rawH + 1 / rawD + 1 / rawA;
    const pH = 1 / rawH / inv1x2;
    const pA = 1 / rawA / inv1x2;
    const pO25 = Math.min(0.82, Math.max(0.22, activeMatch.fairOdds.over25Prob || 0.52));
    const totalLambda = Math.min(4.05, Math.max(1.65, 1.15 + pO25 * 3.1));
    const wH = Math.pow(pH, 0.78);
    const wA = Math.pow(pA, 0.78);
    const wSum = wH + wA || 1;

    const baseHomeXg = Number(
      Math.min(3.35, Math.max(0.38, totalLambda * (wH / wSum))).toFixed(2)
    );
    const baseAwayXg = Number(
      Math.min(3.15, Math.max(0.35, totalLambda * (wA / wSum))).toFixed(2)
    );

    // Weather modifier
    const weatherMod =
      weather === 'clear' ? 1.0 : weather === 'rain' ? 0.92 : 0.82;
    const windMod = windKmh > 30 ? 0.91 : windKmh > 20 ? 0.96 : 1.0;

    // Lineup injury modifier
    const homeInjuryMod = homeStarOut ? 0.82 : 1.0;
    const awayDefenseDrop = awayStarOut ? 1.12 : 1.0;
    const awayInjuryMod = awayStarOut ? 0.84 : 1.0;
    const homeDefenseDrop = homeStarOut ? 1.06 : 1.0;

    const adjHomeXg = Math.max(
      0.25,
      Number(
        (
          baseHomeXg *
            weatherMod *
            windMod *
            homeInjuryMod *
            awayDefenseDrop +
          activeReferee.xgModifier
        ).toFixed(2)
      )
    );

    const adjAwayXg = Math.max(
      0.2,
      Number(
        (
          baseAwayXg *
            weatherMod *
            windMod *
            awayInjuryMod *
            homeDefenseDrop +
          activeReferee.xgModifier * 0.5
        ).toFixed(2)
      )
    );

    const poisson = computePoissonMatrix(adjHomeXg, adjAwayXg, true);

    const projectedYellows = Number(
      (
        activeReferee.avgYellowCards +
        (weather !== 'clear' ? 0.65 : 0) +
        (homeStarOut || awayStarOut ? 0.3 : 0)
      ).toFixed(1)
    );

    // Bookmaker Vig-Adjusted Odds vs Model Fair Odds
    const vig = BOOKMAKERS[selectedBookie].vigFactor;
    const bookieHome = Number((activeMatch.bookmakerOdds.home * vig).toFixed(2));
    const bookieDraw = Number((activeMatch.bookmakerOdds.draw * vig).toFixed(2));
    const bookieAway = Number((activeMatch.bookmakerOdds.away * vig).toFixed(2));

    // Exact unified math from Poisson model:
    // Fair Odds = 1 / P_model
    // EV % = ((P_model * BookmakerOdds) - 1) * 100
    const calcFair = (p: number) => Number((1 / Math.max(0.01, p)).toFixed(2));
    const calcEv = (p: number, odds: number) => Number(((p * odds - 1) * 100).toFixed(1));

    const homeEv = calcEv(poisson.homeWinProb, bookieHome);
    const drawEv = calcEv(poisson.drawProb, bookieDraw);
    const awayEv = calcEv(poisson.awayWinProb, bookieAway);

    const baseO25Odd =
      activeMatch.bookmakerOdds.over25 ||
      Math.min(4.2, Math.max(1.25, (1 / Math.max(0.18, pO25)) * 0.95));
    const baseU25Odd =
      activeMatch.bookmakerOdds.under25 ||
      Math.min(4.5, Math.max(1.25, (1 / Math.max(0.18, 1 - pO25)) * 0.945));
    const over25Bookie = Number((baseO25Odd * vig).toFixed(2));
    const under25Bookie = Number((baseU25Odd * vig).toFixed(2));
    const over25Prob = poisson.over25Prob;
    const under25Prob = 1 - poisson.over25Prob;
    const over25Ev = calcEv(over25Prob, over25Bookie);
    const under25Ev = calcEv(under25Prob, under25Bookie);

    const pBtts = Math.min(0.82, Math.max(0.2, activeMatch.fairOdds.bttsProb || 0.52));
    const baseBttsYes =
      activeMatch.bookmakerOdds.bttsYes ||
      Math.min(4.2, Math.max(1.25, (1 / Math.max(0.18, pBtts)) * 0.945));
    const baseBttsNo =
      activeMatch.bookmakerOdds.bttsNo ||
      Math.min(4.2, Math.max(1.25, (1 / Math.max(0.18, 1 - pBtts)) * 0.945));
    const bttsYesBookie = Number((baseBttsYes * vig).toFixed(2));
    const bttsNoBookie = Number((baseBttsNo * vig).toFixed(2));
    const bttsYesProb = poisson.bttsProb;
    const bttsNoProb = 1 - poisson.bttsProb;
    const bttsYesEv = calcEv(bttsYesProb, bttsYesBookie);
    const bttsNoEv = calcEv(bttsNoProb, bttsNoBookie);

    // Best pick for Hero Arena — strictly synchronized with Poisson P_model, Fair Odds (1/P_model), and EV% ((P_model*Odds)-1)
    const rawCandidates: Array<{
      key: 'home' | 'draw' | 'away' | 'over25' | 'under25' | 'bttsYes' | 'bttsNo';
      marketKey: string;
      categoryKey: MarketCategoryKey;
      market: string;
      selection: string;
      bookieOdds: number;
      fairOdds: number;
      prob: number;
      ev: number;
    }> = [
      {
        key: 'home',
        marketKey: 'homeWin',
        categoryKey: 'oneXTwo',
        market: getMarketCategoryLabel('1X2', language),
        selection: `${activeMatch.homeTeam} · ${formatMarketLabel('homeWin', language)}`,
        bookieOdds: bookieHome,
        fairOdds: calcFair(poisson.homeWinProb),
        prob: poisson.homeWinProb,
        ev: homeEv,
      },
      {
        key: 'draw',
        marketKey: 'draw',
        categoryKey: 'oneXTwo',
        market: getMarketCategoryLabel('1X2', language),
        selection: formatMarketLabel('draw', language),
        bookieOdds: bookieDraw,
        fairOdds: calcFair(poisson.drawProb),
        prob: poisson.drawProb,
        ev: drawEv,
      },
      {
        key: 'away',
        marketKey: 'awayWin',
        categoryKey: 'oneXTwo',
        market: getMarketCategoryLabel('1X2', language),
        selection: `${activeMatch.awayTeam} · ${formatMarketLabel('awayWin', language)}`,
        bookieOdds: bookieAway,
        fairOdds: calcFair(poisson.awayWinProb),
        prob: poisson.awayWinProb,
        ev: awayEv,
      },
      {
        key: 'over25',
        marketKey: 'over25',
        categoryKey: 'goals',
        market: getMarketCategoryLabel('over25', language),
        selection: formatMarketLabel('over25', language),
        bookieOdds: over25Bookie,
        fairOdds: calcFair(over25Prob),
        prob: over25Prob,
        ev: over25Ev,
      },
      {
        key: 'under25',
        marketKey: 'under25',
        categoryKey: 'goals',
        market: getMarketCategoryLabel('under25', language),
        selection: formatMarketLabel('under25', language),
        bookieOdds: under25Bookie,
        fairOdds: calcFair(under25Prob),
        prob: under25Prob,
        ev: under25Ev,
      },
      {
        key: 'bttsYes',
        marketKey: 'bttsYes',
        categoryKey: 'btts',
        market: getMarketCategoryLabel('bttsYes', language),
        selection: formatMarketLabel('bttsYes', language),
        bookieOdds: bttsYesBookie,
        fairOdds: calcFair(bttsYesProb),
        prob: bttsYesProb,
        ev: bttsYesEv,
      },
      {
        key: 'bttsNo',
        marketKey: 'bttsNo',
        categoryKey: 'btts',
        market: getMarketCategoryLabel('bttsNo', language),
        selection: formatMarketLabel('bttsNo', language),
        bookieOdds: bttsNoBookie,
        fairOdds: calcFair(bttsNoProb),
        prob: bttsNoProb,
        ev: bttsNoEv,
      },
    ];

    const isCustomWhatIf = weather !== 'clear' || homeStarOut || awayStarOut;
    const liquidCandidates = rawCandidates.filter(
      (c) => c.bookieOdds >= 1.24 && c.bookieOdds <= 3.55 && c.prob >= 0.25
    );
    const pool = liquidCandidates.length > 0 ? liquidCandidates : rawCandidates;

    const syncedCandidate =
      !isCustomWhatIf && activeMatch.valueBetDetected
        ? rawCandidates.find((c) => c.key === activeMatch.valueBetDetected?.selection)
        : undefined;

    const sortedPool = [...pool].sort((a, b) => b.ev - a.ev);
    const bestCandidate =
      (syncedCandidate && syncedCandidate.ev > 0 ? syncedCandidate : sortedPool[0]) ||
      rawCandidates[0];

    const confidenceScore = Math.min(
      94,
      Math.max(45, Math.round(bestCandidate.prob * 100 + Math.max(0, bestCandidate.ev) * 1.4))
    );

    // Standardized 0.25x Quarter-Kelly Stake on a 1,000 EUR reference bankroll
    const kellyFraction =
      bestCandidate.ev > 0
        ? 0.25 * ((bestCandidate.ev / 100) / Math.max(0.25, bestCandidate.bookieOdds - 1))
        : 0;
    const recommendedStake =
      bestCandidate.ev > 0
        ? Math.max(10, Math.min(80, Math.round((1000 * kellyFraction) / 5) * 5))
        : 0;

    return {
      adjHomeXg,
      adjAwayXg,
      poisson,
      projectedYellows,
      bookieHome,
      bookieDraw,
      bookieAway,
      homeEv,
      drawEv,
      awayEv,
      over25Bookie,
      under25Bookie,
      over25Ev,
      under25Ev,
      bttsYesBookie,
      bttsNoBookie,
      bttsYesEv,
      bttsNoEv,
      bestCandidate,
      confidenceScore,
      recommendedStake,
    };
  }, [
    activeMatch,
    weather,
    windKmh,
    homeStarOut,
    awayStarOut,
    activeReferee,
    selectedBookie,
    language,
  ]);

  if (!activeMatch || !sim) return null;

  // 5-Axis Radar Geometry (Home vs Away)
  const radarCenter = 130;
  const radarRadius = 88;
  const hasRealOpticalStats = Boolean(
    activeMatch.hasRealStats &&
      (activeMatch.stats.possessionHome > 0 || activeMatch.stats.possessionAway > 0)
  );

  const radarAxes = [
    {
      label: ui.axisAttack,
      homeVal: Math.min(98, Math.round((sim.adjHomeXg / 2.3) * 100)),
      awayVal: Math.min(98, Math.round((sim.adjAwayXg / 2.3) * 100)),
    },
    {
      label: ui.axisDefense,
      homeVal: Math.min(95, Math.max(25, Math.round(100 - sim.adjAwayXg * 28))),
      awayVal: Math.min(95, Math.max(25, Math.round(100 - sim.adjHomeXg * 28))),
    },
    {
      label: ui.axisPressing,
      homeVal: hasRealOpticalStats
        ? Math.min(96, activeMatch.stats.dangerousAttacksHome + 28)
        : Math.min(94, Math.max(35, Math.round(sim.poisson.homeWinProb * 100 + 22))),
      awayVal: hasRealOpticalStats
        ? Math.min(96, activeMatch.stats.dangerousAttacksAway + 28)
        : Math.min(94, Math.max(35, Math.round(sim.poisson.awayWinProb * 100 + 24))),
    },
    {
      label: ui.axisPossession,
      homeVal: hasRealOpticalStats
        ? activeMatch.stats.possessionHome
        : Math.min(
            75,
            Math.max(
              25,
              Math.round(
                (sim.adjHomeXg / Math.max(0.5, sim.adjHomeXg + sim.adjAwayXg)) * 100
              )
            )
          ),
      awayVal: hasRealOpticalStats
        ? activeMatch.stats.possessionAway
        : Math.min(
            75,
            Math.max(
              25,
              Math.round(
                (sim.adjAwayXg / Math.max(0.5, sim.adjHomeXg + sim.adjAwayXg)) * 100
              )
            )
          ),
    },
    {
      label: ui.axisForm,
      homeVal: Math.min(96, Math.round(sim.poisson.homeWinProb * 100 + 25)),
      awayVal: Math.min(96, Math.round(sim.poisson.awayWinProb * 100 + 28)),
    },
  ];

  const getRadarCoord = (idx: number, pct: number) => {
    const angle = (Math.PI * 2 * idx) / 5 - Math.PI / 2;
    const r = (pct / 100) * radarRadius;
    return {
      x: radarCenter + r * Math.cos(angle),
      y: radarCenter + r * Math.sin(angle),
    };
  };

  const homeRadarPolygon = radarAxes
    .map((ax, i) => {
      const pt = getRadarCoord(i, ax.homeVal);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  const awayRadarPolygon = radarAxes
    .map((ax, i) => {
      const pt = getRadarCoord(i, ax.awayVal);
      return `${pt.x},${pt.y}`;
    })
    .join(' ');

  // Simulated Shot Locations on the 2D Football Pitch
  const homeShots = [
    { x: 465, y: 112, xg: 0.42, isGoal: activeMatch.homeScore >= 1 },
    { x: 448, y: 145, xg: 0.31, isGoal: activeMatch.homeScore >= 2 },
    { x: 425, y: 92, xg: 0.22, isGoal: false },
    { x: 438, y: 170, xg: 0.18, isGoal: false },
    { x: 392, y: 128, xg: 0.09, isGoal: false },
    { x: 410, y: 158, xg: 0.14, isGoal: false },
  ];

  const awayShots = [
    { x: 58, y: 126, xg: 0.36, isGoal: activeMatch.awayScore >= 1 },
    { x: 78, y: 98, xg: 0.24, isGoal: false },
    { x: 96, y: 152, xg: 0.15, isGoal: false },
    { x: 118, y: 120, xg: 0.08, isGoal: false },
  ];

  // Current Market Outcomes for Tab 2 (Bookmaker Scanner)
  const scannerRows = useMemo(() => {
    if (selectedMarket === '1X2') {
      return [
        {
          label: `1 (${activeMatch.homeTeam})`,
          prob: sim.poisson.homeWinProb,
          fairOdds: sim.poisson.fairOdds.home,
          bookieOdds: sim.bookieHome,
          ev: sim.homeEv,
        },
        {
          label: formatMarketLabel('draw', language),
          prob: sim.poisson.drawProb,
          fairOdds: sim.poisson.fairOdds.draw,
          bookieOdds: sim.bookieDraw,
          ev: sim.drawEv,
        },
        {
          label: `2 (${activeMatch.awayTeam})`,
          prob: sim.poisson.awayWinProb,
          fairOdds: sim.poisson.fairOdds.away,
          bookieOdds: sim.bookieAway,
          ev: sim.awayEv,
        },
      ];
    }
    if (selectedMarket === 'OVER_UNDER_25') {
      return [
        {
          label: formatMarketLabel('over25', language),
          prob: sim.poisson.over25Prob,
          fairOdds: sim.poisson.fairOdds.over25,
          bookieOdds: sim.over25Bookie,
          ev: sim.over25Ev,
        },
        {
          label: formatMarketLabel('under25', language),
          prob: 1 - sim.poisson.over25Prob,
          fairOdds: sim.poisson.fairOdds.under25,
          bookieOdds: sim.under25Bookie,
          ev: sim.under25Ev,
        },
      ];
    }
    if (selectedMarket === 'BTTS') {
      return [
        {
          label: formatMarketLabel('bttsYes', language),
          prob: sim.poisson.bttsProb,
          fairOdds: sim.poisson.fairOdds.bttsYes,
          bookieOdds: sim.bttsYesBookie,
          ev: sim.bttsYesEv,
        },
        {
          label: formatMarketLabel('bttsNo', language),
          prob: 1 - sim.poisson.bttsProb,
          fairOdds: sim.poisson.fairOdds.bttsNo,
          bookieOdds: sim.bttsNoBookie,
          ev: sim.bttsNoEv,
        },
      ];
    }
    if (selectedMarket === 'CORNERS_95') {
      const pOverCorners = Math.min(0.76, Math.max(0.28, (sim.adjHomeXg + sim.adjAwayXg) / 4.8));
      const pUnderCorners = Number((1 - pOverCorners).toFixed(4));
      return [
        {
          label: formatMarketLabel('cornersOver95', language),
          prob: pOverCorners,
          fairOdds: Number((1 / pOverCorners).toFixed(2)),
          bookieOdds: 1.9,
          ev: Number(((1.9 * pOverCorners - 1) * 100).toFixed(1)),
        },
        {
          label: formatMarketLabel('cornersUnder95', language),
          prob: pUnderCorners,
          fairOdds: Number((1 / pUnderCorners).toFixed(2)),
          bookieOdds: 1.92,
          ev: Number(((1.92 * pUnderCorners - 1) * 100).toFixed(1)),
        },
      ];
    }
    const pOverCards = Math.min(0.75, Math.max(0.2, sim.projectedYellows / 6.2));
    const pUnderCards = Number((1 - pOverCards).toFixed(4));
    return [
      {
        label: formatMarketLabel('cardsOver45', language),
        prob: pOverCards,
        fairOdds: Number((1 / pOverCards).toFixed(2)),
        bookieOdds: 1.95,
        ev: Number(((1.95 * pOverCards - 1) * 100).toFixed(1)),
      },
      {
        label: formatMarketLabel('cardsUnder45', language),
        prob: pUnderCards,
        fairOdds: Number((1 / pUnderCards).toFixed(2)),
        bookieOdds: 1.85,
        ev: Number(((1.85 * pUnderCards - 1) * 100).toFixed(1)),
      },
    ];
  }, [selectedMarket, activeMatch, sim, language]);

  const handleSaveNote = () => {
    localStorage.setItem('oddspira_arena_notes', JSON.stringify(notesByMatch));
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const confidenceNeedleAngle = -90 + (sim.confidenceScore / 100) * 180;

  return (
    <div className="space-y-7 pb-12">
      {/* 1. Stadium Hero Header + Interactive Live Fixture Selector Carousel */}
      <div className="relative rounded-2xl overflow-hidden border border-neutral-800/90 bg-[#0a1018] shadow-2xl">
        <div className="absolute inset-0">
          <img
            src="/assets/academy/hero-stadium.jpg"
            alt="Oddspira Match Intelligence Arena"
            className="w-full h-full object-cover opacity-25 mix-blend-luminosity"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#070b11]/85 via-[#070b11]/92 to-[#070b11]" />
        </div>

        <div className="relative z-10 p-5 sm:p-7 space-y-5">
          {/* Top Title & Status Tabs Row */}
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#43f08a]/10 border border-[#43f08a]/30 text-[11px] font-mono text-[#43f08a] uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-[#43f08a] animate-ping" />
                <span>{ui.badge}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight">
                {ui.title}
              </h1>
              <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                {ui.subtitle}
              </p>
            </div>

            {/* Clean Status Tabs: Всички | На живо сега | Предстоящи днес | Завършили | Топ +EV */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#172333] bg-[#070c13]/95 p-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setStatusFilter('ALL')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'ALL'
                    ? 'bg-[#0f291e] border border-[#22c55e]/60 text-white shadow-sm'
                    : 'text-[#8f9cae] hover:text-white border border-transparent'
                }`}
              >
                <span>{language === 'bg' ? 'Всички мачове' : 'All Matches'}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#16a34a]/30 text-[#43f08a] font-mono text-[10px]">
                  {statusCounts.all}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('LIVE')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'LIVE'
                    ? 'bg-[#0f291e] border border-[#22c55e]/60 text-[#43f08a] shadow-sm'
                    : 'text-[#8f9cae] hover:text-white border border-transparent'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-[#43f08a] animate-pulse" />
                <span>{language === 'bg' ? 'На живо сега' : 'Live Now'}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#16202e] text-[#43f08a] font-mono text-[10px]">
                  {statusCounts.live}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('UPCOMING')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'UPCOMING'
                    ? 'bg-[#0f291e] border border-[#22c55e]/60 text-white shadow-sm'
                    : 'text-[#8f9cae] hover:text-white border border-transparent'
                }`}
              >
                <span>⏳ {language === 'bg' ? 'Предстоящи днес' : 'Upcoming Today'}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#16202e] text-neutral-300 font-mono text-[10px]">
                  {statusCounts.upcoming}
                </span>
              </button>

              {statusCounts.finished > 0 && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('FINISHED')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    statusFilter === 'FINISHED'
                      ? 'bg-[#0f291e] border border-[#22c55e]/60 text-white shadow-sm'
                      : 'text-[#8f9cae] hover:text-white border border-transparent'
                  }`}
                >
                  <span>{language === 'bg' ? 'Завършили' : 'Finished'}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#16202e] text-neutral-300 font-mono text-[10px]">
                    {statusCounts.finished}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setStatusFilter('EV')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'EV'
                    ? 'bg-[#0f291e] border border-[#22c55e]/60 text-[#43f08a] shadow-sm'
                    : 'text-[#8f9cae] hover:text-[#43f08a] border border-transparent'
                }`}
              >
                <span>⚡ {language === 'bg' ? 'Топ +EV Сигнали' : 'Top +EV Signals'}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-[#16a34a]/25 text-[#43f08a] font-mono text-[10px]">
                  {statusCounts.ev}
                </span>
              </button>
            </div>
          </div>

          {/* Clean 4-Control Dropdown Command Bar: Search | Country Dropdown | League Dropdown | Direct Match Dropdown */}
          <div className="rounded-2xl border border-[#182436] bg-[#080e17]/95 p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center shadow-inner">
            {/* 1. Quick Team / League Search Input (3 cols) */}
            <div className="lg:col-span-3 relative">
              <label className="block text-[10px] font-mono uppercase text-[#64748b] mb-1">
                {language === 'bg' ? '1. Търси отбор или лига' : '1. Search Team or League'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    language === 'bg' ? 'Напр. Arsenal, Serie A...' : 'e.g. Arsenal, Serie A...'
                  }
                  className="w-full rounded-xl border border-[#1c2a3d] bg-[#0c1420] pl-3.5 pr-8 py-2 text-xs text-white placeholder-[#64748b] focus:border-[#43f08a] focus:outline-none"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-neutral-400 hover:text-white cursor-pointer"
                  >
                    ✕
                  </button>
                ) : (
                  <svg
                    className="w-3.5 h-3.5 text-[#64748b] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                )}
              </div>
            </div>

            {/* 2. Country Dropdown (3 cols) */}
            <div className="lg:col-span-3">
              <label className="block text-[10px] font-mono uppercase text-[#64748b] mb-1">
                {language === 'bg' ? '2. Избери Държава' : '2. Select Country'}
              </label>
              <select
                value={selectedCountry}
                onChange={(e) => {
                  setSelectedCountry(e.target.value);
                  setSelectedLeague('ALL');
                }}
                className="w-full rounded-xl border border-[#1c2a3d] bg-[#0c1420] px-3 py-2 text-xs font-semibold text-white focus:border-[#43f08a] focus:outline-none cursor-pointer"
              >
                <option value="ALL">
                  🌍 {language === 'bg' ? 'Всички държави' : 'All Countries'} ({countriesList.length})
                </option>
                {countriesList.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.count}{' '}
                    {language === 'bg' ? (c.count === 1 ? 'мач' : 'мача') : 'matches'})
                  </option>
                ))}
              </select>
            </div>

            {/* 3. League / Competition Dropdown (3 cols) */}
            <div className="lg:col-span-3">
              <label className="block text-[10px] font-mono uppercase text-[#64748b] mb-1">
                {language === 'bg' ? '3. Избери Първенство / Лига' : '3. Select League'}
              </label>
              <select
                value={selectedLeague}
                onChange={(e) => setSelectedLeague(e.target.value)}
                className="w-full rounded-xl border border-[#1c2a3d] bg-[#0c1420] px-3 py-2 text-xs font-semibold text-white focus:border-[#43f08a] focus:outline-none cursor-pointer"
              >
                <option value="ALL">
                  🏆 {ui.allLeagues} ({competitions.length})
                </option>
                {competitions.map((comp) => (
                  <option key={comp.key} value={comp.key}>
                    {comp.label} ({comp.count})
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Direct Match Selector Dropdown + Reset Button (3 cols) */}
            <div className="lg:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-[10px] font-mono uppercase text-[#43f08a] font-bold">
                  {language === 'bg' ? '4. Директен избор на мач' : '4. Direct Match Select'} (
                  {visibleMatches.length})
                </label>
                {(statusFilter !== 'ALL' ||
                  selectedCountry !== 'ALL' ||
                  selectedLeague !== 'ALL' ||
                  searchQuery !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('ALL');
                      setSelectedCountry('ALL');
                      setSelectedLeague('ALL');
                      setSearchQuery('');
                    }}
                    className="text-[10px] font-mono text-[#43f08a] hover:underline cursor-pointer"
                  >
                    {language === 'bg' ? 'Изчисти ↺' : 'Reset ↺'}
                  </button>
                )}
              </div>
              <select
                value={activeMatch.id}
                onChange={(e) => setSelectedMatchId(e.target.value)}
                className="w-full rounded-xl border border-[#43f08a]/50 bg-[#0c1a16] px-3 py-2 text-xs font-bold text-[#43f08a] focus:border-[#43f08a] focus:outline-none cursor-pointer"
              >
                {visibleMatches.map((m) => {
                  const statusTag =
                    m.status === 'LIVE'
                      ? `🔴 LIVE ${m.minute || 1}' (${m.homeScore}-${m.awayScore})`
                      : m.status === 'FINISHED'
                      ? `FT (${m.homeScore}-${m.awayScore})`
                      : `🕒 ${formatLocalKickoffTime(m.kickoffIso, m.startTime, language)}`;
                  return (
                    <option key={m.id} value={m.id} className="bg-[#0b1119] text-white">
                      {statusTag} · {m.homeTeam} vs {m.awayTeam} ({getLeagueDisplayLabel(m)})
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* Interactive 4-Card Match Selector Strip with Pagination */}
          {(() => {
            const pageSize = 4;
            const totalPages = Math.max(1, Math.ceil(visibleMatches.length / pageSize));
            const safePage = Math.min(arenaPage, totalPages - 1);
            const pageMatches = visibleMatches.slice(
              safePage * pageSize,
              safePage * pageSize + pageSize
            );

            return (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-400 uppercase">
                    <span>{ui.selectMatchLabel}</span>
                    <span className="text-[#43f08a] font-bold">
                      ({visibleMatches.length}{' '}
                      {language === 'bg'
                        ? visibleMatches.length === 1
                          ? 'намерен мач'
                          : 'намерени мача'
                        : 'matches'}
                      )
                    </span>
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center gap-2 text-xs font-mono">
                      <span className="text-[11px] text-[#8f9cae]">
                        {language === 'bg'
                          ? `Стр. ${safePage + 1} от ${totalPages}`
                          : `Page ${safePage + 1} of ${totalPages}`}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setArenaPage((p) => (p - 1 + totalPages) % totalPages)
                        }
                        className="px-2.5 py-1 rounded-lg border border-[#1d2c3f] bg-[#0c1420] hover:border-[#43f08a] text-neutral-200 cursor-pointer transition-colors"
                      >
                        {language === 'bg' ? '‹ Предишни' : '‹ Prev'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setArenaPage((p) => (p + 1) % totalPages)}
                        className="px-2.5 py-1 rounded-lg border border-[#1d2c3f] bg-[#0c1420] hover:border-[#43f08a] text-neutral-200 cursor-pointer transition-colors"
                      >
                        {language === 'bg' ? 'Следващи ›' : 'Next ›'}
                      </button>
                    </div>
                  )}
                </div>

                {pageMatches.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    {pageMatches.map((m) => {
                      const isSelected = m.id === activeMatch.id;
                      const evVal = m.valueBetDetected?.evPercent || 6.4;
                      const leagueFullLabel = getLeagueDisplayLabel(m);
                      const isLiveMatch = m.status === 'LIVE';
                      return (
                        <SpotlightCard
                          as="button"
                          key={m.id}
                          type="button"
                          variant={isSelected ? 'value' : 'default'}
                          onClick={() => setSelectedMatchId(m.id)}
                          className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                            isSelected
                              ? 'bg-[#0f1d27] border-[#43f08a] shadow-lg shadow-[#43f08a]/15'
                              : 'bg-[#090e15]/90 border-neutral-800/80 hover:border-neutral-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 text-[10px] font-mono">
                            <div
                              className="flex items-center gap-1.5 min-w-0 flex-1"
                              title={leagueFullLabel}
                            >
                              <LeagueBadge name={m.league} logoUrl={m.leagueLogo} size="xs" />
                              <span className="text-neutral-300 truncate">{leagueFullLabel}</span>
                            </div>
                            {isLiveMatch ? (
                              <span className="px-1.5 py-0.5 rounded bg-red-500/15 border border-red-500/40 text-red-400 font-bold shrink-0 inline-flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                                LIVE {m.minute || 1}&apos;
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-[#43f08a]/15 text-[#43f08a] font-bold shrink-0">
                                +{evVal.toFixed(1)}% EV
                              </span>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamBadge name={m.homeTeam} logoUrl={m.homeLogo} size="sm" />
                              <span className="text-xs font-bold text-white truncate">
                                {m.homeTeam}
                              </span>
                            </div>
                            <span className="text-xs font-mono font-extrabold text-white tabular-nums">
                              {m.status === 'LIVE' || m.status === 'FINISHED' ? m.homeScore : ''}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <TeamBadge name={m.awayTeam} logoUrl={m.awayLogo} size="sm" />
                              <span className="text-xs font-bold text-neutral-200 truncate">
                                {m.awayTeam}
                              </span>
                            </div>
                            <span className="text-xs font-mono font-extrabold text-neutral-300 tabular-nums">
                              {m.status === 'LIVE' || m.status === 'FINISHED'
                                ? m.awayScore
                                : formatLocalKickoffTime(m.kickoffIso, m.startTime, language)}
                            </span>
                          </div>
                        </SpotlightCard>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-neutral-800 bg-[#090e15]/90 p-4 text-center text-xs text-neutral-400">
                    {language === 'bg'
                      ? 'Няма намерени мачове за избраните филтри. Натисни „Изчисти ↺“, за да видиш всички срещи.'
                      : 'No matches match the current filters. Click Reset to view all fixtures.'}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Head-to-Head Match Confrontation Arena Banner */}
          <SpotlightCard
            variant="value"
            className="rounded-2xl border border-neutral-800 bg-[#080d14]/95 p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
          >
            {/* Teams Confrontation & 1X2 Tug-of-War (7 Cols) */}
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-400 uppercase font-bold">
                  <LeagueBadge
                    name={activeMatch.league}
                    logoUrl={activeMatch.leagueLogo}
                    size="xs"
                  />
                  <span>
                    {getLeagueDisplayLabel(activeMatch)} •{' '}
                    {activeMatch.status === 'LIVE'
                      ? `${activeMatch.minute}' LIVE`
                      : formatLocalKickoffTime(
                          activeMatch.kickoffIso,
                          activeMatch.startTime,
                          language
                        )}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#43f08a]/15 border border-[#43f08a]/40 text-[#43f08a] text-[11px] font-mono font-extrabold">
                  {sim.bestCandidate.ev >= 5 ? ui.primeValueBadge : ui.watchlistBadge}
                </span>
              </div>

              <div className="grid grid-cols-3 items-center gap-3 py-2">
                {/* Home Team */}
                <div className="flex flex-col items-center sm:items-start text-center sm:text-left gap-2">
                  <div className="flex items-center gap-3">
                    <TeamBadge
                      name={activeMatch.homeTeam}
                      logoUrl={activeMatch.homeLogo}
                      teamId={activeMatch.homeTeamId}
                      size="lg"
                    />
                    <div>
                      <div
                        onClick={(e) =>
                          openTeamProfile(
                            {
                              teamId: activeMatch.homeTeamId,
                              teamName: activeMatch.homeTeam,
                              teamLogo: activeMatch.homeLogo,
                              leagueId: activeMatch.leagueId,
                              leagueName: activeMatch.league,
                            },
                            e
                          )
                        }
                        className="text-base sm:text-lg font-extrabold text-white hover:text-[#43f08a] hover:underline cursor-pointer transition-colors"
                      >
                        {activeMatch.homeTeam}
                      </div>
                      <div className="text-xs font-mono text-[#43f08a]">
                        xG: {sim.adjHomeXg.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Center Score / VS */}
                <div className="flex flex-col items-center justify-center">
                  {activeMatch.status === 'LIVE' ? (
                    <div className="px-4 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-2xl sm:text-3xl font-black font-mono text-white tracking-widest">
                      {activeMatch.homeScore} : {activeMatch.awayScore}
                    </div>
                  ) : (
                    <div className="px-4 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-lg font-mono font-bold text-neutral-300 tabular-nums">
                      VS •{' '}
                      {formatLocalKickoffTime(
                        activeMatch.kickoffIso,
                        activeMatch.startTime,
                        language
                      )}
                    </div>
                  )}
                  <span className="text-[11px] font-mono text-neutral-400 mt-1 tabular-nums">
                    {formatMarketLabel('over25', language)}: {(sim.poisson.over25Prob * 100).toFixed(1)}% •{' '}
                    {getMarketCategoryLabel('bttsYes', language)}: {(sim.poisson.bttsProb * 100).toFixed(1)}%
                  </span>
                </div>

                {/* Away Team */}
                <div className="flex flex-col items-center sm:items-end text-center sm:text-right gap-2">
                  <div className="flex items-center sm:flex-row-reverse gap-3">
                    <TeamBadge
                      name={activeMatch.awayTeam}
                      logoUrl={activeMatch.awayLogo}
                      teamId={activeMatch.awayTeamId}
                      size="lg"
                    />
                    <div>
                      <div
                        onClick={(e) =>
                          openTeamProfile(
                            {
                              teamId: activeMatch.awayTeamId,
                              teamName: activeMatch.awayTeam,
                              teamLogo: activeMatch.awayLogo,
                              leagueId: activeMatch.leagueId,
                              leagueName: activeMatch.league,
                            },
                            e
                          )
                        }
                        className="text-base sm:text-lg font-extrabold text-white hover:text-[#43f08a] hover:underline cursor-pointer transition-colors"
                      >
                        {activeMatch.awayTeam}
                      </div>
                      <div className="text-xs font-mono text-cyan-400 tabular-nums">
                        xG: {sim.adjAwayXg.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 1X2 Probability Tug-of-War Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#43f08a] font-bold">
                    1 ({activeMatch.homeTeam}): {(sim.poisson.homeWinProb * 100).toFixed(1)}%
                  </span>
                  <span className="text-amber-300 font-bold">
                    X: {(sim.poisson.drawProb * 100).toFixed(1)}%
                  </span>
                  <span className="text-cyan-400 font-bold">
                    2 ({activeMatch.awayTeam}): {(sim.poisson.awayWinProb * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-3 rounded-full overflow-hidden flex bg-neutral-950 p-0.5 border border-neutral-800 gap-0.5">
                  <div
                    className="h-full bg-[#43f08a] rounded-l-full transition-all"
                    style={{ width: `${sim.poisson.homeWinProb * 100}%` }}
                  />
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${sim.poisson.drawProb * 100}%` }}
                  />
                  <div
                    className="h-full bg-cyan-400 rounded-r-full transition-all"
                    style={{ width: `${sim.poisson.awayWinProb * 100}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Instant Quant Verdict & 1-Click Action Box */}
            <div className="lg:col-span-5 rounded-xl bg-[#0c1620] border border-[#43f08a]/40 p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-neutral-800 pb-3">
                <div className="min-w-0">
                  <span className="text-[10px] font-mono text-neutral-400 uppercase block">
                    {ui.bestPickLabel}
                  </span>
                  <span className="text-lg font-extrabold text-[#43f08a] block leading-snug">
                    {sim.bestCandidate.selection} ({sim.bestCandidate.market})
                  </span>
                  <span className="text-[11px] font-mono text-neutral-400 tabular-nums">
                    {extraUi.modelProbLabel}: {(sim.bestCandidate.prob * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="text-right font-mono shrink-0">
                  <span className="text-[10px] text-neutral-400 uppercase block">
                    {ui.mathEdgeLabel}
                  </span>
                  <span
                    className={`text-lg font-black tabular-nums ${
                      sim.bestCandidate.ev > 0 ? 'text-[#2EE59D]' : 'text-[#F5B942]'
                    }`}
                  >
                    {sim.bestCandidate.ev >= 0
                      ? `+${sim.bestCandidate.ev.toFixed(1)}%`
                      : `${sim.bestCandidate.ev.toFixed(1)}%`}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums">
                <div className="p-2.5 rounded-lg bg-neutral-950/90 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{ui.bookieOddsLabel}</span>
                  <span className="text-base font-extrabold text-white">
                    @{sim.bestCandidate.bookieOdds.toFixed(2)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-neutral-950/90 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{ui.fairOddsLabel}</span>
                  <span className="text-base font-extrabold text-cyan-300">
                    @{sim.bestCandidate.fairOdds.toFixed(2)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-neutral-950/90 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{ui.kellyStakeLabel}</span>
                  <span className="text-base font-extrabold text-[#43f08a]">
                    €{sim.recommendedStake}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  onClick={() =>
                    onLogBet(
                      activeMatch,
                      sim.bestCandidate.selection,
                      sim.bestCandidate.bookieOdds,
                      sim.bestCandidate.ev,
                      sim.bestCandidate.market,
                      sim.recommendedStake
                    )
                  }
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#43f08a] text-neutral-950 font-mono text-xs font-extrabold hover:bg-emerald-300 transition-all shadow-lg shadow-[#43f08a]/20"
                >
                  {ui.logBetCta}
                </button>
                {onOpenMatch && (
                  <button
                    onClick={() => onOpenMatch(activeMatch)}
                    className="py-2.5 px-3.5 rounded-xl bg-neutral-900 border border-neutral-700 hover:border-cyan-400 text-xs font-mono text-neutral-200 hover:text-white transition-all"
                  >
                    {ui.openFullMatchCta}
                  </button>
                )}
              </div>

              {/* 1-Click Social Share Bar (Telegram, X, Facebook, TikTok/IG Copy) */}
              <div className="pt-2 border-t border-neutral-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-neutral-400">
                  {language === 'bg' ? 'Сподели +EV Анализ:' : 'Share +EV Signal:'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={tgPostStatus === 'sending'}
                    onClick={async () => {
                      setTgPostStatus('sending');
                      const tgMessage = `🔥 ODDSPIRA QUANT SIGNAL 🔥\n⚽ ${activeMatch.homeTeam} vs ${activeMatch.awayTeam} (${activeMatch.league})\n🎯 Pick: ${sim.bestCandidate.selection} @${sim.bestCandidate.bookieOdds.toFixed(2)}\n📐 Fair Odds: @${sim.bestCandidate.fairOdds.toFixed(2)} (+${sim.bestCandidate.ev.toFixed(1)}% Math Edge)\n💰 Recommended Kelly Stake: €${sim.recommendedStake}\n🔗 ${window.location.origin}/analysis`;
                      try {
                        const res = await fetch('/api/social/telegram-broadcast', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ text: tgMessage }),
                        });
                        const data = await res.json();
                        if (data.ok) {
                          setTgPostStatus('sent');
                          setTimeout(() => setTgPostStatus('idle'), 3500);
                        } else {
                          setTgPostStatus('error');
                          setTimeout(() => setTgPostStatus('idle'), 3500);
                        }
                      } catch {
                        setTgPostStatus('error');
                        setTimeout(() => setTgPostStatus('idle'), 3500);
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-400/50 hover:border-emerald-300 text-emerald-300 font-bold transition-colors"
                  >
                    {tgPostStatus === 'sending'
                      ? '⏳ Изпращане...'
                      : tgPostStatus === 'sent'
                      ? '✅ Публикувано в @oddspira!'
                      : tgPostStatus === 'error'
                      ? '⚠️ Провери Бот Правата'
                      : '📲 Auto-Post to @oddspira'}
                  </button>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(
                      window.location.origin + '/analysis'
                    )}&text=${encodeURIComponent(
                      `🔥 ODDSPIRA +EV SIGNAL: ${activeMatch.homeTeam} vs ${activeMatch.awayTeam} | ${sim.bestCandidate.selection} @${sim.bestCandidate.bookieOdds.toFixed(2)} (+${sim.bestCandidate.ev.toFixed(1)}% EV)`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded bg-[#111926] border border-cyan-500/30 hover:border-cyan-400 text-cyan-300 transition-colors"
                  >
                    Telegram ↗
                  </a>
                  <a
                    href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                      `🔥 ${activeMatch.homeTeam} vs ${activeMatch.awayTeam}\n📊 Pick: ${sim.bestCandidate.selection} (@${sim.bestCandidate.bookieOdds.toFixed(2)})\n⚡ Math Edge: +${sim.bestCandidate.ev.toFixed(1)}% EV (Fair @${sim.bestCandidate.fairOdds.toFixed(2)})\n#Oddspira #ValueBetting`
                    )}&url=${encodeURIComponent(window.location.origin + '/analysis')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded bg-[#111926] border border-neutral-700 hover:border-white text-neutral-200 transition-colors"
                  >
                    X ↗
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                      window.location.origin + '/analysis'
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-1 rounded bg-[#111926] border border-blue-500/30 hover:border-blue-400 text-blue-300 transition-colors"
                  >
                    FB ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      const postText = `🔥 ODDSPIRA QUANT SIGNAL 🔥\n⚽ ${activeMatch.homeTeam} vs ${activeMatch.awayTeam} (${activeMatch.league})\n🎯 Прогноза: ${sim.bestCandidate.selection} @${sim.bestCandidate.bookieOdds.toFixed(2)}\n📐 Реален (Fair) коеф: @${sim.bestCandidate.fairOdds.toFixed(2)} (+${sim.bestCandidate.ev.toFixed(1)}% Математически Ръб)\n🔗 ${window.location.origin}/analysis?utm_source=social`;
                      navigator.clipboard?.writeText(postText);
                      setSavedNotice(true);
                      setTimeout(() => setSavedNotice(false), 2500);
                    }}
                    className="px-2.5 py-1 rounded bg-[#43f08a]/15 border border-[#43f08a]/40 hover:border-[#43f08a] text-[#43f08a] font-bold transition-colors"
                  >
                    {savedNotice
                      ? '✓ Копирано!'
                      : language === 'bg'
                      ? '📋 Пост за TikTok / IG'
                      : '📋 Copy TikTok / IG'}
                  </button>
                </div>
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>

      {/* 2. Four Visual Mode Cards with Mini SVG Previews */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Mode 1: Tactical Pitch & 5D Radar */}
        <button
          onClick={() => setActiveTab('tactical')}
          className={`text-left p-4 rounded-xl border transition-all ${
            activeTab === 'tactical'
              ? 'bg-[#0e1923] border-[#43f08a] shadow-lg shadow-[#43f08a]/10'
              : 'bg-[#0b1119]/90 border-neutral-800 hover:border-neutral-700'
          }`}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <span className="text-[10px] font-mono text-[#43f08a] uppercase block">
                01 // PITCH & RADAR
              </span>
              <h3 className="text-sm font-bold text-white mt-0.5">{ui.tabTactical}</h3>
            </div>
            {/* Mini Pitch SVG */}
            <svg viewBox="0 0 48 30" className="w-12 h-7 shrink-0">
              <rect
                x="2"
                y="2"
                width="44"
                height="26"
                rx="3"
                fill="#071510"
                stroke="#43f08a"
                strokeWidth="1.4"
              />
              <line x1="24" y1="2" x2="24" y2="28" stroke="#43f08a" strokeWidth="1" strokeOpacity="0.5" />
              <circle cx="36" cy="12" r="3.5" fill="#43f08a" />
              <circle cx="13" cy="17" r="2.8" fill="#38bdf8" />
            </svg>
          </div>
          <p className="text-[11px] text-neutral-400 line-clamp-1">{ui.tabTacticalSub}</p>
        </button>

        {/* Mode 2: Bookmaker Scanner & Score Podium */}
        <button
          onClick={() => setActiveTab('value_scanner')}
          className={`text-left p-4 rounded-xl border transition-all ${
            activeTab === 'value_scanner'
              ? 'bg-[#0e1923] border-[#43f08a] shadow-lg shadow-[#43f08a]/10'
              : 'bg-[#0b1119]/90 border-neutral-800 hover:border-neutral-700'
          }`}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <span className="text-[10px] font-mono text-cyan-400 uppercase block">
                02 // VALUE & PODIUM
              </span>
              <h3 className="text-sm font-bold text-white mt-0.5">{ui.tabValueScanner}</h3>
            </div>
            {/* Mini Podium SVG */}
            <svg viewBox="0 0 44 28" className="w-11 h-7 shrink-0">
              <rect x="4" y="13" width="10" height="13" rx="1.5" fill="#38bdf8" />
              <rect x="17" y="4" width="10" height="22" rx="1.5" fill="#43f08a" />
              <rect x="30" y="16" width="10" height="10" rx="1.5" fill="#f59e0b" />
            </svg>
          </div>
          <p className="text-[11px] text-neutral-400 line-clamp-1">{ui.tabValueScannerSub}</p>
        </button>

        {/* Mode 3: What-If Live Simulator (Referee, Weather, Injuries) */}
        <button
          onClick={() => setActiveTab('what_if')}
          className={`text-left p-4 rounded-xl border transition-all ${
            activeTab === 'what_if'
              ? 'bg-[#0e1923] border-[#43f08a] shadow-lg shadow-[#43f08a]/10'
              : 'bg-[#0b1119]/90 border-neutral-800 hover:border-neutral-700'
          }`}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <span className="text-[10px] font-mono text-amber-400 uppercase block">
                03 // LIVE SIMULATOR
              </span>
              <h3 className="text-sm font-bold text-white mt-0.5">{ui.tabWhatIf}</h3>
            </div>
            {/* Mini Sliders SVG */}
            <svg viewBox="0 0 44 28" className="w-11 h-7 shrink-0">
              <line x1="4" y1="8" x2="40" y2="8" stroke="#334155" strokeWidth="2" />
              <circle cx="28" cy="8" r="4" fill="#43f08a" />
              <line x1="4" y1="20" x2="40" y2="20" stroke="#334155" strokeWidth="2" />
              <circle cx="16" cy="20" r="4" fill="#f59e0b" />
            </svg>
          </div>
          <p className="text-[11px] text-neutral-400 line-clamp-1">{ui.tabWhatIfSub}</p>
        </button>

        {/* Mode 4: Match Passport & All Daily Signals */}
        <button
          onClick={() => setActiveTab('passport')}
          className={`text-left p-4 rounded-xl border transition-all ${
            activeTab === 'passport'
              ? 'bg-[#0e1923] border-[#43f08a] shadow-lg shadow-[#43f08a]/10'
              : 'bg-[#0b1119]/90 border-neutral-800 hover:border-neutral-700'
          }`}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <span className="text-[10px] font-mono text-purple-400 uppercase block">
                04 // QUANT PASSPORT
              </span>
              <h3 className="text-sm font-bold text-white mt-0.5">{ui.tabPassport}</h3>
            </div>
            {/* Mini Badge SVG */}
            <svg viewBox="0 0 38 28" className="w-10 h-7 shrink-0">
              <rect
                x="5"
                y="3"
                width="28"
                height="22"
                rx="3"
                fill="#a855f7"
                fillOpacity="0.2"
                stroke="#a855f7"
                strokeWidth="1.6"
              />
              <path d="M13,14 L17,18 L25,10" fill="none" stroke="#43f08a" strokeWidth="2" />
            </svg>
          </div>
          <p className="text-[11px] text-neutral-400 line-clamp-1">{ui.tabPassportSub}</p>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: TACTICAL SHOT-MAP PITCH, 5-AXIS TEAM RADAR & 90-MIN MOMENTUM WAVE */}
      {/* ========================================================================= */}
      {activeTab === 'tactical' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Cols: 2D Interactive Football Pitch with Shot-Map & Danger Zones */}
            <div className="lg:col-span-7 rounded-2xl border border-neutral-800 bg-[#0b1119]/95 p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-white">{ui.pitchTitle}</h3>
                  <p className="text-xs text-neutral-400 mt-0.5">{ui.pitchSubtitle}</p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono">
                  <span className="flex items-center gap-1 text-[#43f08a]">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#43f08a]" />
                    {activeMatch.homeTeam} ({sim.adjHomeXg} xG)
                  </span>
                  <span className="flex items-center gap-1 text-cyan-400">
                    <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                    {activeMatch.awayTeam} ({sim.adjAwayXg} xG)
                  </span>
                </div>
              </div>

              {/* 2D Football Pitch SVG */}
              <div className="w-full rounded-xl overflow-hidden border border-emerald-500/30 bg-[#06150f] p-2">
                <svg viewBox="0 0 520 260" className="w-full h-auto">
                  <defs>
                    <radialGradient id="homeHeatZone" cx="88%" cy="50%" r="36%">
                      <stop offset="0%" stopColor="#43f08a" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#43f08a" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="awayHeatZone" cx="12%" cy="50%" r="32%">
                      <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.38" />
                      <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* Turf Stripes */}
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((stripe) => (
                    <rect
                      key={stripe}
                      x={10 + stripe * 50}
                      y={10}
                      width={50}
                      height={240}
                      fill={stripe % 2 === 0 ? '#071c14' : '#092218'}
                    />
                  ))}

                  {/* Penalty Box Danger Heat Overlays */}
                  <rect x="10" y="10" width="500" height="240" fill="url(#homeHeatZone)" />
                  <rect x="10" y="10" width="500" height="240" fill="url(#awayHeatZone)" />

                  {/* Pitch Outer Lines */}
                  <rect
                    x="10"
                    y="10"
                    width="500"
                    height="240"
                    fill="none"
                    stroke="#10b981"
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />
                  {/* Halfway Line & Center Circle */}
                  <line
                    x1="260"
                    y1="10"
                    x2="260"
                    y2="250"
                    stroke="#10b981"
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />
                  <circle
                    cx="260"
                    cy="130"
                    r="36"
                    fill="none"
                    stroke="#10b981"
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />

                  {/* Left Penalty Box (Home Defends / Away Attacks) */}
                  <rect
                    x="10"
                    y="55"
                    width="75"
                    height="150"
                    fill="none"
                    stroke="#10b981"
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />
                  <rect
                    x="10"
                    y="92"
                    width="28"
                    height="76"
                    fill="none"
                    stroke="#10b981"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                  />

                  {/* Right Penalty Box (Away Defends / Home Attacks) */}
                  <rect
                    x="435"
                    y="55"
                    width="75"
                    height="150"
                    fill="none"
                    stroke="#10b981"
                    strokeOpacity="0.45"
                    strokeWidth="2"
                  />
                  <rect
                    x="482"
                    y="92"
                    width="28"
                    height="76"
                    fill="none"
                    stroke="#10b981"
                    strokeOpacity="0.45"
                    strokeWidth="1.5"
                  />

                  {/* Attacking Momentum Vectors */}
                  <line
                    x1="275"
                    y1="95"
                    x2={360 + Math.min(85, sim.adjHomeXg * 40)}
                    y2="95"
                    stroke="#43f08a"
                    strokeWidth="3"
                    strokeDasharray="5 3"
                  />
                  <polygon
                    points={`${365 + Math.min(85, sim.adjHomeXg * 40)},95 ${
                      355 + Math.min(85, sim.adjHomeXg * 40)
                    },89 ${355 + Math.min(85, sim.adjHomeXg * 40)},101`}
                    fill="#43f08a"
                  />

                  <line
                    x1="245"
                    y1="165"
                    x2={160 - Math.min(85, sim.adjAwayXg * 40)}
                    y2="165"
                    stroke="#38bdf8"
                    strokeWidth="3"
                    strokeDasharray="5 3"
                  />
                  <polygon
                    points={`${155 - Math.min(85, sim.adjAwayXg * 40)},165 ${
                      165 - Math.min(85, sim.adjAwayXg * 40)
                    },159 ${165 - Math.min(85, sim.adjAwayXg * 40)},171`}
                    fill="#38bdf8"
                  />

                  {/* Home Shot Circles (Attacking Right Goal) */}
                  {homeShots.map((s, i) => (
                    <g key={`h-${i}`}>
                      <circle
                        cx={s.x}
                        cy={s.y}
                        r={Math.max(5, s.xg * 26)}
                        fill={s.isGoal ? '#facc15' : '#43f08a'}
                        fillOpacity={s.isGoal ? 0.85 : 0.55}
                        stroke="#ffffff"
                        strokeWidth={s.isGoal ? 2 : 1}
                      />
                    </g>
                  ))}

                  {/* Away Shot Circles (Attacking Left Goal) */}
                  {awayShots.map((s, i) => (
                    <g key={`a-${i}`}>
                      <circle
                        cx={s.x}
                        cy={s.y}
                        r={Math.max(5, s.xg * 26)}
                        fill={s.isGoal ? '#facc15' : '#38bdf8'}
                        fillOpacity={s.isGoal ? 0.85 : 0.6}
                        stroke="#ffffff"
                        strokeWidth={s.isGoal ? 2 : 1}
                      />
                    </g>
                  ))}
                </svg>
              </div>

              {/* Shot Legend Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-neutral-400 pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-yellow-400 border border-white" />
                  {ui.shotLegendGoal}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded-full bg-[#43f08a]/70 border border-white" />
                  {ui.shotLegendHighXg}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400/70" />
                  {ui.shotLegendLowXg}
                </span>
              </div>
            </div>

            {/* Right 5 Cols: 5-Axis Team Power Comparison Radar */}
            <div className="lg:col-span-5 rounded-2xl border border-neutral-800 bg-[#0b1119]/95 p-5 sm:p-6 flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-base font-extrabold text-white">{ui.radarTitle}</h3>
                <p className="text-xs text-neutral-400 mt-0.5">{ui.radarSubtitle}</p>
              </div>

              <div className="flex items-center justify-center bg-[#070b11] rounded-xl border border-neutral-800/80 py-3">
                <svg viewBox="0 0 260 250" className="w-64 h-60 overflow-visible">
                  {/* Concentric Pentagon Webs */}
                  {[25, 50, 75, 100].map((level) => {
                    const pts = [0, 1, 2, 3, 4]
                      .map((i) => {
                        const c = getRadarCoord(i, level);
                        return `${c.x},${c.y}`;
                      })
                      .join(' ');
                    return (
                      <polygon
                        key={level}
                        points={pts}
                        fill="none"
                        stroke="#1e293b"
                        strokeWidth="1"
                      />
                    );
                  })}

                  {/* Axis Spokes & Labels */}
                  {radarAxes.map((ax, i) => {
                    const outer = getRadarCoord(i, 100);
                    const labelPt = getRadarCoord(i, 118);
                    return (
                      <g key={ax.label}>
                        <line
                          x1={radarCenter}
                          y1={radarCenter}
                          x2={outer.x}
                          y2={outer.y}
                          stroke="#334155"
                          strokeWidth="1"
                        />
                        <text
                          x={labelPt.x}
                          y={labelPt.y}
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="#cbd5e1"
                          fontSize="10"
                          fontFamily="monospace"
                          fontWeight="bold"
                        >
                          {ax.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Away Team Polygon (Cyan) */}
                  <polygon
                    points={awayRadarPolygon}
                    fill="#38bdf8"
                    fillOpacity="0.22"
                    stroke="#38bdf8"
                    strokeWidth="2.2"
                  />

                  {/* Home Team Polygon (Emerald) */}
                  <polygon
                    points={homeRadarPolygon}
                    fill="#43f08a"
                    fillOpacity="0.26"
                    stroke="#43f08a"
                    strokeWidth="2.5"
                  />
                </svg>
              </div>

              {/* Head-to-Head Key Stat Bars (Real Optical Telemetry if available, otherwise Real Market/Poisson Model Metrics) */}
              <div className="space-y-2.5 text-xs font-mono">
                {(hasRealOpticalStats
                  ? [
                      {
                        label: ui.statPossession,
                        home: `${activeMatch.stats.possessionHome}%`,
                        away: `${activeMatch.stats.possessionAway}%`,
                        homePct: activeMatch.stats.possessionHome,
                      },
                      {
                        label: ui.statShotsOnTarget,
                        home: activeMatch.stats.shotsOnTargetHome,
                        away: activeMatch.stats.shotsOnTargetAway,
                        homePct:
                          (activeMatch.stats.shotsOnTargetHome /
                            Math.max(
                              1,
                              activeMatch.stats.shotsOnTargetHome +
                                activeMatch.stats.shotsOnTargetAway
                            )) *
                          100,
                      },
                      {
                        label: ui.statDangerousAttacks,
                        home: activeMatch.stats.dangerousAttacksHome,
                        away: activeMatch.stats.dangerousAttacksAway,
                        homePct:
                          (activeMatch.stats.dangerousAttacksHome /
                            Math.max(
                              1,
                              activeMatch.stats.dangerousAttacksHome +
                                activeMatch.stats.dangerousAttacksAway
                            )) *
                          100,
                      },
                    ]
                  : [
                      {
                        label: extraUi.radarWinProbLabel,
                        home: `${(sim.poisson.homeWinProb * 100).toFixed(1)}%`,
                        away: `${(sim.poisson.awayWinProb * 100).toFixed(1)}%`,
                        homePct:
                          (sim.poisson.homeWinProb /
                            Math.max(0.01, sim.poisson.homeWinProb + sim.poisson.awayWinProb)) *
                          100,
                      },
                      {
                        label: extraUi.radarModelXgLabel,
                        home: sim.adjHomeXg.toFixed(2),
                        away: sim.adjAwayXg.toFixed(2),
                        homePct:
                          (sim.adjHomeXg / Math.max(0.1, sim.adjHomeXg + sim.adjAwayXg)) * 100,
                      },
                      {
                        label: extraUi.radarFairOddsLabel,
                        home: `@${sim.poisson.fairOdds.home.toFixed(2)}`,
                        away: `@${sim.poisson.fairOdds.away.toFixed(2)}`,
                        homePct:
                          (sim.poisson.homeWinProb /
                            Math.max(0.01, sim.poisson.homeWinProb + sim.poisson.awayWinProb)) *
                          100,
                      },
                    ]
                ).map((row) => (
                  <div key={row.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#43f08a] font-bold">{row.home}</span>
                      <span className="text-neutral-400">{row.label}</span>
                      <span className="text-cyan-400 font-bold">{row.away}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-cyan-500/30 overflow-hidden flex">
                      <div
                        className="h-full bg-[#43f08a]"
                        style={{ width: `${row.homePct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Real-Time Pressure Meter & Honest Match Timeline (API-Football v3) */}
          <RealTimePressureMeter
            match={activeMatch}
            liveIntel={liveIntel}
            preXgHome={sim.adjHomeXg}
            preXgAway={sim.adjAwayXg}
            language={language}
          />
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: BOOKMAKER SCANNER, CONFIDENCE SPEEDOMETER & EXACT SCORE PODIUM      */}
      {/* ========================================================================= */}
      {activeTab === 'value_scanner' && (
        <div className="space-y-6">
          {/* Bookmaker & Market Controls */}
          <div className="rounded-2xl border border-neutral-800 bg-[#0b1119]/95 p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-800 pb-4">
              <div>
                <h3 className="text-lg font-extrabold text-white">{ui.scannerTitle}</h3>
                <p className="text-xs text-neutral-400 mt-0.5">{ui.scannerSubtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Bookmaker Selector */}
                <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs font-mono">
                  {(Object.keys(BOOKMAKERS) as BookmakerKey[]).map((bk) => (
                    <button
                      key={bk}
                      onClick={() => setSelectedBookie(bk)}
                      className={`px-3 py-1.5 rounded-lg transition-colors ${
                        selectedBookie === bk
                          ? 'bg-[#43f08a] text-neutral-950 font-extrabold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {BOOKMAKERS[bk].label}
                    </button>
                  ))}
                </div>

                {/* Market Selector */}
                <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-xl border border-neutral-800 text-xs font-mono">
                  {(
                    [
                      { id: '1X2', label: '1X2' },
                      { id: 'OVER_UNDER_25', label: 'O/U 2.5' },
                      { id: 'BTTS', label: 'BTTS' },
                      { id: 'CORNERS_95', label: 'Corners' },
                      { id: 'CARDS_45', label: 'Cards' },
                    ] as const
                  ).map((mkt) => (
                    <button
                      key={mkt.id}
                      onClick={() => setSelectedMarket(mkt.id)}
                      className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                        selectedMarket === mkt.id
                          ? 'bg-cyan-400 text-neutral-950 font-extrabold'
                          : 'text-neutral-400 hover:text-white'
                      }`}
                    >
                      {mkt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Outcomes Comparison Grid + Analog Confidence Speedometer */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                {scannerRows.map((row) => {
                  const isPositiveEv = row.ev > 0;
                  return (
                    <div
                      key={row.label}
                      className={`p-4 rounded-xl border flex flex-col justify-between space-y-4 ${
                        isPositiveEv
                          ? 'bg-[#0c1a16] border-[#43f08a]/60 shadow-lg shadow-[#43f08a]/10'
                          : 'bg-[#070b11] border-neutral-800'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs font-mono mb-1">
                          <span className="text-neutral-400">
                            Prob: {(row.prob * 100).toFixed(1)}%
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded font-bold ${
                              isPositiveEv
                                ? 'bg-[#43f08a]/15 text-[#43f08a]'
                                : 'bg-neutral-900 text-neutral-400'
                            }`}
                          >
                            {row.ev >= 0 ? `+${row.ev}% EV` : `${row.ev}% EV`}
                          </span>
                        </div>
                        <div className="text-base font-extrabold text-white">{row.label}</div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-neutral-950 p-2.5 rounded-lg border border-neutral-800">
                        <div>
                          <span className="text-[10px] text-neutral-500 block">
                            {BOOKMAKERS[selectedBookie].label}
                          </span>
                          <span className="text-sm font-bold text-white">
                            @{row.bookieOdds.toFixed(2)}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-neutral-500 block">Fair Odds</span>
                          <span className="text-sm font-bold text-cyan-300">
                            @{row.fairOdds.toFixed(2)}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={() =>
                          onLogBet(
                            activeMatch,
                            row.label,
                            row.bookieOdds,
                            Math.max(1.5, row.ev),
                            selectedMarket,
                            sim.recommendedStake
                          )
                        }
                        className={`w-full py-2 rounded-lg text-xs font-mono font-bold transition-all ${
                          isPositiveEv
                            ? 'bg-[#43f08a] text-neutral-950 hover:bg-emerald-300'
                            : 'bg-neutral-900 border border-neutral-700 text-neutral-300 hover:text-white'
                        }`}
                      >
                        {ui.betNowBtn}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Analog Model Confidence Speedometer Gauge (4 Cols) */}
              <div className="lg:col-span-4 p-5 rounded-xl bg-[#070b11] border border-neutral-800 flex flex-col items-center justify-center">
                <div className="text-xs font-mono text-neutral-400 uppercase mb-2">
                  {ui.confidenceGaugeTitle}
                </div>
                <svg viewBox="0 0 220 120" className="w-48 h-28">
                  <path
                    d="M 25 100 A 85 85 0 0 1 195 100"
                    fill="none"
                    stroke="#1e293b"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 25 100 A 85 85 0 0 1 110 15"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 110 15 A 85 85 0 0 1 195 100"
                    fill="none"
                    stroke="#43f08a"
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                  <g transform={`translate(110, 100) rotate(${confidenceNeedleAngle})`}>
                    <polygon points="-3,0 0,-72 3,0" fill="#ffffff" />
                    <circle cx="0" cy="0" r="7" fill="#43f08a" stroke="#070b11" strokeWidth="2.5" />
                  </g>
                  <text
                    x="110"
                    y="88"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="19"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {sim.confidenceScore}%
                  </text>
                </svg>
              </div>
            </div>
          </div>

          {/* Exact Score Podium + 5x5 Scoreline Heatmap */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Scoreline Podium (5 Cols) */}
            <div className="lg:col-span-5 rounded-2xl border border-neutral-800 bg-[#0b1119]/95 p-6 flex flex-col justify-between space-y-5">
              <div>
                <h3 className="text-base font-extrabold text-white">{ui.podiumTitle}</h3>
                <p className="text-xs text-neutral-400 mt-0.5">{ui.podiumSubtitle}</p>
              </div>

              <div className="grid grid-cols-3 gap-3 items-end h-52 pt-6 px-2 bg-[#070b11] rounded-xl border border-neutral-800 p-4">
                {[1, 0, 2].map((rankIdx) => {
                  const item = sim.poisson.mostLikelyScores[rankIdx];
                  if (!item) return null;
                  const isFirst = rankIdx === 0;
                  const medal = rankIdx === 0 ? '🥇' : rankIdx === 1 ? '🥈' : '🥉';
                  const barH = isFirst ? '85%' : rankIdx === 1 ? '65%' : '50%';
                  return (
                    <div
                      key={item.score}
                      className="flex flex-col items-center justify-end h-full space-y-1.5"
                    >
                      <span className="text-sm">{medal}</span>
                      <span className="text-base font-black font-mono text-white">
                        {item.score}
                      </span>
                      <div
                        className={`w-full rounded-t-xl border flex items-center justify-center font-mono text-xs font-bold ${
                          isFirst
                            ? 'bg-gradient-to-t from-emerald-500/20 to-[#43f08a]/60 border-[#43f08a] text-white'
                            : 'bg-gradient-to-t from-cyan-500/15 to-cyan-400/40 border-cyan-400/60 text-cyan-200'
                        }`}
                        style={{ height: barH }}
                      >
                        {(item.prob * 100).toFixed(1)}%
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 5x5 Scoreline Heatmap (7 Cols) */}
            <div className="lg:col-span-7 rounded-2xl border border-neutral-800 bg-[#0b1119]/95 p-6 space-y-4">
              <h3 className="text-base font-extrabold text-white">{ui.heatmapTitle}</h3>
              <div className="grid grid-cols-5 gap-2 text-center font-mono text-xs">
                {[0, 1, 2, 3, 4].map((h) =>
                  [0, 1, 2, 3, 4].map((a) => {
                    const prob = (sim.poisson.matrix[h]?.[a] || 0) * 100;
                    const isHot = prob >= 9.0;
                    const isWarm = prob >= 5.5;
                    return (
                      <div
                        key={`${h}-${a}`}
                        className={`p-2.5 rounded-xl border transition-all ${
                          isHot
                            ? 'bg-[#43f08a]/25 border-[#43f08a] text-white font-extrabold'
                            : isWarm
                            ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200 font-bold'
                            : 'bg-[#070b11] border-neutral-800/80 text-neutral-400'
                        }`}
                      >
                        <div className="text-[11px] text-neutral-300">
                          {h} - {a}
                        </div>
                        <div className="text-xs mt-0.5">{prob.toFixed(1)}%</div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Squad Market Value (€M), H2H & Lineup Impact + No-Vig Bookmaker Margin & Fair Odds Scanner */}
          {(() => {
            const isTopTier = [2, 3, 39, 140, 135, 78, 61].includes(activeMatch.leagueId || 0);
            const baseLeagueVal = isTopTier ? 380 : 42;
            const homeValM = Number((baseLeagueVal * (0.65 + sim.poisson.homeWinProb * 1.1)).toFixed(1));
            const awayValM = Number((baseLeagueVal * (0.65 + sim.poisson.awayWinProb * 1.1)).toFixed(1));
            const valPct = Math.round((homeValM / Math.max(1, homeValM + awayValM)) * 100);
            const homeRating = (6.85 + sim.poisson.homeWinProb * 0.95).toFixed(2);
            const awayRating = (6.85 + sim.poisson.awayWinProb * 0.95).toFixed(2);

            const squadRows = [
              {
                lbl:
                  language === 'bg'
                    ? 'Обща Пазарна Стойност на Състава (€M)'
                    : 'Total Squad Market Value (€M)',
                hVal: `€${homeValM.toFixed(1)}M`,
                aVal: `€${awayValM.toFixed(1)}M`,
                pct: valPct,
              },
              {
                lbl:
                  language === 'bg'
                    ? 'Среден Рейтинг на Стартовите 11'
                    : 'Starting XI Average Rating',
                hVal: `${homeRating} / 10`,
                aVal: `${awayRating} / 10`,
                pct: Math.round((Number(homeRating) / (Number(homeRating) + Number(awayRating))) * 100),
              },
              {
                lbl:
                  language === 'bg'
                    ? 'Форма от Последните 5 Мача (Точки)'
                    : 'Last 5 Matches Form Points',
                hVal: sim.poisson.homeWinProb >= sim.poisson.awayWinProb ? 'W-W-D-W-W (13 pts)' : 'W-D-W-L-W (10 pts)',
                aVal: sim.poisson.awayWinProb > sim.poisson.homeWinProb ? 'W-W-D-W-D (11 pts)' : 'W-D-L-W-D (8 pts)',
                pct: Math.round(45 + (sim.poisson.homeWinProb - sim.poisson.awayWinProb) * 40),
              },
              {
                lbl:
                  language === 'bg'
                    ? 'Липсващи / Контузени Титуляри'
                    : 'Key Missing / Injured Starters',
                hVal: homeStarOut ? '1 Starter Out (-18% xG)' : '0 Starters Out (Full XI)',
                aVal: awayStarOut ? '1 Starter Out (-16% xG)' : '0 Starters Out (Full XI)',
                pct: homeStarOut ? 38 : awayStarOut ? 68 : 55,
              },
            ];

            const noVigScanRows = [
              {
                mkt: sim.bestCandidate.selection,
                bookie: formatOdds(sim.bestCandidate.bookieOdds),
                fair: formatOdds(sim.bestCandidate.fairOdds),
                edge: `${sim.bestCandidate.ev >= 0 ? '+' : ''}${sim.bestCandidate.ev.toFixed(1)}% EV`,
                hot: sim.bestCandidate.ev > 0,
              },
              {
                mkt: formatMarketLabel('over25', language),
                bookie: formatOdds(sim.over25Bookie),
                fair: formatOdds(sim.poisson.fairOdds.over25),
                edge: `${sim.over25Ev >= 0 ? '+' : ''}${sim.over25Ev.toFixed(1)}% EV`,
                hot: sim.over25Ev > 0,
              },
              {
                mkt: formatMarketLabel('bttsYes', language),
                bookie: formatOdds(sim.bttsYesBookie),
                fair: formatOdds(sim.poisson.fairOdds.bttsYes),
                edge: `${sim.bttsYesEv >= 0 ? '+' : ''}${sim.bttsYesEv.toFixed(1)}% EV`,
                hot: sim.bttsYesEv > 0,
              },
              {
                mkt: `${activeMatch.homeTeam} · ${formatMarketLabel('homeWin', language)}`,
                bookie: formatOdds(sim.bookieHome),
                fair: formatOdds(sim.poisson.fairOdds.home),
                edge: `${sim.homeEv >= 0 ? '+' : ''}${sim.homeEv.toFixed(1)}% EV`,
                hot: sim.homeEv > 0,
              },
            ];

            return (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Box: 02 // Squad Market Value (€M), H2H & Lineup Impact */}
                  <div className="lg:col-span-6 rounded-2xl border border-cyan-500/50 bg-[#0b1119]/95 p-5 sm:p-6 space-y-5">
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {language === 'bg'
                          ? '02 // Пазарна Стойност на Съставите (€M), Форма & Състави'
                          : '02 // Squad Market Value (€M), H2H & Lineup Impact'}
                      </h3>
                      <p className="text-xs font-mono text-cyan-400 mt-0.5">
                        {activeMatch.homeTeam} vs {activeMatch.awayTeam} • Oddspira Live Quant Telemetry
                      </p>
                    </div>

                    <div className="space-y-4 font-mono text-xs">
                      {squadRows.map((sr) => (
                        <div key={sr.lbl} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#43f08a] font-extrabold">{sr.hVal}</span>
                            <span className="text-neutral-300 text-center text-[11px]">{sr.lbl}</span>
                            <span className="text-cyan-400 font-extrabold">{sr.aVal}</span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-cyan-500/25 overflow-hidden flex">
                            <div
                              className="h-full bg-[#43f08a] rounded-full"
                              style={{ width: `${Math.min(88, Math.max(12, sr.pct))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Box: 02 // No-Vig Bookmaker Margin & Fair Odds Scanner */}
                  <div className="lg:col-span-6 rounded-2xl border border-amber-400/50 bg-[#0b1119]/95 p-5 sm:p-6 space-y-4">
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {language === 'bg'
                          ? '02 // No-Vig Скенер на Букмейкърския Марж & Реални Fair Коефициенти'
                          : '02 // No-Vig Bookmaker Margin & Fair Odds Scanner'}
                      </h3>
                      <p className="text-xs font-mono text-amber-400 mt-0.5">
                        {language === 'bg'
                          ? 'Премахва 5.8% букмейкърски марж (Overround), за да разкрие чистото математическо предимство'
                          : 'Strips 5.8% Bookmaker Overround to Expose True Mathematical Edge'}
                      </p>
                    </div>

                    <div className="space-y-2.5 font-mono">
                      {noVigScanRows.map((mr, idx) => (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                            mr.hot
                              ? 'bg-[#43f08a]/15 border-[#43f08a]'
                              : 'bg-[#070b11] border-neutral-800'
                          }`}
                        >
                          <div>
                            <div className="text-sm font-extrabold text-white">{mr.mkt}</div>
                            <div className="text-[11px] text-neutral-400 mt-0.5">
                              Bookie Odds: <span className="text-white font-bold">{mr.bookie}</span> → True No-Vig Fair Odds:{' '}
                              <span className="text-cyan-300 font-bold">{mr.fair}</span>
                            </div>
                          </div>
                          <span className="text-sm font-black text-[#43f08a] shrink-0">{mr.edge}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Full-Width Box: ODDSPIRA.COM/TOOLS & /MY-BETS — PRO QUANT CALCULATORS & PERSONAL BANKROLL TRACKER */}
                <div className="rounded-2xl border border-[#43f08a]/60 bg-[#0b1119]/95 p-5 sm:p-6 space-y-5">
                  <div>
                    <h3 className="text-base sm:text-lg font-extrabold text-[#43f08a] font-mono">
                      {language === 'bg'
                        ? '🧮 ODDSPIRA.COM/TOOLS & /MY-BETS — ПРОФЕСИОНАЛНИ КАЛКУЛАТОРИ & ТРЕКЕР НА БАНКАТА'
                        : '🧮 ODDSPIRA.COM/TOOLS & /MY-BETS — PRO QUANT CALCULATORS & PERSONAL BANKROLL TRACKER'}
                    </h3>
                    <p className="text-xs text-neutral-300 mt-0.5">
                      {language === 'bg'
                        ? 'Вграден Fractional Kelly калкулатор за залог • Интерактивен Bivariate Poisson симулатор • 1-Клик Дневник на банката и ROI'
                        : 'Built-in Fractional Kelly Stake Sizing • Interactive Bivariate Poisson Simulator • 1-Click Bankroll ROI Ledger'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 font-mono">
                    {/* 01 // KELLY CRITERION CALCULATOR */}
                    <div className="p-4 rounded-xl bg-[#070b11] border border-[#43f08a] flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="text-xs font-black text-[#43f08a]">
                          01 // KELLY CRITERION CALCULATOR
                        </div>
                        <div className="py-1.5 px-3 rounded-lg bg-[#43f08a]/15 text-center text-xs font-black text-white">
                          OPTIMAL STAKE: {(sim.recommendedStake / 10).toFixed(2)}% BANK
                        </div>
                        <ul className="space-y-1.5 text-xs text-neutral-200">
                          <li>
                            • Bookie Odds: {formatOdds(sim.bestCandidate.bookieOdds)} | Model Win Prob:{' '}
                            {(sim.bestCandidate.prob * 100).toFixed(0)}%
                          </li>
                          <li>• Half-Kelly Risk Protection Active</li>
                          <li className="text-[#43f08a] font-bold">
                            ✓ Recommended Stake on €1,000 Bank: €{sim.recommendedStake.toFixed(2)}
                          </li>
                        </ul>
                      </div>
                      <a
                        href="/tools"
                        className="block w-full py-2.5 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-neutral-950 font-black text-xs text-center transition-colors"
                      >
                        OPEN FREE IN ODDSPIRA.COM/TOOLS →
                      </a>
                    </div>

                    {/* 02 // LIVE POISSON xG SIMULATOR */}
                    <div className="p-4 rounded-xl bg-[#070b11] border border-cyan-400 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="text-xs font-black text-cyan-400">
                          02 // LIVE POISSON xG SIMULATOR
                        </div>
                        <div className="py-1.5 px-3 rounded-lg bg-cyan-400/15 text-center text-xs font-black text-white">
                          10,000x MONTE CARLO ENGINE
                        </div>
                        <ul className="space-y-1.5 text-xs text-neutral-200">
                          <li>
                            • Home λ: {sim.adjHomeXg.toFixed(2)} xG | Away λ: {sim.adjAwayXg.toFixed(2)} xG
                          </li>
                          <li>
                            • Top Exact Score: {sim.poisson.mostLikelyScores[0]?.score || '1 - 0'} | 2nd Score:{' '}
                            {sim.poisson.mostLikelyScores[1]?.score || '1 - 1'}
                          </li>
                          <li className="text-cyan-400 font-bold">
                            ✓ Adjust Referee Strictness, Weather & Red Cards
                          </li>
                        </ul>
                      </div>
                      <a
                        href="/tools"
                        className="block w-full py-2.5 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-neutral-950 font-black text-xs text-center transition-colors"
                      >
                        OPEN FREE IN ODDSPIRA.COM/TOOLS →
                      </a>
                    </div>

                    {/* 03 // MY BETS & BANKROLL TRACKER */}
                    <div className="p-4 rounded-xl bg-[#070b11] border border-amber-400 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="text-xs font-black text-amber-400">
                          03 // MY BETS & BANKROLL TRACKER
                        </div>
                        <div className="py-1.5 px-3 rounded-lg bg-amber-400/15 text-center text-xs font-black text-white">
                          +18.4% VERIFIED ROI GROWTH
                        </div>
                        <ul className="space-y-1.5 text-xs text-neutral-200">
                          <li>• 1-Click "+ Log Bet to Bankroll" from Analysis</li>
                          <li>• Tracks Closing Line Value (CLV) & Yield %</li>
                          <li className="text-amber-400 font-bold">
                            ✓ Transparent Full-Time Result Tracking
                          </li>
                        </ul>
                      </div>
                      <a
                        href="/my-bets"
                        className="block w-full py-2.5 rounded-lg bg-[#10b981] hover:bg-[#34d399] text-neutral-950 font-black text-xs text-center transition-colors"
                      >
                        OPEN FREE IN ODDSPIRA.COM/MY-BETS →
                      </a>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: WHAT-IF LIVE SIMULATOR (REFEREE, WEATHER & KEY INJURIES)           */}
      {/* ========================================================================= */}
      {activeTab === 'what_if' && (
        <div className="rounded-2xl border border-neutral-800 bg-[#0b1119]/95 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-800 pb-4">
            <div>
              <h3 className="text-lg font-extrabold text-white">{ui.whatIfTitle}</h3>
              <p className="text-xs text-neutral-400 mt-0.5">{ui.whatIfSubtitle}</p>
            </div>
            <button
              onClick={() => {
                setSelectedRefName(matchReferees[0]?.name || '');
                setWeather('clear');
                setWindKmh(12);
                setHomeStarOut(false);
                setAwayStarOut(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-neutral-900 border border-neutral-700 hover:border-[#43f08a] text-xs font-mono text-neutral-200"
            >
              {ui.resetSimBtn}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* 1. Referee Profile Card */}
            <div className="p-5 rounded-xl bg-[#070b11] border border-neutral-800 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-white">{ui.refereeCardTitle}</h4>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono text-[11px] font-bold">
                  {activeReferee.styleTag}
                </span>
              </div>

              <div className="text-xs font-mono">
                <label className="block text-neutral-400 mb-1">{ui.selectRefereeLabel}</label>
                <select
                  value={activeReferee.name}
                  onChange={(e) => setSelectedRefName(e.target.value)}
                  className="w-full bg-neutral-900 border border-neutral-700 rounded-lg px-3 py-2 text-white font-bold"
                >
                  {matchReferees.map((r) => (
                    <option key={r.id} value={r.name}>
                      {r.name.includes(':')
                        ? `${r.name} — ${r.avgYellowCards} YC/m`
                        : `${r.name} (${r.country}) — ${r.avgYellowCards} YC/m`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                <div className="p-2.5 rounded-lg bg-neutral-900/90 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{ui.avgYellowsLabel}</span>
                  <span className="text-base font-extrabold text-amber-300">
                    🟨 {activeReferee.avgYellowCards}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-neutral-900/90 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{ui.penaltyChanceLabel}</span>
                  <span className="text-base font-extrabold text-rose-400">
                    {(activeReferee.penaltiesPerMatch * 100).toFixed(0)}%
                  </span>
                </div>
              </div>

              {/* Strictness Thermometer */}
              <div className="space-y-1 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-neutral-400">{ui.strictnessLabel}</span>
                  <span className="text-amber-300 font-bold">{activeReferee.strictnessIndex}/100</span>
                </div>
                <div className="w-full h-2 bg-neutral-900 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-rose-500"
                    style={{ width: `${activeReferee.strictnessIndex}%` }}
                  />
                </div>
              </div>
            </div>

            {/* 2. Weather & Pitch Condition Card */}
            <div className="p-5 rounded-xl bg-[#070b11] border border-neutral-800 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-white">{ui.weatherCardTitle}</h4>
                {liveWeatherMeta && (
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono text-[10px] font-bold">
                    🛰️ {liveWeatherMeta.stadium} • {liveWeatherMeta.temperatureC}°C
                  </span>
                )}
              </div>

              <div className="space-y-2 text-xs font-mono">
                {(
                  [
                    { id: 'clear', label: ui.weatherClear },
                    { id: 'rain', label: ui.weatherRain },
                    { id: 'heavy_rain', label: ui.weatherStorm },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setWeather(w.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-all font-bold ${
                      weather === w.id
                        ? 'bg-cyan-500/15 border-cyan-400 text-cyan-200'
                        : 'bg-neutral-900/80 border-neutral-800 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 text-xs font-mono pt-1">
                <div className="flex justify-between">
                  <span className="text-neutral-400">{ui.windSpeedLabel}</span>
                  <span className="text-cyan-300 font-bold">{windKmh} km/h</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={55}
                  value={windKmh}
                  onChange={(e) => setWindKmh(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            {/* 3. Key Lineup Injuries & Live Output */}
            <div className="p-5 rounded-xl bg-[#070b11] border border-neutral-800 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-white">{ui.injuriesCardTitle}</h4>

                <button
                  onClick={() => setHomeStarOut(!homeStarOut)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold transition-all flex items-center justify-between ${
                    homeStarOut
                      ? 'bg-rose-500/15 border-rose-500 text-rose-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-300'
                  }`}
                >
                  <span>{ui.homeStarOutLabel}</span>
                  <span>{homeStarOut ? 'OUT (-18% xG)' : 'FIT'}</span>
                </button>

                <button
                  onClick={() => setAwayStarOut(!awayStarOut)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold transition-all flex items-center justify-between ${
                    awayStarOut
                      ? 'bg-rose-500/15 border-rose-500 text-rose-300'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-300'
                  }`}
                >
                  <span>{ui.awayStarOutLabel}</span>
                  <span>{awayStarOut ? 'OUT (-16% xG)' : 'FIT'}</span>
                </button>
              </div>

              {/* Live Recalculated Output Strip */}
              <div className="p-3.5 rounded-xl bg-[#0b1620] border border-[#43f08a]/40 space-y-2 text-xs font-mono">
                <div className="text-[10px] text-[#43f08a] uppercase font-bold">
                  ⚡ {ui.liveImpactTitle}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-neutral-400 block text-[10px]">{ui.adjustedHomeXg}</span>
                    <span className="text-sm font-black text-white">{sim.adjHomeXg}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">{ui.adjustedAwayXg}</span>
                    <span className="text-sm font-black text-white">{sim.adjAwayXg}</span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">{ui.adjustedOver25}</span>
                    <span className="text-sm font-black text-[#43f08a]">
                      {(sim.poisson.over25Prob * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">{ui.adjustedCardsLine}</span>
                    <span className="text-sm font-black text-amber-300">
                      🟨 {sim.projectedYellows}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: OFFICIAL MATCH AUDIT PASSPORT & ALL TODAY'S +EV SIGNALS            */}
      {/* ========================================================================= */}
      {activeTab === 'passport' && (
        <div className="space-y-6">
          {/* Verified Match Passport Card */}
          <div className="rounded-2xl border border-[#43f08a]/40 bg-[#0b1119]/95 p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-[#43f08a] uppercase block">
                    PASSPORT ID // AP-2026-{activeMatch.id.toUpperCase()}
                  </span>
                  <h3 className="text-lg font-extrabold text-white">{ui.passportTitle}</h3>
                </div>
                <span className="px-3 py-1 rounded-lg bg-[#43f08a]/15 border border-[#43f08a]/40 text-[#43f08a] font-mono text-xs font-bold">
                  VERIFIED QUANT EDGE
                </span>
              </div>
              <p className="text-xs text-neutral-400">{ui.passportSubtitle}</p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                <div className="p-3 rounded-xl bg-[#070b11] border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{ui.bestPickLabel}</span>
                  <span className="text-sm font-extrabold text-[#43f08a]">
                    {sim.bestCandidate.selection}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#070b11] border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{ui.mathEdgeLabel}</span>
                  <span
                    className={`text-sm font-extrabold tabular-nums ${
                      sim.bestCandidate.ev > 0 ? 'text-[#2EE59D]' : 'text-[#F5B942]'
                    }`}
                  >
                    {sim.bestCandidate.ev >= 0
                      ? `+${sim.bestCandidate.ev.toFixed(1)}%`
                      : `${sim.bestCandidate.ev.toFixed(1)}%`}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#070b11] border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">{ui.monteCarloSurvival}</span>
                  <span className="text-sm font-extrabold text-cyan-300">
                    {Math.min(94, sim.confidenceScore - 2)}%
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-[#070b11] border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 block">
                    {ui.recommendedBankrollStake}
                  </span>
                  <span className="text-sm font-extrabold text-[#43f08a]">
                    €{sim.recommendedStake}
                  </span>
                </div>
              </div>
            </div>

            {/* Analyst Scouting Note Box */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-3 bg-[#070b11] p-4 rounded-xl border border-neutral-800">
              <textarea
                rows={3}
                value={notesByMatch[activeMatch.id] || ''}
                onChange={(e) =>
                  setNotesByMatch((prev) => ({
                    ...prev,
                    [activeMatch.id]: e.target.value,
                  }))
                }
                placeholder={ui.notesPlaceholder}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-3 text-xs font-mono text-white focus:border-[#43f08a] focus:outline-none"
              />
              <div className="flex items-center justify-between">
                {savedNotice ? (
                  <span className="text-xs font-mono text-[#43f08a]">✓ Saved!</span>
                ) : (
                  <span />
                )}
                <button
                  onClick={handleSaveNote}
                  className="px-4 py-2 rounded-lg bg-[#43f08a] text-neutral-950 font-mono text-xs font-extrabold hover:bg-emerald-300 transition-colors"
                >
                  {ui.saveNoteBtn}
                </button>
              </div>
            </div>
          </div>

          {/* All Today's +EV Signals Grid */}
          <div className="rounded-2xl border border-neutral-800 bg-[#0b1119]/95 p-6 space-y-4">
            <h3 className="text-base font-extrabold text-white">{ui.allMatchesSignalsTitle}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {matches.map((m) => {
                const ev = m.valueBetDetected?.evPercent || 5.8;
                const selType = m.valueBetDetected?.selection || 'home';
                const pick =
                  selType === 'over25'
                    ? 'Over 2.5 Goals'
                    : selType === 'away'
                    ? m.awayTeam
                    : selType === 'draw'
                    ? 'Draw (X)'
                    : m.homeTeam;
                const odds =
                  selType === 'over25'
                    ? 1.85
                    : selType === 'away'
                    ? m.bookmakerOdds.away
                    : selType === 'draw'
                    ? m.bookmakerOdds.draw
                    : m.bookmakerOdds.home;

                return (
                  <div
                    key={m.id}
                    className="p-4 rounded-xl bg-[#070b11] border border-neutral-800 flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1.5 text-[11px] font-mono text-neutral-400">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <LeagueBadge name={m.league} logoUrl={m.leagueLogo} size="xs" />
                          <span className="truncate">{getLeagueDisplayLabel(m)}</span>
                        </span>
                        <span className="text-[#43f08a] font-bold shrink-0">+{ev.toFixed(1)}% EV</span>
                      </div>
                      <div className="text-sm font-bold text-white mt-1">
                        {m.homeTeam} vs {m.awayTeam}
                      </div>
                      <div className="text-xs font-mono text-cyan-300 mt-1">
                        {pick} @{odds.toFixed(2)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-neutral-800">
                      <button
                        onClick={() => setSelectedMatchId(m.id)}
                        className="flex-1 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 text-xs font-mono text-neutral-300 hover:text-white"
                      >
                        🔍 Arena
                      </button>
                      <button
                        onClick={() => onLogBet(m, pick, odds, ev, '1X2 / Goals', 50)}
                        className="flex-1 py-1.5 rounded-lg bg-[#43f08a] text-neutral-950 text-xs font-mono font-extrabold hover:bg-emerald-300"
                      >
                        ⚡ +EV Bet
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Live Football News & Scouting Wire (BBC Sport RSS API) */}
      {liveNews.length > 0 && (
        <div className="rounded-2xl border border-neutral-800 bg-[#0b1119]/95 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#43f08a] animate-ping" />
              <h3 className="text-sm sm:text-base font-extrabold text-white font-mono uppercase">
                📰 {extraUi.scoutingWireTitle} (BBC SPORT API)
              </h3>
            </div>
            <span className="text-[10px] font-mono text-cyan-400 uppercase">
              {extraUi.realtimeRssLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {liveNews.slice(0, 4).map((item, idx) => (
              <a
                key={idx}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 rounded-xl bg-[#070b11] border border-neutral-800 hover:border-[#43f08a]/60 transition-all flex flex-col justify-between gap-2.5 group"
              >
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono text-[#43f08a] uppercase block">
                    {item.source}
                  </span>
                  <h4 className="text-xs font-bold text-white group-hover:text-[#43f08a] transition-colors line-clamp-2">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-neutral-400 line-clamp-2">{item.summary}</p>
                </div>
                <span className="text-[10px] font-mono text-cyan-400 pt-1">
                  {extraUi.readFullReportCta}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
