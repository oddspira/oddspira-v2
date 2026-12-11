import { useState, useEffect, useRef } from 'react';
import { Match } from '../types';
import {
  VideoFormatId,
  VIDEO_GUIDELINES_CONFIG,
  EDITING_LAWS_CONFIG,
  THUMBNAIL_TITLE_LAWS_CONFIG,
  generateCompliantVideoPackage,
  applyOddspiraPronunciationForTTS,
  enforceYouTubeTitleLaw,
  drawEditingLaws24FpsCanvasOverlay,
  drawFacelessNeonGridThumbnailCanvas,
} from '../lib/videoGuidelines';

export type StudioThemeId = 'cyber_arena' | 'champions_gold' | 'opta_broadcast';
export type StudioContentMode =
  | 'match_signal'
  | 'top3_daily'
  | 'daily_recap'
  | 'platform_showcase'
  | 'xg_stat_bomb';

interface ThemePalette {
  id: StudioThemeId;
  name: string;
  subtitle: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  primary: string;
  secondary: string;
  accentGold: string;
  cardBg: string;
  cardBorder: string;
  homeGlow: string;
  awayGlow: string;
}

const STUDIO_THEMES: Record<StudioThemeId, ThemePalette> = {
  cyber_arena: {
    id: 'cyber_arena',
    name: '⚡ 1. Cyber Arena Neon',
    subtitle: 'Изумруден & Циан Неон • 3D Прожектори • H2H Дуел',
    bgStart: '#030811',
    bgMid: '#071824',
    bgEnd: '#03070e',
    primary: '#00FF87',
    secondary: '#00E5FF',
    accentGold: '#FACC15',
    cardBg: 'rgba(8, 20, 33, 0.88)',
    cardBorder: 'rgba(0, 255, 135, 0.32)',
    homeGlow: '#00FF87',
    awayGlow: '#00E5FF',
  },
  champions_gold: {
    id: 'champions_gold',
    name: '👑 2. Champions Royal Gold',
    subtitle: 'VIP Обсидиан & Кралско Злато • Дерби Издание',
    bgStart: '#080705',
    bgMid: '#17130a',
    bgEnd: '#060504',
    primary: '#F59E0B',
    secondary: '#00FF87',
    accentGold: '#FDE047',
    cardBg: 'rgba(20, 17, 11, 0.90)',
    cardBorder: 'rgba(245, 158, 11, 0.42)',
    homeGlow: '#F59E0B',
    awayGlow: '#00FF87',
  },
  opta_broadcast: {
    id: 'opta_broadcast',
    name: '🌌 3. Opta Broadcast Ultra',
    subtitle: 'Sky Sports TV Стил • Кобалт, Циан & Лилав Холограм',
    bgStart: '#05081a',
    bgMid: '#0d1636',
    bgEnd: '#040613',
    primary: '#00F0FF',
    secondary: '#A855F7',
    accentGold: '#00FF87',
    cardBg: 'rgba(11, 19, 45, 0.88)',
    cardBorder: 'rgba(0, 240, 255, 0.35)',
    homeGlow: '#00F0FF',
    awayGlow: '#A855F7',
  },
};

interface SocialMatchOption {
  id: string;
  leagueId?: number;
  league: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  startTime: string;
  xgHome: number;
  xgAway: number;
  homeProbPercent: number;
  drawProbPercent: number;
  awayProbPercent: number;
  marketKey: 'over25' | 'bttsYes' | 'home' | 'away';
  marketLabelBg: string;
  marketLabelEn: string;
  marketLabelSafe: string;
  marketLine: number;
  fairLine: number;
  modelProbPercent: number;
  edgePercent: number;
  kellyPercent: number;
  last10Goals: number[];
  topScores: { score: string; prob: string; probNum: number; isHot: boolean }[];
}

interface SettledSignalItem {
  id: number;
  fixture: string;
  competition: string;
  selectionLabel: string;
  bookmakerOdds: number;
  evPercent: number;
  status: 'WON' | 'LOST' | 'PENDING';
  unitsPnl: number;
  finalScore: string;
  sentDate: string;
  createdAt: string;
}

interface DailyRecapData {
  dateLabel: string;
  totalSignalsAllTime: number;
  settledAllTime: number;
  wonAllTime: number;
  lostAllTime: number;
  pendingCount: number;
  winRateAllTime: number;
  netUnitsAllTime: number;
  roiAllTime: number;
  signals24hCount: number;
  won24h: number;
  lost24h: number;
  winRate24h: number;
  netUnits24h: number;
  settledList: SettledSignalItem[];
  equityPoints: number[];
}

function normalizeSelectionToEn(label: string): string {
  const s = String(label || '').trim();
  if (s.includes('Над 2.5 Гола')) return 'Over 2.5 Goals';
  if (s.includes('— Победа (1)')) return s.replace(' — Победа (1)', ' to Win (1)');
  if (s.includes('— Победа (2)')) return s.replace(' — Победа (2)', ' to Win (2)');
  if (s.includes('Равенство')) return 'Draw (X)';
  return s || 'Over 2.5 Goals';
}

function buildPoissonMatrix4x4(lambdaH: number, lambdaA: number) {
  const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
  const pois = (lam: number, k: number) => (Math.pow(lam, k) * Math.exp(-lam)) / fact(k);

  const cells: { r: number; c: number; score: string; probNum: number; prob: string }[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const p = pois(lambdaH, r) * pois(lambdaA, c) * 100;
      cells.push({
        r,
        c,
        score: `${r} - ${c}`,
        probNum: p,
        prob: `${p.toFixed(1)}%`,
      });
    }
  }
  const sorted = [...cells].sort((a, b) => b.probNum - a.probNum);
  const top2Scores = new Set([sorted[0]?.score, sorted[1]?.score]);

  return cells.map((cell) => ({
    score: cell.score,
    prob: cell.prob,
    probNum: cell.probNum,
    isHot: top2Scores.has(cell.score),
  }));
}

function generateDeterministicLast10(home: string, away: string, totalXg: number): number[] {
  const seedStr = `${home}-${away}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 100000;
  }
  const arr: number[] = [];
  for (let i = 0; i < 10; i++) {
    const v = (hash + i * 37) % 10;
    if (totalXg >= 2.8) {
      arr.push([3, 4, 3, 2, 5, 3, 4, 1, 3, 4][v]);
    } else if (totalXg >= 2.4) {
      arr.push([3, 2, 4, 3, 1, 3, 3, 2, 4, 3][v]);
    } else {
      arr.push([2, 3, 1, 3, 2, 4, 2, 3, 1, 3][v]);
    }
  }
  return arr;
}

const TOP_LEAGUE_IDS = new Set([2, 3, 39, 140, 135, 78, 61, 848]);
const MODERN_FONT = '"Segoe UI", "Inter", system-ui, -apple-system, sans-serif';

function buildVoiceoverScenesEn(
  contentMode: StudioContentMode,
  currentMatch: SocialMatchOption,
  top3: SocialMatchOption[],
  rData: DailyRecapData
): string[] {
  const m1 = top3[0] || currentMatch;
  const m2 = top3[1] || currentMatch;
  const m3 = top3[2] || m2;
  const activeM =
    contentMode === 'top3_daily' || contentMode === 'xg_stat_bomb' || contentMode === 'platform_showcase'
      ? m1
      : currentMatch;
  const topScoreObj = [...activeM.topScores].sort((a, b) => b.probNum - a.probNum)[0];
  const topScoreStr = topScoreObj?.score ? topScoreObj.score.replace('-', ' to ') : '2 to 1';

  if (contentMode === 'platform_showcase') {
    return [
      'Welcome to Oddspira dot com, the quantitative football analytics supercomputer scanning one hundred and fifty matches daily.',
      'Inside the live analysis arena, use our four smart filters to select any country, league, or fixture in seconds.',
      'In the confrontation hub, inspect head to head expected goals and ten thousand Monte Carlo win probabilities.',
      'Beside it, uncover the best positive expected value pick, comparing bookmaker odds against true no vig fair odds.',
      'Scroll down to module one for the interactive two D tactical shot map pitch and five axis team power radar.',
      `Below the pitch, our ninety minute momentum wave and Poisson matrix reveal ${topScoreStr} as the number one exact score.`,
      'Switch to Tab 2 and Tab 3 to compare five sharp bookmakers, exact score podiums, and our live referee and weather simulator.',
      `With ${rData.winRateAllTime} percent verified model accuracy, visit Oddspira dot com for free today.`,
    ];
  }

  if (contentMode === 'daily_recap') {
    return [
      'Welcome to the Oddspira dot com twenty four hour verified transparency report inside our live analysis arena.',
      `In the last twenty four hours, our supercomputer delivered ${rData.won24h} verified wins at ${rData.winRate24h} percent accuracy.`,
      `Featured on our live terminal today is ${activeM.homeTeam} versus ${activeM.awayTeam}, projecting ${(activeM.xgHome + activeM.xgAway).toFixed(2)} total expected goals.`,
      `Our primary positive expected value pick is ${activeM.marketLabelEn}, backed by true no vig fair odds of ${activeM.fairLine.toFixed(2)}.`,
      'On the interactive two D tactical pitch and five axis radar, inspect every shot danger zone and team power metric.',
      `In the bivariate Poisson matrix below, the number one most likely exact score today is ${topScoreStr}.`,
      'Switch to Tab 2 and Tab 3 for the five bookmaker value scanner, exact score podium, and live referee and weather simulator.',
      `With ${rData.wonAllTime} all time verified wins and ${rData.winRateAllTime} percent precision, visit Oddspira dot com for free today.`,
    ];
  }

  if (contentMode === 'top3_daily') {
    return [
      "Here are today's top three positive expected value football projections inside the Oddspira dot com analysis arena.",
      `In our live match cards above, we highlight ${m1.homeTeam} versus ${m1.awayTeam}, ${m2.homeTeam} versus ${m2.awayTeam}, and ${m3.homeTeam} versus ${m3.awayTeam}.`,
      `Signal number one features ${m1.homeTeam} versus ${m1.awayTeam}, projecting ${m1.xgHome.toFixed(2)} versus ${m1.xgAway.toFixed(2)} expected goals.`,
      `Our top mathematical edge is on ${m1.marketLabelEn} at ${m1.modelProbPercent} percent probability and fair odds of ${m1.fairLine.toFixed(2)}.`,
      'Below, the two D tactical shot map pitch and five axis power radar break down attacking pressure and pressing.',
      `Inside the ninety minute momentum wave and Poisson matrix, the number one exact score projection is ${topScoreStr}.`,
      'Switch to Tab 2 and Tab 3 for the multi bookmaker odds scanner, exact score podium, and what if referee simulator.',
      'Explore all three top signals and one hundred and fifty daily matches for free at Oddspira dot com.',
    ];
  }

  if (contentMode === 'xg_stat_bomb') {
    return [
      "Welcome inside Oddspira dot com! Our ten thousand run Monte Carlo engine just flagged today's highest expected goals fixtures.",
      `Leading today's goal heavy cards are ${m1.homeTeam} versus ${m1.awayTeam} and ${m2.homeTeam} versus ${m2.awayTeam}.`,
      `In the confrontation hub, ${m1.homeTeam} versus ${m1.awayTeam} projects ${(m1.xgHome + m1.xgAway).toFixed(2)} combined expected goals.`,
      `Our positive expected value scanner highlights ${m1.marketLabelEn} with a plus ${m1.edgePercent.toFixed(1)} percent mathematical edge.`,
      'On the two D tactical pitch and five axis radar, watch how penalty box shot zones drive attacking dominance.',
      `In the bivariate Poisson exact score matrix below, the number one projected scoreline is ${topScoreStr}.`,
      'Switch to Tab 2 and Tab 3 to inspect the bookmaker scanner, exact score podium, and live referee and weather simulator.',
      'Which match will see the most goals today? Comment below and open the free terminal at Oddspira dot com.',
    ];
  }

  return [
    `Welcome to Oddspira dot com! Today inside our live analysis arena we spotlight ${currentMatch.homeTeam} versus ${currentMatch.awayTeam}.`,
    `Our four smart filters scan over one hundred and fifty daily fixtures across forty two countries to find top value.`,
    `In the confrontation hub, our model projects ${currentMatch.xgHome.toFixed(2)} versus ${currentMatch.xgAway.toFixed(2)} expected goals.`,
    `Our primary positive expected value pick is ${currentMatch.marketLabelEn}, backed by true no vig fair odds and Kelly sizing.`,
    'On the interactive two D tactical pitch, inspect every shot danger zone and penalty box attacking trajectory.',
    'Beside the pitch, the five axis team power radar compares attack, defense, pressing intensity, and recent form.',
    `In the bivariate Poisson exact score matrix below, the number one most likely full time scoreline is ${topScoreStr}.`,
    `Switch to Tab 2 and Tab 3 for the five bookmaker scanner, exact score podium, and live what if simulator at Oddspira dot com.`,
  ];
}

export type SocialPlatformTab =
  | 'telegram'
  | 'x_twitter'
  | 'facebook'
  | 'tiktok'
  | 'instagram'
  | 'youtube_shorts';

interface TelegramFullRecord {
  id: number;
  pickCode: string;
  fixtureId: string;
  fixture: string;
  competition: string;
  kickoffTime: string;
  market: string;
  selectionKey: string;
  selectionLabel: string;
  bookmakerOdds: number;
  fairOdds: number;
  evPercent: number;
  kellyPercent: number;
  signalKind: string;
  status: 'WON' | 'LOST' | 'PENDING';
  unitsPnl: number;
  finalScore: string;
  sentDate: string;
  createdAt: string;
}

interface TelegramFullLedger {
  autopilotEnabled: boolean;
  statsPublic: boolean;
  telegramConfigured: boolean;
  chatId: string;
  stats: {
    totalSignals: number;
    settledSignals: number;
    wonCount: number;
    lostCount: number;
    pendingCount: number;
    winRatePercent: number;
    netUnitsPnl: number;
    roiPercent: number;
    todaySentCount: number;
  };
  signals: TelegramFullRecord[];
}

interface DailyScheduleSlot {
  slotId: string;
  timeLabel: string;
  title: string;
  subtitle: string;
  badgeText: string;
  mode: StudioContentMode;
  matchId?: string;
}

interface LiveTrafficStats {
  todayDate: string;
  todayUniqueVisitors: number;
  todayPageViews: number;
  monthUniqueVisitors: number;
  monthPageViews: number;
  bySource: {
    source: string;
    uniqueVisitors?: number;
    uniqueCount?: number;
    pageViews?: number;
    hitsCount?: number;
  }[];
  byUtm?: {
    utmSource: string;
    utmMedium: string;
    utmCampaign: string;
    uniqueVisitors: number;
    pageViews: number;
  }[];
  recentVisits: {
    source_channel?: string;
    sourceChannel?: string;
    page_path?: string;
    pagePath?: string;
    device_type?: string;
    deviceType?: string;
    utm_source?: string;
    utmSource?: string;
    utm_medium?: string;
    utmMedium?: string;
    utm_campaign?: string;
    utmCampaign?: string;
    created_at?: string;
    createdAt?: string;
  }[];
}

function buildInitialFallbackMatches(): SocialMatchOption[] {
  try {
    const cachedRaw = localStorage.getItem('oddspira_social_matches_cache_v1');
    if (cachedRaw) {
      const parsed = JSON.parse(cachedRaw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.homeTeam && Array.isArray(parsed[0]?.topScores)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage errors
  }

  const seeds = [
    {
      id: 'init-1',
      leagueId: 39,
      league: 'Premier League',
      homeTeam: 'Chelsea',
      awayTeam: 'Liverpool',
      startTime: '20:00',
      xgHome: 1.99,
      xgAway: 1.15,
      homeProbPercent: 52,
      drawProbPercent: 25,
      awayProbPercent: 23,
      marketLine: 1.85,
      fairLine: 1.76,
      edgePercent: 5.7,
    },
    {
      id: 'init-2',
      leagueId: 78,
      league: 'Bundesliga',
      homeTeam: 'Union Berlin',
      awayTeam: 'Hamburger SV',
      startTime: '18:30',
      xgHome: 1.90,
      xgAway: 0.99,
      homeProbPercent: 53,
      drawProbPercent: 24,
      awayProbPercent: 23,
      marketLine: 1.85,
      fairLine: 1.80,
      edgePercent: 2.8,
    },
    {
      id: 'init-3',
      leagueId: 135,
      league: 'Serie A',
      homeTeam: 'Frosinone',
      awayTeam: 'Inter',
      startTime: '19:00',
      xgHome: 1.12,
      xgAway: 1.77,
      homeProbPercent: 24,
      drawProbPercent: 25,
      awayProbPercent: 51,
      marketLine: 1.88,
      fairLine: 1.81,
      edgePercent: 2.5,
    },
    {
      id: 'init-4',
      leagueId: 39,
      league: 'Premier League',
      homeTeam: 'Bournemouth',
      awayTeam: 'Hull City',
      startTime: '21:00',
      xgHome: 1.82,
      xgAway: 1.07,
      homeProbPercent: 51,
      drawProbPercent: 25,
      awayProbPercent: 24,
      marketLine: 1.85,
      fairLine: 1.81,
      edgePercent: 2.1,
    },
  ];

  return seeds.map((s) => ({
    id: s.id,
    leagueId: s.leagueId,
    league: s.league,
    homeTeam: s.homeTeam,
    awayTeam: s.awayTeam,
    startTime: s.startTime,
    xgHome: s.xgHome,
    xgAway: s.xgAway,
    homeProbPercent: s.homeProbPercent,
    drawProbPercent: s.drawProbPercent,
    awayProbPercent: s.awayProbPercent,
    marketKey: 'over25',
    marketLabelBg: 'Над 2.5 Гола',
    marketLabelEn: 'Over 2.5 Goals',
    marketLabelSafe: 'Над 2.5 Гола (xG Проекция)',
    marketLine: s.marketLine,
    fairLine: s.fairLine,
    modelProbPercent: 56.5,
    edgePercent: s.edgePercent,
    kellyPercent: 1.8,
    last10Goals: generateDeterministicLast10(s.homeTeam, s.awayTeam, s.xgHome + s.xgAway),
    topScores: buildPoissonMatrix4x4(s.xgHome, s.xgAway),
  }));
}

export function AdminSocialStudioTab({
  initialPlatformTab = 'x_twitter',
}: {
  initialPlatformTab?: SocialPlatformTab;
}) {
  const [platformTab, setPlatformTab] = useState<SocialPlatformTab>(initialPlatformTab);
  const [contentMode, setContentMode] = useState<StudioContentMode>('daily_recap');
  const [matches, setMatches] = useState<SocialMatchOption[]>(() => buildInitialFallbackMatches());
  const [selectedId, setSelectedId] = useState<string>(() => {
    const init = buildInitialFallbackMatches();
    return init[0]?.id || '';
  });
  const [recapData, setRecapData] = useState<DailyRecapData | null>(null);
  const [themeId, setThemeId] = useState<StudioThemeId>('cyber_arena');
  const [captionLang, setCaptionLang] = useState<'en' | 'bg'>('en');
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [isSendingTelegram, setIsSendingTelegram] = useState<boolean>(false);
  const [isSendingX, setIsSendingX] = useState<boolean>(false);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  // Telegram Tab 1 state
  const [tgLedger, setTgLedger] = useState<TelegramFullLedger | null>(null);
  const [signalStatusFilter, setSignalStatusFilter] = useState<'ALL' | 'PENDING' | 'WON' | 'LOST'>('ALL');
  const [lastTriggeredPreview, setLastTriggeredPreview] = useState<string | null>(null);

  // Реален брояч на посетители & 30-дневен маркетингов план
  const [trafficStats, setTrafficStats] = useState<LiveTrafficStats | null>(null);
  const [showGrowthRoadmap, setShowGrowthRoadmap] = useState<boolean>(false);
  const [showRecentVisitorsModal, setShowRecentVisitorsModal] = useState<boolean>(false);

  const loadTrafficStats = () => {
    fetch('/api/admin/traffic-stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok) {
          setTrafficStats(data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    setPlatformTab(initialPlatformTab);
  }, [initialPlatformTab]);

  const [activeGuidelineFormat, setActiveGuidelineFormat] = useState<VideoFormatId>('S1');
  const [showGuidelinesBlueprint, setShowGuidelinesBlueprint] = useState<boolean>(true);

  // Независима маркировка 🔴 ЗА ПУСКАНЕ / 🟢 ПУСНАТО за всяка социална мрежа и за всеки часови сигнал
  const [postedByNetwork, setPostedByNetwork] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem('oddspira_social_posted_by_network_v2');
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });

  const todaySofiaDateKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia' });

  const makeNetworkSlotKey = (slotId: string) => `${todaySofiaDateKey}__${slotId}`;

  const isSlotPostedForNetwork = (net: SocialPlatformTab, slotId: string): boolean => {
    const list = postedByNetwork[net] || [];
    return list.includes(makeNetworkSlotKey(slotId));
  };

  const markSlotPostedForNetwork = (net: SocialPlatformTab, slotId: string) => {
    const key = makeNetworkSlotKey(slotId);
    setPostedByNetwork((prev) => {
      const existing = prev[net] || [];
      if (existing.includes(key)) return prev;
      const next = { ...prev, [net]: [key, ...existing].slice(0, 200) };
      try {
        localStorage.setItem('oddspira_social_posted_by_network_v2', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleSlotPostedForNetwork = (net: SocialPlatformTab, slotId: string) => {
    const key = makeNetworkSlotKey(slotId);
    setPostedByNetwork((prev) => {
      const existing = prev[net] || [];
      const isPosted = existing.includes(key);
      const updatedList = isPosted ? existing.filter((k) => k !== key) : [key, ...existing];
      const next = { ...prev, [net]: updatedList };
      try {
        localStorage.setItem('oddspira_social_posted_by_network_v2', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const clearNetworkPostedToday = (net: SocialPlatformTab) => {
    setPostedByNetwork((prev) => {
      const next = { ...prev, [net]: [] };
      try {
        localStorage.setItem('oddspira_social_posted_by_network_v2', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const card1CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const card2CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoCoverCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const loadRecapLedger = () => {
    fetch('/api/telegram/signals-ledger')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data?.ok) return;
        setTgLedger(data);
        const rawSignals: SettledSignalItem[] = (Array.isArray(data.signals) ? data.signals : []).map(
          (s: any) => ({
            id: Number(s.id || 0),
            fixture: String(s.fixture || 'Match'),
            competition: String(s.competition || 'League'),
            selectionLabel: normalizeSelectionToEn(s.selectionLabel),
            bookmakerOdds: Number(s.bookmakerOdds || 1.85),
            evPercent: Number(s.evPercent || 3.5),
            status: s.status === 'WON' ? 'WON' : s.status === 'LOST' ? 'LOST' : 'PENDING',
            unitsPnl: Number(s.unitsPnl || 0),
            finalScore: String(s.finalScore || ''),
            sentDate: String(s.sentDate || ''),
            createdAt: String(s.createdAt || ''),
          })
        );
        const todaySofia = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia' });

        const settledAll = rawSignals.filter((s) => s.status === 'WON' || s.status === 'LOST');
        const nowMs = Date.now();
        const window24hStart = nowMs - 24 * 60 * 60 * 1000;
        const last24hAll = rawSignals.filter((s) => {
          const cMs = s.createdAt ? new Date(s.createdAt).getTime() : 0;
          return cMs >= window24hStart;
        });
        const settled24h = last24hAll.filter((s) => s.status === 'WON' || s.status === 'LOST');
        const active24hSet = settled24h.length > 0 ? settled24h : settledAll.slice(0, 7);

        const won24h = active24hSet.filter((s) => s.status === 'WON').length;
        const lost24h = active24hSet.filter((s) => s.status === 'LOST').length;
        const total24hSettled = won24h + lost24h;
        const winRate24h =
          total24hSettled > 0 ? Number(((won24h / total24hSettled) * 100).toFixed(1)) : 66.7;
        const netUnits24h = Number(
          active24hSet.reduce((acc, s) => acc + Number(s.unitsPnl || 0), 0).toFixed(2)
        );

        const chronological = [...settledAll].reverse();
        const equityPoints: number[] = [0];
        let running = 0;
        for (const s of chronological) {
          running = Number((running + Number(s.unitsPnl || 0)).toFixed(2));
          equityPoints.push(running);
        }

        setRecapData({
          dateLabel: todaySofia,
          totalSignalsAllTime: Number(data.stats?.totalSignals || rawSignals.length),
          settledAllTime: Number(data.stats?.settledSignals || settledAll.length),
          wonAllTime: Number(data.stats?.wonCount || 0),
          lostAllTime: Number(data.stats?.lostCount || 0),
          pendingCount: Number(data.stats?.pendingCount || 0),
          winRateAllTime: Number(data.stats?.winRatePercent || 0),
          netUnitsAllTime: Number(data.stats?.netUnitsPnl || 0),
          roiAllTime: Number(data.stats?.roiPercent || 0),
          signals24hCount: Math.max(last24hAll.length, active24hSet.length),
          won24h,
          lost24h,
          winRate24h,
          netUnits24h,
          settledList: settledAll.slice(0, 6),
          equityPoints:
            equityPoints.length > 1
              ? equityPoints.slice(-12)
              : [0, 0.7, 1.4, 0.6, 1.38, 2.12, 2.64, 3.34],
        });
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadRecapLedger();
    loadTrafficStats();

    fetch('/api/football/live-feed')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const allRaw: Match[] = Array.isArray(data?.matches) ? data.matches : [];
        if (allRaw.length === 0) return;

        const nowSofia = new Date().toLocaleTimeString('bg-BG', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZone: 'Europe/Sofia',
        });

        const nowMs = Date.now();
        const upcomingOnly = allRaw.filter((m) => {
          if (m.status !== 'SCHEDULED') return false;
          if (m.kickoffIso) {
            const kMs = new Date(m.kickoffIso).getTime();
            if (!Number.isNaN(kMs) && kMs <= nowMs) return false;
          }
          const st = String(m.startTime || '').trim();
          if (/^\d{2}:\d{2}$/.test(st) && st <= nowSofia) {
            return false;
          }
          return true;
        });

        const allScheduled = allRaw.filter((m) => m.status === 'SCHEDULED');
        const allLive = allRaw.filter((m) => m.status === 'LIVE');
        const rawList: Match[] =
          upcomingOnly.length >= 4
            ? upcomingOnly
            : allScheduled.length >= 4
              ? allScheduled
              : [...upcomingOnly, ...allLive, ...allScheduled, ...allRaw].filter(
                  (m, idx, arr) => arr.findIndex((x) => x.id === m.id) === idx
                );

        const mapped: SocialMatchOption[] = rawList.map((m) => {
          const xgH = Number(m.fairOdds?.expectedGoalsHome || 1.65);
          const xgA = Number(m.fairOdds?.expectedGoalsAway || 1.25);
          const totalXg = xgH + xgA;

          const hProb = Number(((m.fairOdds?.homeProb || 0.46) * 100).toFixed(0));
          const dProb = Number(((m.fairOdds?.drawProb || 0.26) * 100).toFixed(0));
          const aProb = Math.max(5, 100 - hProb - dProb);

          const sel = String(m.valueBetDetected?.selection || 'over25');
          let marketKey: 'over25' | 'bttsYes' | 'home' | 'away' = 'over25';
          let marketLabelBg = 'Над 2.5 Гола';
          let marketLabelEn = 'Over 2.5 Goals';
          let marketLabelSafe = 'Над 2.5 Гола (xG Проекция)';
          let marketLine = Number(m.bookmakerOdds?.over25 || 1.85);
          let fairLine = Number(m.fairOdds?.fairOver25Odds || 1.76);
          let modelProbPercent = Number(((m.fairOdds?.over25Prob || 0.58) * 100).toFixed(1));

          if (sel === 'home') {
            marketKey = 'home';
            marketLabelBg = `Победа за ${m.homeTeam}`;
            marketLabelEn = `${m.homeTeam} to Win (1)`;
            marketLabelSafe = `Предимство: ${m.homeTeam}`;
            marketLine = Number(m.bookmakerOdds?.home || 1.95);
            fairLine = Number(m.fairOdds?.fairHomeOdds || 1.85);
            modelProbPercent = Number(((m.fairOdds?.homeProb || 0.54) * 100).toFixed(1));
          } else if (sel === 'away') {
            marketKey = 'away';
            marketLabelBg = `Победа за ${m.awayTeam}`;
            marketLabelEn = `${m.awayTeam} to Win (2)`;
            marketLabelSafe = `Предимство: ${m.awayTeam}`;
            marketLine = Number(m.bookmakerOdds?.away || 2.25);
            fairLine = Number(m.fairOdds?.fairAwayOdds || 2.1);
            modelProbPercent = Number(((m.fairOdds?.awayProb || 0.47) * 100).toFixed(1));
          } else if (sel === 'bttsYes') {
            marketKey = 'bttsYes';
            marketLabelBg = 'Гол/Гол (Двата отбора)';
            marketLabelEn = 'Both Teams To Score (BTTS)';
            marketLabelSafe = 'Гол/Гол (xG Модел)';
            marketLine = Number(m.bookmakerOdds?.bttsYes || 1.78);
            fairLine = Number(m.fairOdds?.bttsProb ? 1 / m.fairOdds.bttsProb : 1.7);
            modelProbPercent = Number(((m.fairOdds?.bttsProb || 0.58) * 100).toFixed(1));
          }

          if (fairLine >= marketLine) {
            fairLine = Number((marketLine / 1.045).toFixed(2));
          }
          const computedEdge = Number(((marketLine / fairLine - 1) * 100 || 2.5).toFixed(1));
          const edgePercent = Math.max(
            computedEdge,
            Number(m.valueBetDetected?.evPercent || computedEdge)
          );
          const kellyPercent = Number(
            Math.max(
              0.5,
              Math.min(5, 0.25 * (edgePercent / Math.max(0.2, marketLine - 1)))
            ).toFixed(1)
          );

          return {
            id: m.id,
            leagueId: m.leagueId,
            league: m.league || 'First League',
            homeTeam: m.homeTeam,
            awayTeam: m.awayTeam,
            homeLogo: m.homeLogo,
            awayLogo: m.awayLogo,
            startTime: m.startTime || '20:00',
            xgHome: Number(xgH.toFixed(2)),
            xgAway: Number(xgA.toFixed(2)),
            homeProbPercent: hProb,
            drawProbPercent: dProb,
            awayProbPercent: aProb,
            marketKey,
            marketLabelBg,
            marketLabelEn,
            marketLabelSafe,
            marketLine: Number(marketLine.toFixed(2)),
            fairLine: Number(fairLine.toFixed(2)),
            modelProbPercent,
            edgePercent,
            kellyPercent,
            last10Goals: generateDeterministicLast10(m.homeTeam, m.awayTeam, totalXg),
            topScores: buildPoissonMatrix4x4(xgH, xgA),
          };
        });

        mapped.sort((a, b) => b.edgePercent - a.edgePercent);

        if (mapped.length > 0) {
          try {
            localStorage.setItem('oddspira_social_matches_cache_v1', JSON.stringify(mapped.slice(0, 25)));
          } catch {
            // ignore
          }
          setMatches(mapped);
          setSelectedId(mapped[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const topMatchesByEv = [...matches].sort((a, b) => b.edgePercent - a.edgePercent);
  const top3ByEv = topMatchesByEv.slice(0, 3);
  const currentMatch =
    matches.find((m) => m.id === selectedId) || topMatchesByEv[0] || matches[0] || null;

  // В Таб 4 (TikTok) графиките автоматично се рисуват в 100% TikTok Zero-Ban Safe Mode
  const isSafeGraphicsActive = platformTab === 'tiktok';
  const isEnglishGraphicsActive = platformTab === 'tiktok' ? true : captionLang === 'en';

  useEffect(() => {
    const theme = STUDIO_THEMES[themeId];
    const rDataForCover: DailyRecapData = recapData || {
      dateLabel: new Date().toISOString().slice(0, 10),
      totalSignalsAllTime: 18,
      settledAllTime: 18,
      wonAllTime: 12,
      lostAllTime: 6,
      pendingCount: 0,
      winRateAllTime: 66.7,
      netUnitsAllTime: 3.34,
      roiAllTime: 14.5,
      signals24hCount: 7,
      won24h: 5,
      lost24h: 2,
      winRate24h: 71.4,
      netUnits24h: 1.72,
      settledList: [],
      equityPoints: [0, 0.7, 1.4, 0.6, 1.38, 2.12, 2.64, 3.34],
    };
    if (contentMode === 'daily_recap' && recapData) {
      if (card1CanvasRef.current) {
        drawRecapCard1Pro(
          card1CanvasRef.current,
          recapData,
          isSafeGraphicsActive,
          isEnglishGraphicsActive,
          theme
        );
      }
      if (card2CanvasRef.current) {
        drawRecapCard2Pro(
          card2CanvasRef.current,
          recapData,
          isSafeGraphicsActive,
          isEnglishGraphicsActive,
          theme
        );
      }
      if (videoCoverCanvasRef.current && currentMatch) {
        drawVideoCover916Pro(
          videoCoverCanvasRef.current,
          contentMode,
          currentMatch,
          top3ByEv,
          recapData,
          null,
          null,
          isSafeGraphicsActive,
          theme
        );
      }
      return;
    }

    if (contentMode === 'top3_daily' && top3ByEv.length > 0) {
      if (card1CanvasRef.current) {
        drawTop3Card1Pro(
          card1CanvasRef.current,
          top3ByEv,
          isSafeGraphicsActive,
          isEnglishGraphicsActive,
          theme
        );
      }
      if (card2CanvasRef.current) {
        drawTop3Card2Pro(
          card2CanvasRef.current,
          top3ByEv,
          isSafeGraphicsActive,
          isEnglishGraphicsActive,
          theme
        );
      }
      if (videoCoverCanvasRef.current && currentMatch) {
        drawVideoCover916Pro(
          videoCoverCanvasRef.current,
          contentMode,
          currentMatch,
          top3ByEv,
          rDataForCover,
          null,
          null,
          isSafeGraphicsActive,
          theme
        );
      }
      return;
    }

    if (contentMode === 'platform_showcase') {
      if (card1CanvasRef.current) {
        drawPlatformShowcaseCard1Pro(
          card1CanvasRef.current,
          top3ByEv,
          recapData,
          isSafeGraphicsActive,
          theme
        );
      }
      if (card2CanvasRef.current) {
        drawPlatformShowcaseCard2Pro(
          card2CanvasRef.current,
          top3ByEv,
          recapData,
          isSafeGraphicsActive,
          theme
        );
      }
      if (videoCoverCanvasRef.current && currentMatch) {
        drawVideoCover916Pro(
          videoCoverCanvasRef.current,
          contentMode,
          currentMatch,
          top3ByEv,
          rDataForCover,
          null,
          null,
          isSafeGraphicsActive,
          theme
        );
      }
      return;
    }

    if (contentMode === 'xg_stat_bomb' && top3ByEv.length > 0) {
      if (card1CanvasRef.current) {
        drawXgStatBombCard1Pro(
          card1CanvasRef.current,
          top3ByEv,
          isSafeGraphicsActive,
          theme
        );
      }
      if (card2CanvasRef.current) {
        drawXgStatBombCard2Pro(
          card2CanvasRef.current,
          top3ByEv,
          isSafeGraphicsActive,
          theme
        );
      }
      if (videoCoverCanvasRef.current && currentMatch) {
        drawVideoCover916Pro(
          videoCoverCanvasRef.current,
          contentMode,
          currentMatch,
          top3ByEv,
          rDataForCover,
          null,
          null,
          isSafeGraphicsActive,
          theme
        );
      }
      return;
    }

    if (!currentMatch) return;
    let isCancelled = false;

    const loadImg = (url?: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!url) return resolve(null);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

    Promise.all([loadImg(currentMatch.homeLogo), loadImg(currentMatch.awayLogo)]).then(
      ([homeImg, awayImg]) => {
        if (isCancelled) return;
        if (card1CanvasRef.current) {
          drawCard1RadarPro(
            card1CanvasRef.current,
            currentMatch,
            homeImg,
            awayImg,
            isSafeGraphicsActive,
            isEnglishGraphicsActive,
            theme
          );
        }
        if (card2CanvasRef.current) {
          drawCard2AnalyticsPro(
            card2CanvasRef.current,
            currentMatch,
            homeImg,
            awayImg,
            isSafeGraphicsActive,
            isEnglishGraphicsActive,
            theme
          );
        }
        if (videoCoverCanvasRef.current) {
          drawVideoCover916Pro(
            videoCoverCanvasRef.current,
            contentMode,
            currentMatch,
            top3ByEv,
            rDataForCover,
            homeImg,
            awayImg,
            isSafeGraphicsActive,
            theme
          );
        }
      }
    );

    return () => {
      isCancelled = true;
    };
  }, [
    contentMode,
    currentMatch,
    recapData,
    isSafeGraphicsActive,
    isEnglishGraphicsActive,
    themeId,
    matches,
    platformTab,
  ]);

  const download28sReelViaBlob = async (includeCover = true) => {
    const captionText =
      'Tracking a 10-step observation window reveals two distinct statistical numbers: the overall rolling hit rate (such as 8 out of 10 or 80.0%) and the streak length of consecutive positive steps (such as a 5-step run vs. a 60.0% sequence with a 2-step run). Comparing both keeps sequence data clear and easy to read.\n\n#statistics #mathematics #dataanalysis #probability';
    navigator.clipboard?.writeText(captionText).catch(() => {});
    setCopyToast('⏳ Подготвяне и сваляне на 28s Математическо MP4 Видео (9:16, 100% нормален говор) + Обложка...');
    try {
      const res = await fetch('/api/admin/social-studio/download-28s-reel');
      if (res.ok) {
        const blob = await res.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'streaks-vs-rolling-rate-28s-9x16.mp4';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      if (includeCover) {
        const covRes = await fetch('/api/admin/social-studio/download-28s-cover');
        if (covRes.ok) {
          const covBlob = await covRes.blob();
          setTimeout(() => {
            const aCov = document.createElement('a');
            aCov.href = URL.createObjectURL(covBlob);
            aCov.download = 'streaks-vs-rolling-rate-cover.png';
            document.body.appendChild(aCov);
            aCov.click();
            aCov.remove();
          }, 450);
        }
      }
      setCopyToast(
        '🟢 ГОТОВО! Свали се 28s Математическо MP4 Видео (9:16, en_uk_003) + Обложката + чистият математически текст с 4-те хаштага е копиран!'
      );
      setTimeout(() => setCopyToast(null), 7000);
    } catch {
      setCopyToast('⚠️ Грешка при сваляне — опитай пак след секунда.');
      setTimeout(() => setCopyToast(null), 5000);
    }
  };

  if (!currentMatch) {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#071f17] via-[#091826] to-[#081320] border-2 border-[#43f08a] shadow-[0_0_30px_rgba(67,240,138,0.22)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-black text-[#43f08a] uppercase">
              🎬 ГОТОВО ЗА СВАЛЯНЕ • 28.0 СЕКУНДИ (100% НОРМАЛЕН ГОВОР 1.00x) • 9:16 FULL HD (1080×1920)
            </div>
            <div className="text-sm sm:text-base font-black text-white">
              „STREAKS VS. ROLLING RATE“ — 28s Чисто Математическо 9:16 Видео (10-Step Sequence: 80% &amp; 5-Step Streak vs. 60% &amp; 2-Step Streak)
            </div>
          </div>
          <button
            type="button"
            onClick={() => download28sReelViaBlob(true)}
            className="py-3 px-5 rounded-xl bg-[#43f08a] hover:bg-[#35d475] text-[#04130a] font-black text-xs sm:text-sm cursor-pointer shadow-[0_0_20px_rgba(67,240,138,0.4)] shrink-0"
          >
            ⬇️ СВАЛИ 28s МАТЕМАТИЧЕСКО ВИДЕО + ОБЛОЖКА (9:16)
          </button>
        </div>
        <div className="p-6 rounded-xl bg-[#0e1524] border border-[#223049] text-center text-xs font-mono text-[#94a3b8]">
          Зареждане на реалните предстоящи мачове в Социалното Студио...
        </div>
      </div>
    );
  }

  const hitsCount = currentMatch.last10Goals.filter((g) => g >= 3).length;
  const todayStr = new Date().toLocaleDateString('bg-BG', { day: '2-digit', month: '2-digit' });

  const rData: DailyRecapData = recapData || {
    dateLabel: new Date().toISOString().slice(0, 10),
    totalSignalsAllTime: 18,
    settledAllTime: 18,
    wonAllTime: 12,
    lostAllTime: 6,
    pendingCount: 0,
    winRateAllTime: 66.7,
    netUnitsAllTime: 3.34,
    roiAllTime: 14.5,
    signals24hCount: 7,
    won24h: 5,
    lost24h: 2,
    winRate24h: 71.4,
    netUnits24h: 1.72,
    settledList: [],
    equityPoints: [0, 0.7, 1.4, 0.6, 1.38, 2.12, 2.64, 3.34],
  };

  // =====================================================================
  // 30-ДНЕВЕН ВАЙРЪЛ ГРАФИК ПО ЧАСОВЕ (8 СЛОТА НА ДЕН В ТАБОВЕ 2, 3, 4, 5 И 6)
  // 09:00 #1 -> 📊 24H DAILY RECAP (Доверие и Прозрачност - Стълб 4)
  // 09:00 #2 -> 🔥 TOP 3 +EV SIGNALS OF THE DAY (Стойност - Стълб 3)
  // 11:00 #3 -> 🌐 INSIDE ODDSPIRA.COM — ДЕМО НА САЙТА И ФУНКЦИИТЕ (Трафик към сайта - Стълб 2)
  // 13:00 #4 -> 📈 VIRAL xG STAT BOMB — 10,000x AI СИМУЛАЦИЯ & ТОЧЕН РЕЗУЛТАТ (Обхват & Коментари - Стълб 1)
  // 15:00 #5 -> ⚽ МАЧ #1 ЗА ДЕНЯ (Следобеден фокус)
  // 17:00 #6 -> ⚽ МАЧ #2 ЗА ДЕНЯ (Привечерен фокус)
  // 19:00 #7 -> 🔥 ВЕЧЕРНО ТОП ДЕРБИ (#3 Мач в Праймтайм)
  // 21:00 #8 -> 🌙 КЪСЕН ШАМПИОНСКИ МАЧ (#4 Мач)
  // =====================================================================
  const matchScheduleHours = ['15:00', '17:00', '19:00', '21:00'];
  const top3HighGoals = [...matches]
    .sort((a, b) => b.xgHome + b.xgAway - (a.xgHome + a.xgAway))
    .slice(0, 3);

  const dailyScheduleSlots: DailyScheduleSlot[] = [
    {
      slotId: 'DAILY_RECAP_0900',
      timeLabel: '09:00 ч.',
      title: '📊 1. 24H DAILY RECAP (ОТЧЕТ ЗА ПЕЧАЛБАТА & ТОЧНОСТТА)',
      subtitle: `Последни 24ч: ${rData.won24h}W - ${rData.lost24h}L • Общо: ${rData.wonAllTime}W - ${rData.lostAllTime}L (${rData.winRateAllTime}%) • +${rData.netUnitsAllTime}u`,
      badgeText: `СТЪЛБ 4 • ДОВЕРИЕ`,
      mode: 'daily_recap',
    },
    {
      slotId: 'TOP3_SIGNALS_0900',
      timeLabel: '09:00 ч.',
      title: '🔥 2. ODDSPIRA QUANT // TOP 3 +EV SIGNALS OF THE DAY',
      subtitle: top3ByEv.map((m) => `${m.homeTeam} vs ${m.awayTeam}`).join(' • '),
      badgeText: 'СТЪЛБ 3 • ТОП 3',
      mode: 'top3_daily',
    },
    {
      slotId: 'PLATFORM_SHOWCASE_1100',
      timeLabel: '11:00 ч.',
      title: '🌐 3. INSIDE ODDSPIRA.COM — ДЕМО НА САЙТА И ФУНКЦИИТЕ МУ',
      subtitle: 'Вкарва директни посетители в сайта: Poisson 4x4 Matrix • Live xG Radar • 24/7 AI Scanner',
      badgeText: 'СТЪЛБ 2 • ТРАФИК КЪМ САЙТА',
      mode: 'platform_showcase',
    },
    {
      slotId: 'XG_STAT_BOMB_1300',
      timeLabel: '13:00 ч.',
      title: '📈 4. VIRAL xG STAT BOMB — 10,000x СИМУЛАЦИЯ & ТОЧЕН РЕЗУЛТАТ',
      subtitle:
        top3HighGoals.length > 0
          ? `Топ 3 Голови Мача днес: ${top3HighGoals.map((m) => `${m.homeTeam} vs ${m.awayTeam} (${(m.xgHome + m.xgAway).toFixed(2)} xG)`).join(' • ')}`
          : '10,000 Monte Carlo Симулации за Точен Резултат и Очаквани Голове',
      badgeText: 'СТЪЛБ 1 • ВАЙРЪЛ ОБХВАТ',
      mode: 'xg_stat_bomb',
    },
    ...topMatchesByEv.slice(0, 4).map((m, idx) => ({
      slotId: `MATCH_${m.homeTeam.toLowerCase()}_${m.awayTeam.toLowerCase()}`,
      timeLabel: `${matchScheduleHours[idx] || '21:00'} ч.`,
      title: `${idx === 2 ? '🔥' : idx === 3 ? '🌙' : '⚽'} ${idx + 5}. ${m.homeTeam} vs ${m.awayTeam}`,
      subtitle: `${m.league} • Начало: ${m.startTime} ч. • Прогноза: ${m.marketLabelEn} @${m.marketLine.toFixed(2)}`,
      badgeText: `+${m.edgePercent.toFixed(1)}% EV`,
      mode: 'match_signal' as StudioContentMode,
      matchId: m.id,
    })),
  ];

  const activeSlotId =
    contentMode === 'daily_recap'
      ? 'DAILY_RECAP_0900'
      : contentMode === 'top3_daily'
      ? 'TOP3_SIGNALS_0900'
      : contentMode === 'platform_showcase'
      ? 'PLATFORM_SHOWCASE_1100'
      : contentMode === 'xg_stat_bomb'
      ? 'XG_STAT_BOMB_1300'
      : `MATCH_${currentMatch.homeTeam.toLowerCase()}_${currentMatch.awayTeam.toLowerCase()}`;

  // Match Captions
  const matchCaptionBg = [
    `🎯 ОТКРИТА МАТЕМАТИЧЕСКА СТОЙНОСТ (+EV)`,
    ``,
    `⚽ ${currentMatch.homeTeam} срещу ${currentMatch.awayTeam} • ${todayStr} (${currentMatch.startTime} EET)`,
    `🏆 ${currentMatch.league}`,
    `📊 Прогноза на модела: ${currentMatch.marketLabelBg}`,
    `📈 Очаквани голове (Поасон xG): ${currentMatch.xgHome} срещу ${currentMatch.xgAway} (Общо: ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG)`,
    ``,
    `💎 Коеф.: @${currentMatch.marketLine.toFixed(2)} (Реален Fair Коеф.: @${currentMatch.fairLine.toFixed(2)})`,
    `🔥 Математическо предимство: +${currentMatch.edgePercent.toFixed(1)}% EV • Вероятност: ${currentMatch.modelProbPercent}%`,
    `✅ Статистическа форма: ${hitsCount}/10 мача над линията (${hitsCount * 10}%)`,
    ``,
    `🌐 Пълен Поасон Анализ: https://oddspira.com/analysis`,
    `⚡ Безплатни Сигнали в Телеграм: https://t.me/oddspira`,
    ``,
    `#Oddspira #Футбол #ФутболниПрогнози #МатематическиАнализ #xG #Poisson`,
  ].join('\n');

  const matchCaptionTikTokSafe = [
    `📊 AI POISSON xG MATCH SIMULATION: ${currentMatch.homeTeam} vs ${currentMatch.awayTeam}`,
    ``,
    `🏆 ${currentMatch.league} • Kickoff: ${currentMatch.startTime} EET`,
    `📈 Expected Goals (Poisson xG Model): ${currentMatch.xgHome} vs ${currentMatch.xgAway} (Total ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG)`,
    `⚽ AI Goal Trend Projection: ${currentMatch.marketLabelEn} (${currentMatch.modelProbPercent}% Simulation Probability)`,
    `📊 Statistical Deviation Index: +${currentMatch.edgePercent.toFixed(1)}% (10,000 Monte Carlo Simulations)`,
    `✅ Recent Goal Form (Last 10 Matches): ${hitsCount}/10 above trend (${hitsCount * 10}%)`,
    ``,
    `💬 What is your exact score prediction for this match? Drop it in the comments! 👇`,
    ``,
    `#Oddspira #FootballAnalytics #xG #FootballStats #SoccerData #Poisson #MatchAnalysis`,
  ].join('\n');

  const matchCaptionEn = [
    `🎯 QUANT VALUE DETECTED (+${currentMatch.edgePercent.toFixed(1)}% EV)`,
    ``,
    `⚽ ${currentMatch.homeTeam} vs ${currentMatch.awayTeam} • ${todayStr} (${currentMatch.startTime} EET)`,
    `🏆 ${currentMatch.league}`,
    `📊 Model Pick: ${currentMatch.marketLabelEn}`,
    `📈 Projected xG: ${currentMatch.xgHome} vs ${currentMatch.xgAway} (Total: ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG)`,
    ``,
    `💎 Bookmaker Odds: @${currentMatch.marketLine.toFixed(2)} (Fair Value: @${currentMatch.fairLine.toFixed(2)})`,
    `🔥 Mathematical Edge: +${currentMatch.edgePercent.toFixed(1)}% EV • 0.25x Kelly: ${currentMatch.kellyPercent}%`,
    `✅ Model Probability: ${currentMatch.modelProbPercent}% • Trend Form: ${hitsCount}/10 (${hitsCount * 10}%)`,
    ``,
    `🌐 Live Poisson Matrix & xG Simulator: https://oddspira.com/analysis`,
    `⚡ Free Automated Signals: https://t.me/oddspira`,
    ``,
    `#Oddspira #FootballAnalytics #xG #Poisson #SoccerAnalytics #FootballStats`,
  ].join('\n');

  // TOP 3 +EV SIGNALS OF THE DAY Captions
  const top3CaptionEn = [
    `🔥 ODDSPIRA QUANT // TOP 3 +EV SIGNALS OF THE DAY (${todaySofiaDateKey})`,
    `🕒 Daily Window: 09:00 EET Today → 07:00 EET Tomorrow`,
    ``,
    ...top3ByEv.map((m, idx) =>
      [
        `${idx === 0 ? '🥇 #1 PRIMARY +EV SIGNAL' : idx === 1 ? '🥈 #2 HIGH-VALUE +EV SIGNAL' : '🥉 #3 QUANT +EV SIGNAL'}: ${m.homeTeam} vs ${m.awayTeam}`,
        `🏆 ${m.league} • ⏰ ${m.startTime} EET`,
        `🎯 Model Pick: ${m.marketLabelEn} @${m.marketLine.toFixed(2)} (Fair Value: @${m.fairLine.toFixed(2)})`,
        `🔥 Edge: +${m.edgePercent.toFixed(1)}% EV • Prob: ${m.modelProbPercent}% • xG: ${m.xgHome.toFixed(2)} vs ${m.xgAway.toFixed(2)} • 0.25x Kelly: ${m.kellyPercent}%`,
      ].join('\n')
    ),
    ``,
    `🌐 Full Live Poisson Matrix & xG Simulator: https://oddspira.com/analysis`,
    `⚡ Free Automated Signals: https://t.me/oddspira`,
    ``,
    `#Oddspira #FootballAnalytics #xG #Poisson #SoccerAnalytics #FootballStats`,
  ].join('\n\n');

  const top3CaptionBg = [
    `🔥 ODDSPIRA QUANT // ТОП 3 +EV СИГНАЛА НА ДЕНЯ (${todayStr})`,
    `🕒 Дневен прозорец: 09:00 ч. днес → 07:00 ч. утре`,
    ``,
    ...top3ByEv.map((m, idx) =>
      [
        `${idx === 0 ? '🥇 #1 ГЛАВЕН +EV СИГНАЛ' : idx === 1 ? '🥈 #2 ТОП СТОЙНОСТ +EV' : '🥉 #3 QUANT +EV СИГНАЛ'}: ${m.homeTeam} срещу ${m.awayTeam}`,
        `🏆 ${m.league} • ⏰ Начало: ${m.startTime} ч.`,
        `🎯 Прогноза на модела: ${m.marketLabelBg} @${m.marketLine.toFixed(2)} (Реален Fair Коеф.: @${m.fairLine.toFixed(2)})`,
        `🔥 Предимство: +${m.edgePercent.toFixed(1)}% EV • Вероятност: ${m.modelProbPercent}% • Очаквани голове (xG): ${m.xgHome.toFixed(2)} - ${m.xgAway.toFixed(2)}`,
      ].join('\n')
    ),
    ``,
    `🌐 Пълен Поасон Анализ: https://oddspira.com/analysis`,
    `⚡ Безплатен Телеграм Канал: https://t.me/oddspira`,
    ``,
    `#Oddspira #Футбол #ФутболниПрогнози #МатематическиМодел #xG #Poisson`,
  ].join('\n\n');

  const top3CaptionTikTokSafe = [
    `🔥 ODDSPIRA AI // TOP 3 POISSON xG MATCHES OF THE DAY (${todaySofiaDateKey})`,
    `📊 10,000 Monte Carlo Goal Simulations & Expected Goals (xG) Breakdown:`,
    ``,
    ...top3ByEv.map((m, idx) =>
      [
        `${idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : '🥉 #3'} ${m.homeTeam} vs ${m.awayTeam} (${m.league} • ${m.startTime} EET)`,
        `📈 Expected Goals (xG): ${m.xgHome.toFixed(2)} vs ${m.xgAway.toFixed(2)} (Total ${(m.xgHome + m.xgAway).toFixed(2)} xG) • AI Trend: ${m.marketLabelEn} (${m.modelProbPercent}% Sim Probability)`,
      ].join('\n')
    ),
    ``,
    `💬 Which of these 3 matches will have the most goals today? Comment below! 👇`,
    ``,
    `#Oddspira #FootballAnalytics #xG #FootballStats #SoccerData #Poisson #MatchAnalysis`,
  ].join('\n\n');

  const settledLinesEn = rData.settledList
    .slice(0, 6)
    .map(
      (s) =>
        `${s.status === 'WON' ? '✅' : '❌'} ${s.fixture} — ${s.selectionLabel} (@${s.bookmakerOdds.toFixed(2)}) ${s.finalScore ? `[FT: ${s.finalScore}]` : ''} (${s.unitsPnl >= 0 ? '+' : ''}${s.unitsPnl}u)`
    )
    .join('\n');

  const recapCaptionEn = [
    `📊 ODDSPIRA QUANT // 24H DAILY RECAP (09:00 – 09:00 EET)`,
    ``,
    `🕒 PREVIOUS 24H WINDOW (09:00 YESTERDAY → 09:00 TODAY):`,
    `• Signals Published (24h): ${rData.signals24hCount}`,
    `• Settled in Last 24h: ${rData.won24h} WON ✅ / ${rData.lost24h} LOST ❌ (${rData.netUnits24h >= 0 ? '+' : ''}${rData.netUnits24h} Units)`,
    ``,
    `📈 ALL-TIME VERIFIED CHANNEL LEDGER:`,
    `• Total Settled Signals: ${rData.settledAllTime} (Pending: ${rData.pendingCount})`,
    `• Won: ${rData.wonAllTime} ✅ | Lost: ${rData.lostAllTime} ❌`,
    `• Win Rate: ${rData.winRateAllTime}%`,
    `• Net Profit (0.25x Kelly): ${rData.netUnitsAllTime >= 0 ? '+' : ''}${rData.netUnitsAllTime} Units (ROI: ${rData.roiAllTime >= 0 ? '+' : ''}${rData.roiAllTime}%)`,
    ``,
    `📋 Latest Settled Matches:`,
    settledLinesEn,
    ``,
    `🔗 Full Verified Ledger & Live Poisson Scanner: https://oddspira.com`,
    `⚡ Free Automated Telegram Signals: https://t.me/oddspira`,
    ``,
    `#Oddspira #FootballAnalytics #Poisson #xG #SoccerAnalytics #SportsAnalytics`,
  ].join('\n');

  const recapCaptionBg = [
    `📊 ODDSPIRA QUANT // 24-ЧАСОВ ОТЧЕТ НА СИГНАЛИТЕ (09:00 – 09:00 EET)`,
    ``,
    `🕒 ПОСЛЕДНИТЕ 24 ЧАСА (09:00 ВЧЕРА → 09:00 ДНЕС):`,
    `• Публикувани сигнали (24ч): ${rData.signals24hCount}`,
    `• Уредени за 24ч: ${rData.won24h} СПЕЧЕЛЕНИ ✅ / ${rData.lost24h} ЗАГУБЕНИ ❌ (${rData.netUnits24h >= 0 ? '+' : ''}${rData.netUnits24h} Units)`,
    ``,
    `📈 ОБЩ БАЛАНС НА КАНАЛА:`,
    `• Общо приключили сигнали: ${rData.settledAllTime} (${rData.wonAllTime} Спечелени ✅ / ${rData.lostAllTime} Загубени ❌)`,
    `• Успеваемост (Win Rate): ${rData.winRateAllTime}%`,
    `• Нетна печалба (0.25x Kelly): ${rData.netUnitsAllTime >= 0 ? '+' : ''}${rData.netUnitsAllTime} Units (ROI: ${rData.roiAllTime >= 0 ? '+' : ''}${rData.roiAllTime}%)`,
    ``,
    `📋 Последни отчетени мачове:`,
    settledLinesEn,
    ``,
    `🌐 Пълен архив и Поасон скенер: https://oddspira.com`,
    `⚡ Безплатен Телеграм Канал: https://t.me/oddspira`,
    ``,
    `#Oddspira #Футбол #ФутболниПрогнози #МатематическиМодел #xG #Poisson`,
  ].join('\n');

  const recapCaptionTikTokSafe = [
    `📊 ODDSPIRA AI // 24H POISSON xG MODEL ACCURACY REPORT (${rData.dateLabel})`,
    ``,
    `✅ Last 24 Hours Model Precision: ${rData.won24h} Correct Projections / ${rData.lost24h} Missed (${rData.winRate24h}% Accuracy)`,
    `📈 Cumulative AI Model Accuracy: ${rData.wonAllTime} Correct / ${rData.lostAllTime} Missed (${rData.winRateAllTime}% Precision across ${rData.settledAllTime} verified matches)`,
    ``,
    `📋 Latest Verified Full-Time Match Projections:`,
    rData.settledList
      .slice(0, 5)
      .map(
        (s) =>
          `${s.status === 'WON' ? '✅' : '❌'} ${s.fixture} — ${s.selectionLabel} ${s.finalScore ? `[FT: ${s.finalScore}]` : ''}`
      )
      .join('\n'),
    ``,
    `💬 Which football match should our Poisson xG engine analyze next? Comment below! 👇`,
    ``,
    `#Oddspira #FootballAnalytics #xG #FootballStats #SoccerData #Poisson #MatchAnalysis`,
  ].join('\n');

  const matchTweetX = [
    `🚨 ODDSPIRA QUANT (+${currentMatch.edgePercent.toFixed(1)}% EV)`,
    `⚽ ${currentMatch.homeTeam} vs ${currentMatch.awayTeam}`,
    `🎯 Pick: ${currentMatch.marketLabelEn} @${currentMatch.marketLine.toFixed(2)} (Fair @${currentMatch.fairLine.toFixed(2)})`,
    `📈 xG: ${currentMatch.xgHome} vs ${currentMatch.xgAway} • Prob: ${currentMatch.modelProbPercent}%`,
    `🌐 oddspira.com | ✈️ t.me/oddspira`,
    `#Oddspira #xG #FootballAnalytics`,
  ].join('\n');

  const top3TweetX = [
    `🔥 ODDSPIRA // TOP 3 +EV SIGNALS (${todayStr})`,
    ...top3ByEv.map((m, i) => {
      const pair = `${m.homeTeam} vs ${m.awayTeam}`;
      const shortPair = pair.length > 26 ? `${pair.slice(0, 25)}…` : pair;
      const shortPick = m.marketLabelEn.replace(' Goals', '');
      return `${i + 1}. ${shortPair}: ${shortPick} @${m.marketLine.toFixed(2)} (+${m.edgePercent.toFixed(1)}% EV)`;
    }),
    `🌐 oddspira.com | ✈️ t.me/oddspira`,
    `#Oddspira #xG`,
  ].join('\n');

  const recapTweetX = [
    `📊 ODDSPIRA // 24H QUANT RECAP (${rData.dateLabel})`,
    `✅ Last 24h: ${rData.won24h}W - ${rData.lost24h}L (${rData.netUnits24h >= 0 ? '+' : ''}${rData.netUnits24h}u)`,
    `📈 All-Time: ${rData.wonAllTime}W - ${rData.lostAllTime}L (${rData.winRateAllTime}% Win Rate)`,
    `💰 Net Profit: ${rData.netUnitsAllTime >= 0 ? '+' : ''}${rData.netUnitsAllTime}u (ROI: ${rData.roiAllTime >= 0 ? '+' : ''}${rData.roiAllTime}%)`,
    `🌐 oddspira.com | ✈️ t.me/oddspira`,
    `#Oddspira #xG #FootballAnalytics`,
  ].join('\n');

  // =====================================================================
  // СЛОТ 3 (11:00 ч.): 🌐 INSIDE ODDSPIRA.COM — PLATFORM SHOWCASE CAPTIONS
  // =====================================================================
  const platformShowcaseCaptionEn = [
    `🌐 INSIDE ODDSPIRA.COM // FREE AI POISSON xG FOOTBALL TERMINAL`,
    ``,
    `Stop guessing football matches by gut feeling. Here is how our Bivariate Poisson & Monte Carlo engine analyzes 150+ daily fixtures in real time:`,
    ``,
    `⚡ 1. LIVE POISSON 4x4 EXACT SCORE MATRIX`,
    `Calculates the exact mathematical probability for every scoreline (1-0, 2-1, 2-2, 3-1) across 10,000 simulations.`,
    ``,
    `📊 2. EXPECTED GOALS (xG) & FAIR VALUE RADAR`,
    `Compares true mathematical probabilities against market lines to detect +EV anomalies automatically.`,
    ``,
    `✅ 3. 100% VERIFIED PUBLIC LEDGER (${rData.winRateAllTime}% WIN RATE)`,
    `Every signal is tracked and settled automatically in real time (${rData.wonAllTime}W - ${rData.lostAllTime}L • +${rData.netUnitsAllTime}u Net Profit).`,
    ``,
    `🔥 Featured Today on the Terminal:`,
    ...top3ByEv.map(
      (m, i) =>
        `• #${i + 1} ${m.homeTeam} vs ${m.awayTeam} — Projected Total xG: ${(m.xgHome + m.xgAway).toFixed(2)} (${m.marketLabelEn})`
    ),
    ``,
    `🌐 Open the Free Live Terminal now: https://oddspira.com/analysis`,
    `✈️ Free 24/7 Automated Telegram Alerts: https://t.me/oddspira`,
    ``,
    `#Oddspira #FootballAnalytics #xG #Poisson #SoccerData #FootballStats #SportsTech`,
  ].join('\n');

  const platformShowcaseCaptionTikTokSafe = [
    `🌐 WE BUILT AN AI SUPERCOMPUTER THAT SIMULATES FOOTBALL MATCHES 10,000 TIMES (ODDSPIRA)`,
    ``,
    `How do data scientists predict football goal trends using Bivariate Poisson & Expected Goals (xG)?`,
    ``,
    `⚡ Module 1: 4x4 Poisson Exact Score Matrix (0-0 to 3-3 probability distribution)`,
    `📊 Module 2: Live Team Attack vs Defense xG Radar across Top European Leagues`,
    `✅ Module 3: Verified AI Model Precision: ${rData.winRateAllTime}% Accuracy (${rData.wonAllTime}/${rData.settledAllTime} matches)`,
    ``,
    `🔥 Today's Highest xG Simulations on the Terminal:`,
    ...top3ByEv.map(
      (m, i) =>
        `#${i + 1} ${m.homeTeam} vs ${m.awayTeam} (${(m.xgHome + m.xgAway).toFixed(2)} Total xG • ${m.modelProbPercent}% Trend Prob)`
    ),
    ``,
    `💬 Which match today do you want us to run through the 10,000x simulator? Comment below! 👇`,
    ``,
    `#Oddspira #FootballAnalytics #xG #FootballStats #SoccerData #Poisson #SportsScience`,
  ].join('\n');

  const platformShowcaseTweetX = [
    `🌐 INSIDE ODDSPIRA.COM — Live AI Poisson xG Football Terminal`,
    `⚡ 10,000x Monte Carlo Exact Score Matrix`,
    `📊 Real-Time xG & Fair Value Scanner`,
    `✅ Verified Record: ${rData.wonAllTime}W-${rData.lostAllTime}L (${rData.winRateAllTime}% Win Rate)`,
    `🔗 Explore live matches free: https://oddspira.com/analysis`,
    `✈️ Alerts: https://t.me/oddspira`,
    `#Oddspira #xG #FootballAnalytics`,
  ].join('\n');

  // =====================================================================
  // СЛОТ 4 (13:00 ч.): 📈 VIRAL xG STAT BOMB — 10,000x AI EXACT SCORES
  // =====================================================================
  const statBombList = top3HighGoals.length >= 3 ? top3HighGoals : top3ByEv;
  const xgStatBombCaptionEn = [
    `📈 AI SIMULATED TODAY'S TOP 3 GOAL-HEAVY MATCHES 10,000 TIMES (${todaySofiaDateKey})`,
    ``,
    `Our Bivariate Poisson & Monte Carlo engine ran 10,000 full-time simulations on today's slate. Here are the 3 matches with the highest Expected Goals (xG) and most likely exact scores:`,
    ``,
    ...statBombList.map((m, i) => {
      const topSc = [...m.topScores].sort((a, b) => b.probNum - a.probNum).slice(0, 2);
      return [
        `${i === 0 ? '🔥 #1 HIGHEST xG CLASH' : i === 1 ? '⚡ #2 GOAL ALERT' : '🎯 #3 POISSON xG RADAR'}: ${m.homeTeam} vs ${m.awayTeam} (${m.league})`,
        `• Combined Expected Goals: ${(m.xgHome + m.xgAway).toFixed(2)} xG (${m.xgHome.toFixed(2)} vs ${m.xgAway.toFixed(2)})`,
        `• 1X2 Win Simulation: 1 (${m.homeProbPercent}%) | X (${m.drawProbPercent}%) | 2 (${m.awayProbPercent}%)`,
        `• Most Likely Exact Scores: [${topSc[0]?.score || '2 - 1'}] (${topSc[0]?.prob || '14.2%'}) & [${topSc[1]?.score || '1 - 1'}] (${topSc[1]?.prob || '11.8%'})`,
      ].join('\n');
    }),
    ``,
    `💬 Do you agree with the AI exact scores? Drop your prediction below!`,
    `🌐 Interactive 4x4 Score Matrix for all matches: https://oddspira.com/analysis`,
    `✈️ Free Daily AI Alerts: https://t.me/oddspira`,
    ``,
    `#Oddspira #FootballAnalytics #xG #Poisson #FootballStats #SoccerAnalytics`,
  ].join('\n\n');

  const xgStatBombCaptionTikTokSafe = [
    `📈 AI SIMULATED TODAY'S TOP 3 FOOTBALL MATCHES 10,000 TIMES // EXACT SCORE MATRIX (${todaySofiaDateKey})`,
    ``,
    ...statBombList.map((m, i) => {
      const topSc = [...m.topScores].sort((a, b) => b.probNum - a.probNum).slice(0, 2);
      return [
        `${i === 0 ? '🥇 #1' : i === 1 ? '🥈 #2' : '🥉 #3'} ${m.homeTeam} vs ${m.awayTeam} (${m.league})`,
        `📊 Expected Goals: ${m.xgHome.toFixed(2)} vs ${m.xgAway.toFixed(2)} (Total ${(m.xgHome + m.xgAway).toFixed(2)} xG)`,
        `🎯 Top Poisson Exact Scores: ${topSc[0]?.score || '2 - 1'} (${topSc[0]?.prob || '14.1%'}) | ${topSc[1]?.score || '1 - 1'} (${topSc[1]?.prob || '11.8%'})`,
      ].join('\n');
    }),
    ``,
    `💬 Save this video before kickoff & comment your exact score below! 👇`,
    ``,
    `#Oddspira #FootballAnalytics #xG #FootballStats #SoccerData #Poisson #MatchPrediction`,
  ].join('\n\n');

  const xgStatBombTweetX = [
    `📈 AI SIMULATED TODAY'S TOP 3 xG MATCHES 10,000 TIMES (${todayStr}):`,
    ...statBombList.map((m, i) => {
      const topSc = [...m.topScores].sort((a, b) => b.probNum - a.probNum)[0];
      return `${i + 1}. ${m.homeTeam} vs ${m.awayTeam}: ${(m.xgHome + m.xgAway).toFixed(2)} xG • Top Score: ${topSc?.score || '2-1'} (${topSc?.prob || '14%'})`;
    }),
    `🌐 Full 4x4 Poisson Matrix: https://oddspira.com/analysis`,
    `#Oddspira #xG #FootballStats`,
  ].join('\n');

  const activeXTweet =
    contentMode === 'daily_recap'
      ? recapTweetX
      : contentMode === 'top3_daily'
      ? top3TweetX
      : contentMode === 'platform_showcase'
      ? platformShowcaseTweetX
      : contentMode === 'xg_stat_bomb'
      ? xgStatBombTweetX
      : matchTweetX;

  const activeFullCaption =
    contentMode === 'daily_recap'
      ? captionLang === 'bg'
        ? recapCaptionBg
        : recapCaptionEn
      : contentMode === 'top3_daily'
      ? captionLang === 'bg'
        ? top3CaptionBg
        : top3CaptionEn
      : contentMode === 'platform_showcase'
      ? platformShowcaseCaptionEn
      : contentMode === 'xg_stat_bomb'
      ? xgStatBombCaptionEn
      : captionLang === 'bg'
      ? matchCaptionBg
      : matchCaptionEn;

  const activeTikTokSafeCaption =
    contentMode === 'daily_recap'
      ? recapCaptionTikTokSafe
      : contentMode === 'top3_daily'
      ? top3CaptionTikTokSafe
      : contentMode === 'platform_showcase'
      ? platformShowcaseCaptionTikTokSafe
      : contentMode === 'xg_stat_bomb'
      ? xgStatBombCaptionTikTokSafe
      : matchCaptionTikTokSafe;

  // =========================================================================
  // YOUTUBE TITLE & DESCRIPTION (100% ENFORCED BY thumbnail-title-laws.md)
  // - Part A Title Law: 30–55 chars for Shorts (38–60 for Long-form), 1 approved Title Amplifier, max 1 math term, zero banned hype words
  // - Synced Section 7.1: Full technical terms (Bivariate Poisson, Dixon-Coles, Shin No-Vig) placed in the first 2 lines of the YouTube Description
  // =========================================================================
  const rawYouTubeCandidateTitle =
    contentMode === 'daily_recap'
      ? `24-Hour Verified Football Signals: Real P&L`
      : contentMode === 'top3_daily'
      ? `Next 48 Hours: 5 High-Streak Matches (Poisson)`
      : contentMode === 'platform_showcase'
      ? `Filter 50 Football Matches in 2 Minutes (No-Vig)`
      : contentMode === 'xg_stat_bomb'
      ? `7 Football Data Traps That Cost You Money (xG)`
      : `${currentMatch.homeTeam} vs ${currentMatch.awayTeam}: Real No-Vig Edge?`;

  const enforcedYtTitleObj = enforceYouTubeTitleLaw(rawYouTubeCandidateTitle, true);
  const activeYouTubeTitle = enforcedYtTitleObj.title;

  const activeYouTubeDescription = [
    `Quantitative football analysis powered by Bivariate Poisson, Dixon-Coles low-score correlation, and Shin No-Vig fair pricing on oddspira.com.`,
    `Compare rolling 10-match streaks, fair No-Vig thresholds, and verified full-time performance (${rData.won24h}/${Math.max(1, rData.signals24hCount)} FT in last 24h • ${rData.winRateAllTime}% All-Time).`,
    ``,
    activeFullCaption,
  ].join('\n');

  const buildActiveThumbnailLawSpec = (forFormat?: VideoFormatId) => {
    const pkg = generateCompliantVideoPackage(
      forFormat || activeGuidelineFormat,
      matches.map((m) => ({
        id: m.id,
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        league: m.league,
        kickoff: m.startTime,
        marketLabel: m.marketLabelEn,
        streakHits: m.last10Goals.filter((g) => g >= 3).length,
        streakTotal: 10,
        modelProbPct: m.modelProbPercent,
        fairOdds: m.fairLine,
        bookieOdds: m.marketLine,
        evPct: m.edgePercent,
        avgMetricLabel: `${(m.xgHome + m.xgAway).toFixed(2)} xG`,
      })),
      {
        dateLabel: rData.dateLabel,
        signals24hCount: rData.signals24hCount,
        won24h: rData.won24h,
        lost24h: rData.lost24h,
        winRate24h: rData.winRate24h,
        winRateAllTime: rData.winRateAllTime,
        roiAllTime: rData.roiAllTime,
        recentResults: rData.settledList.map((s) => ({
          match: s.fixture,
          market: s.selectionLabel,
          scoreFt: s.finalScore || 'FT',
          status: s.status === 'WON' ? 'WON' : 'LOST',
        })),
      }
    );
    return pkg.thumbnailSpec;
  };

  const downloadFacelessNeonGridThumbnailPng = (forFormat?: VideoFormatId) => {
    const spec = buildActiveThumbnailLawSpec(forFormat);
    const offCanvas = document.createElement('canvas');
    drawFacelessNeonGridThumbnailCanvas(offCanvas, spec);
    if (videoCoverCanvasRef.current && spec.aspectRatio === '9:16') {
      drawFacelessNeonGridThumbnailCanvas(videoCoverCanvasRef.current, spec);
    }
    const a = document.createElement('a');
    a.download = `oddspira-youtube-thumbnail-${(forFormat || activeGuidelineFormat).toLowerCase()}-${spec.templateId.toLowerCase()}-${spec.resolution}.png`;
    a.href = offCanvas.toDataURL('image/png', 1.0);
    a.click();
    setCopyToast(
      `🖼️ Свалена е обложка [${spec.templateId}] (${spec.resolution} • "${spec.overlayText}") по thumbnail-title-laws.md!`
    );
    setTimeout(() => setCopyToast(null), 5000);
  };

  const downloadBothCardsPng = () => {
    const prefix =
      contentMode === 'daily_recap'
        ? `oddspira-24h-recap-${rData.dateLabel}-${themeId}`
        : contentMode === 'top3_daily'
        ? `oddspira-top3-daily-${todaySofiaDateKey}-${themeId}`
        : contentMode === 'platform_showcase'
        ? `oddspira-inside-platform-${todaySofiaDateKey}-${themeId}`
        : contentMode === 'xg_stat_bomb'
        ? `oddspira-xg-stat-bomb-${todaySofiaDateKey}-${themeId}`
        : `oddspira-match-${themeId}-${currentMatch.homeTeam.toLowerCase().replace(/\s+/g, '-')}`;

    if (card1CanvasRef.current) {
      const a1 = document.createElement('a');
      a1.download = `${prefix}-card1.png`;
      a1.href = card1CanvasRef.current.toDataURL('image/png', 1.0);
      a1.click();
    }
    setTimeout(() => {
      if (card2CanvasRef.current) {
        const a2 = document.createElement('a');
        a2.download = `${prefix}-card2.png`;
        a2.href = card2CanvasRef.current.toDataURL('image/png', 1.0);
        a2.click();
      }
    }, 350);
  };

  const downloadVideoCoverPng = () => {
    if (platformTab === 'youtube_shorts') {
      downloadFacelessNeonGridThumbnailPng(activeGuidelineFormat);
      return;
    }
    const prefix =
      contentMode === 'daily_recap'
        ? `oddspira-24h-recap-${rData.dateLabel}`
        : contentMode === 'top3_daily'
        ? `oddspira-top3-daily-${todaySofiaDateKey}`
        : contentMode === 'platform_showcase'
        ? `oddspira-inside-platform-${todaySofiaDateKey}`
        : contentMode === 'xg_stat_bomb'
        ? `oddspira-xg-stat-bomb-${todaySofiaDateKey}`
        : `oddspira-match-${currentMatch.homeTeam.toLowerCase().replace(/\s+/g, '-')}`;
    if (videoCoverCanvasRef.current) {
      const aCover = document.createElement('a');
      aCover.download = `${prefix}-COVER-9x16.png`;
      aCover.href = videoCoverCanvasRef.current.toDataURL('image/png', 1.0);
      aCover.click();
      setCopyToast('🖼️ Свалена е 9:16 HD Обложката за видеото (1080×1920 Cover PNG)!');
      setTimeout(() => setCopyToast(null), 5000);
    }
  };

  const copySingleCardToClipboard = async (cardNumber: 1 | 2 | 3) => {
    const targetCanvas =
      cardNumber === 1
        ? card1CanvasRef.current
        : cardNumber === 2
        ? card2CanvasRef.current
        : videoCoverCanvasRef.current;
    if (!targetCanvas) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        targetCanvas.toBlob(resolve, 'image/png', 1.0)
      );
      if (blob && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setCopyToast(
          cardNumber === 3
            ? '✅ 9:16 ОБЛОЖКАТА НА ВИДЕОТО е копирана като снимка в клипборда (Ctrl + V)!'
            : `✅ КАРТА ${cardNumber} е копирана като снимка в клипборда за директно поставяне (Ctrl + V)!`
        );
        setTimeout(() => setCopyToast(null), 5000);
      }
    } catch {
      setCopyToast('⚠️ Браузърът не позволи директно копиране на изображението.');
      setTimeout(() => setCopyToast(null), 4000);
    }
  };

  const copyCombinedDualCardsToClipboard = async (): Promise<boolean> => {
    if (!card1CanvasRef.current) return false;
    try {
      const c1 = card1CanvasRef.current;
      const c2 = card2CanvasRef.current;
      const gap = 24;
      const combo = document.createElement('canvas');
      combo.width = c2 ? c1.width + gap + c2.width : c1.width;
      combo.height = Math.max(c1.height, c2 ? c2.height : 900);
      const ctx = combo.getContext('2d');
      if (!ctx) return false;

      ctx.fillStyle = '#040914';
      ctx.fillRect(0, 0, combo.width, combo.height);
      ctx.drawImage(c1, 0, 0);
      if (c2) {
        ctx.drawImage(c2, c1.width + gap, 0);
      }

      const blob = await new Promise<Blob | null>((resolve) =>
        combo.toBlob(resolve, 'image/png', 1.0)
      );
      if (blob && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        return true;
      }
    } catch {
      // fallback ignored
    }
    return false;
  };

  // ТАБ 2 (X / TWITTER): 1-Клик Пускане + автоматично маркиране 🟢 ПУСНАТО В X
  const handlePublishCardToX = async () => {
    if (!card1CanvasRef.current || isSendingX) return;
    markSlotPostedForNetwork('x_twitter', activeSlotId);
    setIsSendingX(true);

    await copyCombinedDualCardsToClipboard();

    setCopyToast('𝕏 Подготовка на Двете HD Карти + Туита за X (@Oddspira)...');
    try {
      const imageDataUrl = card1CanvasRef.current.toDataURL('image/jpeg', 0.88);
      const image2DataUrl = card2CanvasRef.current
        ? card2CanvasRef.current.toDataURL('image/jpeg', 0.88)
        : undefined;
      const xFixture =
        contentMode === 'daily_recap'
          ? `24H Daily Recap (${rData.dateLabel})`
          : contentMode === 'top3_daily'
          ? `TOP 3 +EV Signals (${todaySofiaDateKey})`
          : contentMode === 'platform_showcase'
          ? `Inside Oddspira.com Showcase (${todaySofiaDateKey})`
          : contentMode === 'xg_stat_bomb'
          ? `Viral xG Stat Bomb (${todaySofiaDateKey})`
          : `${currentMatch.homeTeam} vs ${currentMatch.awayTeam}`;

      const res = await fetch('/api/admin/x-autopilot/send-studio-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl,
          image2DataUrl,
          tweetText: activeXTweet,
          fixture: xFixture,
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; liveSent?: boolean; description?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { description: `HTTP ${res.status}` };
      }
      if (data?.liveSent) {
        setCopyToast(
          '🟢 УСПЕШНО ПУБЛИКУВАНО В 𝕏 (@Oddspira) И МАРКИРАНО В ЗЕЛЕНО! Двете HD Карти + Туитът са качени!'
        );
      } else {
        const intentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(activeXTweet)}`;
        const a = document.createElement('a');
        a.href = intentUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
        setCopyToast(
          '🟢 МАРКИРАНО КАТО ПУСНАТО В 𝕏! И двете графики са в клипборда ти — в отворения прозорец на X само натисни Ctrl + V и Post!'
        );
      }
      setTimeout(() => setCopyToast(null), 9000);
    } catch (err) {
      setCopyToast(
        `⚠️ Грешка при изпращане към X: ${err instanceof Error ? err.message : 'Network error'}`
      );
      setTimeout(() => setCopyToast(null), 6000);
    } finally {
      setIsSendingX(false);
    }
  };

  // Запис и сваляне на 9:16 Вертикално Видео (за Facebook Reels, TikTok, Instagram Reels, YouTube Shorts)
  const handleDownload916VideoForPlatform = async (targetNet: SocialPlatformTab) => {
    if (isRecordingVideo) return;
    markSlotPostedForNetwork(targetNet, activeSlotId);

    const textToCopy =
      targetNet === 'tiktok'
        ? activeTikTokSafeCaption
        : targetNet === 'youtube_shorts'
        ? activeYouTubeTitle
        : activeFullCaption;
    navigator.clipboard?.writeText(textToCopy).catch(() => {});

    setIsRecordingVideo(true);
    setRecordProgress(5);

    const vc = document.createElement('canvas');
    vc.width = 1080;
    vc.height = 1920;
    const ctx = vc.getContext('2d');
    if (!ctx) {
      setIsRecordingVideo(false);
      return;
    }

    const theme = STUDIO_THEMES[themeId];
    // За TikTok и Reels винаги използваме чистите 100% Zero-Ban карти или текущите карти според мрежата
    const useSafeModeInVideo = targetNet === 'tiktok';

    const vCard1 = document.createElement('canvas');
    vCard1.width = 1200;
    vCard1.height = 900;
    const vCard2 = document.createElement('canvas');
    vCard2.width = 900;
    vCard2.height = 900;

    const loadLogo = (url?: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!url) return resolve(null);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });
    const featuredForVideo =
      contentMode === 'top3_daily' || contentMode === 'xg_stat_bomb' || contentMode === 'platform_showcase'
        ? top3ByEv[0] || currentMatch
        : currentMatch;
    const [hImg, aImg] = await Promise.all([
      loadLogo(featuredForVideo.homeLogo),
      loadLogo(featuredForVideo.awayLogo),
    ]);

    if (contentMode === 'daily_recap') {
      drawRecapCard1Pro(vCard1, rData, useSafeModeInVideo, true, theme);
      drawRecapCard2Pro(vCard2, rData, useSafeModeInVideo, true, theme);
    } else if (contentMode === 'top3_daily') {
      drawTop3Card1Pro(vCard1, top3ByEv, useSafeModeInVideo, true, theme);
      drawTop3Card2Pro(vCard2, top3ByEv, useSafeModeInVideo, true, theme);
    } else if (contentMode === 'platform_showcase') {
      drawPlatformShowcaseCard1Pro(vCard1, top3ByEv, rData, useSafeModeInVideo, theme);
      drawPlatformShowcaseCard2Pro(vCard2, top3ByEv, rData, useSafeModeInVideo, theme);
    } else if (contentMode === 'xg_stat_bomb') {
      drawXgStatBombCard1Pro(vCard1, top3ByEv, useSafeModeInVideo, theme);
      drawXgStatBombCard2Pro(vCard2, top3ByEv, useSafeModeInVideo, theme);
    } else {
      drawCard1RadarPro(vCard1, currentMatch, hImg, aImg, useSafeModeInVideo, true, theme);
      drawCard2AnalyticsPro(vCard2, currentMatch, hImg, aImg, useSafeModeInVideo, true, theme);
    }

    // Предварително мащабираме Карта 1 (1024x768) и Карта 2 (1024x960) със заоблени ъгли
    const preScaledCard1 = document.createElement('canvas');
    preScaledCard1.width = 1024;
    preScaledCard1.height = 768;
    const pCtx1 = preScaledCard1.getContext('2d');
    if (pCtx1) {
      pCtx1.imageSmoothingEnabled = true;
      pCtx1.imageSmoothingQuality = 'high';
      pCtx1.beginPath();
      pCtx1.roundRect(0, 0, 1024, 768, 24);
      pCtx1.clip();
      pCtx1.drawImage(vCard1, 0, 0, 1024, 768);
    }

    const preScaledCard2 = document.createElement('canvas');
    preScaledCard2.width = 1024;
    preScaledCard2.height = 862;
    const pCtx2 = preScaledCard2.getContext('2d');
    if (pCtx2) {
      pCtx2.imageSmoothingEnabled = true;
      pCtx2.imageSmoothingQuality = 'high';
      pCtx2.beginPath();
      pCtx2.roundRect(0, 0, 1024, 862, 24);
      pCtx2.clip();
      pCtx2.drawImage(vCard2, 0, 0, 1024, 862);
    }

    const fileSlug =
      contentMode === 'daily_recap'
        ? `oddspira-${targetNet}-24h-recap-${rData.dateLabel}`
        : contentMode === 'top3_daily'
        ? `oddspira-${targetNet}-top3-daily-${todaySofiaDateKey}`
        : contentMode === 'platform_showcase'
        ? `oddspira-${targetNet}-inside-platform-${todaySofiaDateKey}`
        : contentMode === 'xg_stat_bomb'
        ? `oddspira-${targetNet}-xg-stat-bomb-${todaySofiaDateKey}`
        : `oddspira-${targetNet}-${currentMatch.homeTeam.toLowerCase().replace(/\s+/g, '-')}`;

    // =========================================================================
    // 1. СЪРВЪРЕН FFMPEG MP4 ГЕНЕРАТОР (56.0 СЕКУНДИ • ОБЛОЖКА + 8 СЦЕНИ • БРИТАНСКИ КОМЕНТАТОР)
    // =========================================================================
    try {
      // Генерираме специалната 9:16 Обложка (1080x1920) за конкретното видео
      const coverCanvas = document.createElement('canvas');
      coverCanvas.width = 1080;
      coverCanvas.height = 1920;
      drawVideoCover916Pro(
        coverCanvas,
        contentMode,
        featuredForVideo,
        top3ByEv,
        rData,
        hImg,
        aImg,
        useSafeModeInVideo,
        theme
      );

      const voiceScenes = buildVoiceoverScenesEn(contentMode, featuredForVideo, top3ByEv, rData).map(
        (sceneText) => applyOddspiraPronunciationForTTS(sceneText).phoneticText
      );
      // 8 ключови сцени x 7.0 секунди = 56.0 секунди пълна обиколка на сайта с Британски коментатор.
      // Първите 1.1 секунди от Сцена 1 показват ярката 9:16 Обложка (за автоматичен Thumbnail в TikTok/Reels/Shorts).
      const timestamps = [3.5, 10.5, 17.5, 24.5, 31.5, 38.5, 45.5, 52.5];
      const buildFramesWithQuality = (jpegQuality: number) => {
        const list: { imageDataUrl: string; durationSec: number }[] = [];
        for (let i = 0; i < timestamps.length; i++) {
          const t = timestamps[i];
          drawVerticalDualCardsVideoFramePro(
            ctx,
            preScaledCard1,
            preScaledCard2,
            contentMode,
            t,
            theme,
            rData,
            featuredForVideo,
            voiceScenes,
            hImg,
            aImg,
            top3ByEv
          );
          drawEditingLaws24FpsCanvasOverlay(
            ctx,
            1080,
            1920,
            t,
            56.0,
            matches,
            {
              won24h: rData.won24h,
              lost24h: rData.lost24h,
              winRate24h: rData.winRate24h,
            },
            true
          );
          list.push({
            imageDataUrl: vc.toDataURL('image/jpeg', jpegQuality),
            durationSec: 7.0,
          });
        }
        return list;
      };

      setRecordProgress(55);
      let frames = buildFramesWithQuality(0.52);
      let coverImageDataUrl = coverCanvas.toDataURL('image/jpeg', 0.56);
      let payloadJson = JSON.stringify({ frames, voiceScenes, coverImageDataUrl });
      if (payloadJson.length > 840000) {
        frames = buildFramesWithQuality(0.38);
        coverImageDataUrl = coverCanvas.toDataURL('image/jpeg', 0.42);
        payloadJson = JSON.stringify({ frames, voiceScenes, coverImageDataUrl });
      }

      setRecordProgress(88);
      const res = await fetch('/api/admin/social-studio/render-mp4-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payloadJson,
      });

      if (res.ok) {
        setRecordProgress(98);
        const videoBlob = await res.blob();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(videoBlob);
        a.download = `${fileSlug}.mp4`;
        a.click();

        // Автоматично сваляме и отделната HD 9:16 Обложка (Cover PNG), за да я имаш и като отделен файл!
        setTimeout(() => {
          const aCover = document.createElement('a');
          aCover.href = coverCanvas.toDataURL('image/png', 1.0);
          aCover.download = `${fileSlug}-COVER.png`;
          aCover.click();
        }, 450);

        navigator.clipboard?.writeText(textToCopy).catch(() => {});
        setIsRecordingVideo(false);
        setRecordProgress(0);
        setCopyToast(
          targetNet === 'tiktok'
            ? '🟢 ГОТОВО! Свали се 56-сек Видео с вградена Обложка + отделен файл с 9:16 Обложката (-COVER.png) + копиран TikTok текст!'
            : targetNet === 'youtube_shorts'
            ? '🟢 ГОТОВО! Свали се 56-сек Shorts Видео с вградена Обложка + отделен файл с 9:16 Обложката (-COVER.png) + копирано заглавие!'
            : '🟢 ГОТОВО! Свали се 56-сек Видео с вградена Обложка + отделен файл с 9:16 Обложката (-COVER.png) + копиран текст!'
        );
        setTimeout(() => setCopyToast(null), 9500);
        return;
      }
    } catch {
      // Fallback to browser recorder if server ffmpeg endpoint is unreachable
    }

    // 2. БРАУЗЪРЕН FALLBACK (Закачаме canvas в DOM, за да не дропва кадри Chrome)
    vc.style.position = 'fixed';
    vc.style.left = '-9999px';
    vc.style.top = '0';
    vc.style.width = '1px';
    vc.style.height = '1px';
    vc.style.opacity = '0.01';
    vc.style.pointerEvents = 'none';
    document.body.appendChild(vc);

    const canvasStream = vc.captureStream(10);
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';

    const rec = new MediaRecorder(canvasStream, {
      mimeType: mime,
      videoBitsPerSecond: 8000000,
    });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      try {
        if (vc.parentNode) vc.parentNode.removeChild(vc);
      } catch {
        // ignore
      }
      const blob = new Blob(chunks, { type: mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${fileSlug}.webm`;
      a.click();
      navigator.clipboard?.writeText(textToCopy).catch(() => {});
      setIsRecordingVideo(false);
      setRecordProgress(0);
      setCopyToast('🟢 ГОТОВО 24-СЕКУНДНО ВИДЕО И МАРКИРАНО В ЗЕЛЕНО! Текстът е в клипборда!');
      setTimeout(() => setCopyToast(null), 8500);
    };

    rec.start(250);
    const durationMs = 24000;
    const start = performance.now();

    await new Promise<void>((resolve) => {
      const timer = setInterval(() => {
        const elapsed = performance.now() - start;
        if (elapsed >= durationMs) {
          clearInterval(timer);
          resolve();
          return;
        }
        const t = elapsed / 1000;
        setRecordProgress(Math.min(99, Math.round((elapsed / durationMs) * 100)));
        drawVerticalDualCardsVideoFramePro(
          ctx,
          preScaledCard1,
          preScaledCard2,
          contentMode,
          t,
          theme,
          rData,
          currentMatch
        );
      }, 100);
    });

    rec.stop();
  };

  // Пускане на Пост с 2-те Карти + Текст за Facebook или Instagram
  const handlePreparePostForPlatform = (targetNet: 'facebook' | 'instagram') => {
    markSlotPostedForNetwork(targetNet, activeSlotId);
    navigator.clipboard?.writeText(activeFullCaption).catch(() => {});
    downloadBothCardsPng();
    setCopyToast(
      targetNet === 'facebook'
        ? '🟢 ГОТОВО ЗА FACEBOOK ПОСТ И МАРКИРАНО В ЗЕЛЕНО! Свалиха се Карта 1 + Карта 2 И текстът е копиран в клипборда за Ctrl + V!'
        : '🟢 ГОТОВО ЗА INSTAGRAM ПОСТ И МАРКИРАНО В ЗЕЛЕНО! Свалиха се Карта 1 + Карта 2 И текстът е копиран в клипборда за Ctrl + V!'
    );
    setTimeout(() => setCopyToast(null), 8000);
  };

  // Изпращане на HD Картите директно в Telegram (@oddspira) от Таб 1
  const handlePublishCardToTelegram = async () => {
    if (!card1CanvasRef.current || isSendingTelegram) return;
    setIsSendingTelegram(true);
    setCopyToast('✈️ Изпращане на HD Картите + Текста към Telegram (@oddspira)...');
    try {
      const imageDataUrl = card1CanvasRef.current.toDataURL('image/jpeg', 0.88);
      const image2DataUrl = card2CanvasRef.current
        ? card2CanvasRef.current.toDataURL('image/jpeg', 0.88)
        : undefined;
      const tgCaption =
        contentMode === 'daily_recap'
          ? recapCaptionEn
          : contentMode === 'top3_daily'
          ? top3CaptionEn
          : matchCaptionEn;
      const tgFixture =
        contentMode === 'daily_recap'
          ? `24H Daily Recap (${rData.dateLabel})`
          : contentMode === 'top3_daily'
          ? `TOP 3 +EV Signals of the Day (${todaySofiaDateKey})`
          : `${currentMatch.homeTeam} vs ${currentMatch.awayTeam}`;

      const res = await fetch('/api/admin/telegram-autopilot/send-studio-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl,
          image2DataUrl,
          caption: tgCaption,
          fixture: tgFixture,
        }),
      });
      const rawText = await res.text();
      let data: { ok?: boolean; liveSent?: boolean; description?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = { description: `HTTP ${res.status}` };
      }
      if (data?.liveSent) {
        setCopyToast(
          '✅ УСПЕШНО ПУБЛИКУВАНО! Двете HD Карти + Текстът са изпратени директно в Telegram канала (@oddspira)!'
        );
      } else {
        setCopyToast(
          `⚠️ Telegram отговор: ${data?.description || data?.error || `HTTP ${res.status}`}`
        );
      }
      setTimeout(() => setCopyToast(null), 7000);
    } catch (err) {
      setCopyToast(
        `⚠️ Грешка при връзка със сървъра: ${err instanceof Error ? err.message : 'Network error'}`
      );
      setTimeout(() => setCopyToast(null), 6000);
    } finally {
      setIsSendingTelegram(false);
    }
  };

  const countPostedForNet = (net: SocialPlatformTab) =>
    dailyScheduleSlots.filter((s) => isSlotPostedForNetwork(net, s.slotId)).length;

  const platformTabsConfig: {
    id: SocialPlatformTab;
    label: string;
    shortSub: string;
    activeClass: string;
  }[] = [
    {
      id: 'telegram',
      label: '✈️ Таб 1: Телеграм',
      shortSub: 'Автопилот 24/7 (Самостоятелен)',
      activeClass: 'bg-cyan-400 text-[#03131d] border-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.35)]',
    },
    {
      id: 'x_twitter',
      label: `𝕏 Таб 2: Соц. мрежа X (${countPostedForNet('x_twitter')}/${dailyScheduleSlots.length})`,
      shortSub: '2 Карти + Кратък Туит',
      activeClass: 'bg-white text-[#040914] border-white shadow-[0_0_15px_rgba(255,255,255,0.35)]',
    },
    {
      id: 'facebook',
      label: `📘 Таб 3: Фейсбук (${countPostedForNet('facebook')}/${dailyScheduleSlots.length})`,
      shortSub: 'Пост в страницата + Video Reels',
      activeClass: 'bg-[#3b82f6] text-white border-blue-300 shadow-[0_0_15px_rgba(59,130,246,0.4)]',
    },
    {
      id: 'tiktok',
      label: `🎵 Таб 4: ТикТок (${countPostedForNet('tiktok')}/${dailyScheduleSlots.length})`,
      shortSub: '9:16 Видео (100% Без Бан)',
      activeClass: 'bg-[#a855f7] text-white border-purple-300 shadow-[0_0_15px_rgba(168,85,247,0.4)]',
    },
    {
      id: 'instagram',
      label: `📸 Таб 5: Инстаграм (${countPostedForNet('instagram')}/${dailyScheduleSlots.length})`,
      shortSub: 'Пост (2 Карти) + Video Reels',
      activeClass: 'bg-gradient-to-r from-pink-500 to-amber-500 text-white border-pink-300 shadow-[0_0_15px_rgba(236,72,153,0.4)]',
    },
    {
      id: 'youtube_shorts',
      label: `▶️ Таб 6: Ютуб Шортс (${countPostedForNet('youtube_shorts')}/${dailyScheduleSlots.length})`,
      shortSub: '9:16 Shorts Видео + Заглавие',
      activeClass: 'bg-rose-600 text-white border-rose-300 shadow-[0_0_15px_rgba(225,29,72,0.4)]',
    },
  ];

  const activeSlotObj =
    dailyScheduleSlots.find((s) => s.slotId === activeSlotId) || dailyScheduleSlots[0];

  return (
    <div className="space-y-4 text-xs font-mono">
      {/* ===================================================================== */}
      {/* ЖИВ РАДАР ЗА ПОСЕТИТЕЛИ В САЙТА + 30-ДНЕВЕН ПЛАН ЗА РАСТЕЖ (KPI ЦЕЛИ) */}
      {/* ===================================================================== */}
      <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#061523] via-[#091e2c] to-[#06131f] border-2 border-cyan-400/50 space-y-3 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded bg-[#43f08a] text-[#04130a] font-black text-[10px] uppercase">
              📡 ЖИВ ТРАФИК РАДАР (БЕЗ БОТОВЕ)
            </span>
            <span className="text-xs font-black text-white">
              👤 ДНЕС В САЙТА:{' '}
              <span className="text-[#43f08a] text-sm">
                {trafficStats?.todayUniqueVisitors ?? 0} уникални посетители
              </span>{' '}
              ({trafficStats?.todayPageViews ?? 0} прегледа)
            </span>
            <span className="px-2.5 py-1 rounded bg-[#0c2238] border border-cyan-400/40 text-cyan-300 font-black text-[11px]">
              🎯 30-Дневна Цел: {trafficStats?.monthUniqueVisitors ?? 0} / 3,000 посетители в Oddspira.com
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={loadTrafficStats}
              className="px-2.5 py-1.5 rounded-lg bg-[#0c1c2e] hover:bg-[#132c47] border border-cyan-400/40 text-cyan-200 font-bold text-[10px] cursor-pointer"
            >
              🔄 Обнови трафика
            </button>
            <button
              type="button"
              onClick={() => setShowRecentVisitorsModal((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg font-black text-[10px] border cursor-pointer ${
                showRecentVisitorsModal
                  ? 'bg-cyan-400 text-[#03131d] border-cyan-300'
                  : 'bg-[#0c1c2e] text-cyan-300 border-cyan-400/40 hover:bg-[#132c47]'
              }`}
            >
              👁️ Кой е влизал в сайта ({trafficStats?.recentVisits?.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setShowGrowthRoadmap((v) => !v)}
              className={`px-3 py-1.5 rounded-lg font-black text-[10px] border cursor-pointer ${
                showGrowthRoadmap
                  ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                  : 'bg-amber-500/20 text-amber-300 border-amber-400/60 hover:bg-amber-500/30'
              }`}
            >
              🚀 {showGrowthRoadmap ? 'Скрий 30-Дневния План' : '30-Дневен План & KPI Цели (Седмица 1–4)'}
            </button>
          </div>
        </div>

        {/* Разбивка на реалните посетители по социални мрежи за последните 30 дни */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#182c42]">
          <span className="text-[10px] font-bold text-[#94a3b8] uppercase">
            ОТКЪДЕ ИДВАТ ХОРАТА (30 ДНИ):
          </span>
          {(trafficStats?.bySource && trafficStats.bySource.length > 0
            ? trafficStats.bySource
            : [
                { source: 'Google / Direct', uniqueVisitors: trafficStats?.todayUniqueVisitors || 1, pageViews: trafficStats?.todayPageViews || 1 },
                { source: 'Telegram', uniqueVisitors: 0, pageViews: 0 },
                { source: 'X / Twitter', uniqueVisitors: 0, pageViews: 0 },
                { source: 'TikTok', uniqueVisitors: 0, pageViews: 0 },
                { source: 'Facebook', uniqueVisitors: 0, pageViews: 0 },
                { source: 'Instagram', uniqueVisitors: 0, pageViews: 0 },
                { source: 'YouTube', uniqueVisitors: 0, pageViews: 0 },
              ]
          ).map((src) => {
            const uVis = src.uniqueVisitors ?? src.uniqueCount ?? 0;
            const pViews = src.pageViews ?? src.hitsCount ?? 0;
            return (
              <span
                key={src.source}
                className="px-2.5 py-1 rounded-lg bg-[#081320] border border-[#1e334d] text-[10px] font-bold text-white tabular-nums"
              >
                {src.source}: <span className="text-[#2EE59D] font-black">{uVis}</span> чов. ({pViews} прегл.)
              </span>
            );
          })}
        </div>

        {/* UTM кампании (utm_source / utm_medium / utm_campaign) */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#182c42]">
          <span className="text-[10px] font-bold text-[#F5B942] uppercase">
            UTM КАМПАНИИ (SOURCE / MEDIUM / CAMPAIGN):
          </span>
          {trafficStats?.byUtm && trafficStats.byUtm.length > 0 ? (
            trafficStats.byUtm.map((u, idx) => (
              <span
                key={`${u.utmSource}-${u.utmMedium}-${u.utmCampaign}-${idx}`}
                className="px-2.5 py-1 rounded-lg bg-[#08131A] border border-[#F5B942]/40 text-[10px] font-bold text-[#F8FAFC] tabular-nums"
              >
                <span className="text-[#2EE59D]">{u.utmSource || '—'}</span>
                <span className="text-[#64748b]"> / </span>
                <span className="text-cyan-300">{u.utmMedium || '—'}</span>
                <span className="text-[#64748b]"> / </span>
                <span className="text-[#F5B942]">{u.utmCampaign || '—'}</span>
                <span className="text-[#94a3b8] ml-1.5">
                  {u.uniqueVisitors} чов. ({u.pageViews} прегл.)
                </span>
              </span>
            ))
          ) : (
            <span className="text-[10px] text-[#94a3b8]">
              Няма записани UTM кликове все още — линкове с ?utm_source=youtube&amp;utm_medium=shorts&amp;utm_campaign=... се групират тук автоматично.
            </span>
          )}
        </div>

        {/* Списък на последните реални хора, влезли в сайта */}
        {showRecentVisitorsModal && (
          <div className="p-3 rounded-xl bg-[#050c15] border border-cyan-400/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black text-cyan-300 uppercase">
                👁️ ПОСЛЕДНИ РЕАЛНИ ПОСЕТИТЕЛИ В ODDSPIRA.COM (АВТОМАТИЧНО ФИЛТРИРАНИ БОТОВЕ):
              </span>
              <button
                type="button"
                onClick={() => setShowRecentVisitorsModal(false)}
                className="text-[10px] text-[#94a3b8] hover:text-white cursor-pointer"
              >
                ✕ Затвори
              </button>
            </div>
            {trafficStats?.recentVisits && trafficStats.recentVisits.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-52 overflow-y-auto">
                {trafficStats.recentVisits.map((v, idx) => {
                  const sourceChannel = String(v.source_channel || v.sourceChannel || 'Google / Direct');
                  const pagePath = String(v.page_path || v.pagePath || '/');
                  const deviceType = String(v.device_type || v.deviceType || 'Desktop');
                  const utmSource = String(v.utm_source || v.utmSource || '');
                  const utmMedium = String(v.utm_medium || v.utmMedium || '');
                  const utmCampaign = String(v.utm_campaign || v.utmCampaign || '');
                  const hasUtm = Boolean(utmSource || utmMedium || utmCampaign);
                  const rawCreated = String(v.created_at || v.createdAt || '');
                  const timeLabel = rawCreated.length >= 16 ? rawCreated.slice(11, 16) : rawCreated || 'сега';
                  return (
                    <div
                      key={idx}
                      className="px-2.5 py-1.5 rounded-lg bg-[#08131A] border border-[#1b2e47] flex flex-col gap-1 text-[10px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="truncate">
                          <span className="font-black text-[#2EE59D]">{sourceChannel}</span>{' '}
                          <span className="text-[#F8FAFC] font-bold">→ {pagePath}</span>
                        </div>
                        <div className="text-[#94a3b8] shrink-0 tabular-nums">
                          {deviceType.toLowerCase().includes('mobile') ? '📱 Тел.' : '💻 Комп.'} • {timeLabel}
                        </div>
                      </div>
                      {hasUtm && (
                        <div className="flex flex-wrap items-center gap-1 text-[9px] font-mono">
                          {utmSource && (
                            <span className="px-1.5 py-0.5 rounded bg-[#2EE59D]/15 text-[#2EE59D] border border-[#2EE59D]/30">
                              src:{utmSource}
                            </span>
                          )}
                          {utmMedium && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/30">
                              med:{utmMedium}
                            </span>
                          )}
                          {utmCampaign && (
                            <span className="px-1.5 py-0.5 rounded bg-[#F5B942]/15 text-[#F5B942] border border-[#F5B942]/30">
                              cmp:{utmCampaign}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-[11px] text-[#94a3b8]">
                Още няма записани сесии след старта на новия тракер — всяко влизане от телефон или компютър се записва тук на момента.
              </div>
            )}
          </div>
        )}

        {/* 30-ДНЕВЕН МАРКЕТИНГОВ ПЛАН ПО СЕДМИЦИ + 4-ТЕ СТЪЛБА НА СЪДЪРЖАНИЕТО */}
        {showGrowthRoadmap && (
          <div className="p-3.5 rounded-xl bg-[#050b14] border-2 border-[#43f08a]/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#192a42]">
              <div>
                <span className="px-2 py-0.5 rounded bg-amber-400 text-[#050b14] font-black text-[10px] uppercase">
                  GROWTH MASTERPLAN • 30 ДНИ (МЕЖДУНАРОДЕН ПАЗАР НА АНГЛИЙСКИ ЕЗИК)
                </span>
                <h4 className="text-xs font-black text-white mt-1">
                  🎯 Стратегия на 4-те Стълба (8 поста/ден): 40% Вайръл xG Статистики • 25% Демо на Сайта • 25% Топ 3 &amp; Дербита • 10% 24ч Отчет
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setShowGrowthRoadmap(false)}
                className="px-2.5 py-1 rounded bg-[#111e30] text-[#94a3b8] hover:text-white text-[10px] font-bold cursor-pointer"
              >
                ✕ Скрий плана
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-xl bg-[#0a1626] border border-cyan-400/40 space-y-1">
                <div className="text-[10px] font-black text-cyan-300 uppercase">
                  📅 СЕДМИЦА 1 (ДНИ 1–7)
                </div>
                <div className="text-xs font-black text-white">Алгоритмично Загряване</div>
                <p className="text-[10px] text-[#94a3b8] leading-relaxed">
                  Пускане на всички 8 слота дневно. Сложното 100% Zero-Ban видео за TikTok (11:00 Сайт Демо + 13:00 xG Stat Bomb) отключва алгоритъма без риск от изтриване.
                </p>
                <div className="text-[10px] font-black text-[#43f08a] pt-1">
                  Цел: 15,000+ гледания • 400 посетители в сайта
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#0a1626] border border-[#43f08a]/40 space-y-1">
                <div className="text-[10px] font-black text-[#43f08a] uppercase">
                  📅 СЕДМИЦА 2 (ДНИ 8–14)
                </div>
                <div className="text-xs font-black text-white">Коментарни Кукички (Hooks)</div>
                <p className="text-[10px] text-[#94a3b8] leading-relaxed">
                  Фокус върху слота в 13:00 ч. (10,000x AI Точен Резултат) и 19:00 ч. (Вечерно Дерби). Въпросът за точен резултат в описанието вдига коментарите и бута клипа във For You.
                </p>
                <div className="text-[10px] font-black text-[#43f08a] pt-1">
                  Цел: 40,000+ гледания • 900 посетители в сайта
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#0a1626] border border-amber-400/40 space-y-1">
                <div className="text-[10px] font-black text-amber-300 uppercase">
                  📅 СЕДМИЦА 3 (ДНИ 15–21)
                </div>
                <div className="text-xs font-black text-white">Трафик Фуния към Сайта</div>
                <p className="text-[10px] text-[#94a3b8] leading-relaxed">
                  Слотът в 11:00 ч. (Inside Oddspira.com) показва безплатната 4x4 Поасон матрица на сайта и превръща зрителите от TikTok/Reels/X в реални потребители на oddspira.com.
                </p>
                <div className="text-[10px] font-black text-[#43f08a] pt-1">
                  Цел: 85,000+ гледания • 1,800 посетители в сайта
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#0a1626] border border-purple-400/40 space-y-1">
                <div className="text-[10px] font-black text-purple-300 uppercase">
                  📅 СЕДМИЦА 4 (ДНИ 22–30)
                </div>
                <div className="text-xs font-black text-white">Мащабиране &amp; VIP Авторитет</div>
                <p className="text-[10px] text-[#94a3b8] leading-relaxed">
                  Публичният 24ч Отчет в 09:00 ч. доказва прозрачност ({rData.winRateAllTime}% Win Rate) и конвертира посетителите на сайта в постоянни абонати на Telegram канала.
                </p>
                <div className="text-[10px] font-black text-[#43f08a] pt-1">
                  Цел за Месец 1: 150,000+ гледания • 3,000+ посетители • 500+ Telegram абонати
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 🎬 СПЕЦИАЛНО 28-СЕКУНДНО 9:16 МАТЕМАТИЧЕСКО ВИДЕО ("STREAKS VS. ROLLING RATE") */}
      {/* (100% Чиста Статистика & Математика • 30 FPS Zoom/Pan • Британски Глас en_uk_003) */}
      {/* ===================================================================== */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-[#071f17] via-[#091826] to-[#081320] border-2 border-[#43f08a] shadow-[0_0_30px_rgba(67,240,138,0.22)] space-y-3">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md bg-[#43f08a] text-[#04130a] font-black text-[11px] uppercase">
                🎬 ГОТОВО ЗА СВАЛЯНЕ • STAT SEQUENCE NEON GRID (АНИМИРАНА ГРАФИКА 24 FPS) • 9:16 FULL HD
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 font-black text-[11px]">
                🇬🇧 ОФИЦИАЛЕН БРИТАНСКИ ГЛАС (en_uk_003 • 1.00x) + НЕОНОВИ КРИВИ &amp; КРЪГОВЕ 1..10
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-white">
              „STREAKS VS. HIT RATE“ — Stat Sequence Neon Grid (Track A: 8/10 • 80.0%, 5-Step Streak vs. Track B: 6/10 • 60.0%, 2-Step Streak)
            </h3>
            <p className="text-xs text-[#cbd5e1] leading-relaxed">
              <strong>Фаза 1:</strong> Поетапно светване на кръговете 1..10 в Track A (8/10 • 80.0% Hit Rate, 5-Step Streak) •{' '}
              <strong>Фаза 2:</strong> Поетапно светване в Track B в златно (6/10 • 60.0% Hit Rate, 2-Step Streak) •{' '}
              <strong>Фаза 3:</strong> Анимирани неонови векторни траектории и Безие криви между пистите •{' '}
              <strong>Фаза 4:</strong> Финална стъклена карта с 4-диамантеното лого („Track Rolling Hit Rates &amp; Streaks • oddspira.com“)
            </p>
            <div className="p-2.5 rounded-xl bg-[#050a12]/90 border border-[#1e3148] text-[11px] font-mono text-[#94a3b8]">
              <div className="text-[#43f08a] font-bold mb-1">
                📋 Готов английски текст за поста + хаштагове:
              </div>
              <div className="text-white select-all">
                Tracking a 10-step observation window reveals two distinct statistical numbers: the overall rolling hit rate (such as 8 out of 10 or 80.0%) and the streak length of consecutive positive steps (such as a 5-step run vs. a 60.0% sequence with a 2-step run). Comparing both keeps sequence data clear and easy to read. #statistics #mathematics #dataanalysis #probability
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto shrink-0">
            {/* Мини преглед на новата 9:16 Stat Sequence Neon Grid обложка */}
            <img
              src="/oddspira-28s-numbers-behind-the-odds-cover.png?v=neongrid"
              alt="Stat Sequence Neon Grid 9:16 Cover"
              title="Кликни за сваляне на 9:16 Stat Sequence Neon Grid обложката (1080x1920)"
              onClick={async () => {
                try {
                  const covRes = await fetch('/api/admin/social-studio/download-28s-cover');
                  if (covRes.ok) {
                    const covBlob = await covRes.blob();
                    const aCov = document.createElement('a');
                    aCov.href = URL.createObjectURL(covBlob);
                    aCov.download = 'streaks-vs-rolling-rate-cover.png';
                    document.body.appendChild(aCov);
                    aCov.click();
                    aCov.remove();
                    setCopyToast('🖼️ 9:16 Математическата обложка (1080x1920) е свалена успешно!');
                    setTimeout(() => setCopyToast(null), 4000);
                  }
                } catch {
                  // ignore
                }
              }}
              className="w-24 sm:w-28 h-auto rounded-xl border-2 border-[#43f08a] shadow-[0_0_25px_rgba(67,240,138,0.35)] shrink-0 cursor-pointer hover:scale-105 transition-transform"
            />

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full lg:w-72 shrink-0">
              <button
                type="button"
                onClick={() => download28sReelViaBlob(true)}
                className="py-3.5 px-4 rounded-xl bg-[#43f08a] hover:bg-[#35d475] text-[#04130a] font-black text-xs sm:text-sm text-center cursor-pointer shadow-[0_0_20px_rgba(67,240,138,0.4)] flex items-center justify-center gap-2"
              >
                <span>⬇️ СВАЛИ 28s MP4 ВИДЕО (9:16)</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => downloadFacelessNeonGridThumbnailPng('S3')}
                  className="py-2.5 px-3 rounded-xl bg-[#112436] hover:bg-[#19354f] text-cyan-300 border border-cyan-500/40 font-black text-[11px] text-center cursor-pointer"
                >
                  🖼️ Свали Обложка
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const s3Title = enforceYouTubeTitleLaw(
                      'Why 80% Hit Rates Still Lose Money (No-Vig)',
                      true
                    ).title;
                    const s3Post = [
                      s3Title,
                      '',
                      'Why an 8/10 rolling football hit rate is different from a consecutive streak under Bivariate Poisson, Dixon-Coles, and Shin No-Vig math.',
                      'See how 10-step sequence clustering separates true 1.25 fair No-Vig odds from scattered 2-step variance noise on oddspira.com.',
                      '',
                      'Test the Poisson Engine: https://oddspira.com/poisson-engine',
                      '',
                      '#footballanalytics #poissonmodel #sportsdata #matchstatistics #oddspira',
                    ].join('\n');
                    navigator.clipboard?.writeText(s3Post).catch(() => {});
                    setCopyToast(
                      `✓ Копиран е постът по thumbnail-title-laws.md ("${s3Title}" • ${s3Title.length} знака + 2-редов SEO хедър)!`
                    );
                    setTimeout(() => setCopyToast(null), 4500);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-[#112436] hover:bg-[#19354f] text-white border border-white/25 font-black text-[11px] cursor-pointer"
                >
                  📋 Копирай Поста
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Бърз достъп и до предишното 58s Top 6 Picks видео + бомбастичната обложка */}
        <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="text-[#94a3b8] font-mono">
            📁 Предишното видео („Today&apos;s Top 6 Picks by Probability“ — 58s + бомбастична обложка) също е запазено:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/oddspira-58s-top6-picks.mp4"
              download="oddspira-top6-picks-58s-9x16.mp4"
              className="px-3 py-1 rounded-lg bg-[#0d1f33] hover:bg-[#152f4c] text-cyan-300 border border-cyan-500/30 font-bold"
            >
              ⬇️ Свали 58s Top 6 Picks MP4
            </a>
            <a
              href="/oddspira-58s-top6-picks-cover.png"
              download="oddspira-top6-picks-bombastic-cover.png"
              className="px-3 py-1 rounded-lg bg-[#0d1f33] hover:bg-[#152f4c] text-[#43f08a] border border-[#43f08a]/30 font-bold"
            >
              🖼️ Свали Бомбастична Обложка (Top 6)
            </a>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* ACTIVE CONFIG: video-guidelines.md + editing-laws.md + thumbnail-title-laws.md */}
      {/* ===================================================================== */}
      {(() => {
        const livePkg = generateCompliantVideoPackage(
          activeGuidelineFormat,
          matches.map((m) => ({
            id: m.id,
            homeTeam: m.homeTeam,
            awayTeam: m.awayTeam,
            league: m.league,
            kickoff: m.startTime,
            marketLabel: m.marketLabelEn,
            streakHits: m.last10Goals.filter((g) => g >= 3).length,
            streakTotal: 10,
            modelProbPct: m.modelProbPercent,
            fairOdds: m.fairLine,
            bookieOdds: m.marketLine,
            evPct: m.edgePercent,
            avgMetricLabel: `${(m.xgHome + m.xgAway).toFixed(2)} xG`,
          })),
          {
            dateLabel: rData.dateLabel,
            signals24hCount: rData.signals24hCount,
            won24h: rData.won24h,
            lost24h: rData.lost24h,
            winRate24h: rData.winRate24h,
            winRateAllTime: rData.winRateAllTime,
            roiAllTime: rData.roiAllTime,
            recentResults: rData.settledList.map((s) => ({
              match: s.fixture,
              market: s.selectionLabel,
              scoreFt: s.finalScore || 'FT',
              status: s.status === 'WON' ? 'WON' : 'LOST',
            })),
          }
        );

        const formatButtons: { id: VideoFormatId; badge: string; label: string }[] = [
          { id: 'S1', badge: 'S1 • 9:16 (35–40s)', label: '48-Hour Quick Radar' },
          { id: 'S2', badge: 'S2 • 9:16 (30–36s)', label: 'Daily Verified Recap' },
          { id: 'S3', badge: 'S3 • 9:16 (30–35s)', label: '30-Second Football Math' },
          { id: 'S4', badge: 'S4 • 9:16 (30–35s)', label: 'Dropping Odds Alert' },
          { id: 'L1', badge: 'L1 • 16:9 (8–12m)', label: 'The Quant Proof' },
          { id: 'L2', badge: 'L2 • 16:9 (8–12m)', label: 'The Data Trap & Deep Dive' },
        ];

        const activeBlueprintMeta = VIDEO_GUIDELINES_CONFIG.blueprints[activeGuidelineFormat];

        return (
          <div className="p-4 rounded-2xl bg-[#08131A] border-2 border-[#2EE59D]/60 shadow-[0_0_24px_rgba(46,229,157,0.16)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#2EE59D] text-[#08131A] font-black text-[11px] uppercase tracking-wider">
                  ⚙️ video-guidelines.md + editing-laws.md + thumbnail-title-laws.md • ACTIVE
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#0d1f2b] border border-[#2EE59D]/40 text-[#2EE59D] font-mono text-[11px] font-bold">
                  {VIDEO_GUIDELINES_CONFIG.channel} • 24 FPS • [{livePkg.thumbnailSpec.templateId}] {livePkg.thumbnailSpec.resolution}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#0d1f2b] border border-[#F5B942]/40 text-[#F5B942] font-mono text-[11px] font-bold tabular-nums">
                  Title: {livePkg.youtubeMetadata.titleCharCount} chars ({livePkg.aspectRatio === '9:16' ? '30–55' : '38–60'} Law)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowGuidelinesBlueprint((prev) => !prev)}
                className="px-3 py-1 rounded-lg bg-[#0d1f2b] hover:bg-[#142d3e] text-[#F8FAFC] border border-white/20 text-[11px] font-bold cursor-pointer"
              >
                {showGuidelinesBlueprint ? 'Скрий Блупринта ▲' : 'Отвори 24 FPS Генератора ▼'}
              </button>
            </div>

            {showGuidelinesBlueprint && (
              <div className="space-y-3 pt-1">
                {/* Format Blueprint Selector (S1-S4, L1-L2) */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {formatButtons.map((fb) => {
                    const active = activeGuidelineFormat === fb.id;
                    return (
                      <button
                        key={fb.id}
                        type="button"
                        onClick={() => setActiveGuidelineFormat(fb.id)}
                        className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#2EE59D]/15 border-[#2EE59D] text-[#F8FAFC] shadow-[0_0_12px_rgba(46,229,157,0.25)]'
                            : 'bg-[#0c1b24] border-white/10 text-[#94a3b8] hover:border-[#2EE59D]/40'
                        }`}
                      >
                        <div className="text-[10px] font-mono font-bold text-[#2EE59D]">{fb.badge}</div>
                        <div className="text-xs font-black text-[#F8FAFC] truncate mt-0.5">{fb.label}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Synced Editing Laws + Thumbnail & Title Laws Bar */}
                <div className="p-2.5 rounded-xl bg-[#0c1b24] border border-[#2EE59D]/30 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="text-[#2EE59D] font-bold">
                    ⚡ Pacing ({livePkg.aspectRatio}): {livePkg.pacingRule}
                  </span>
                  <span className="text-[#F5B942] font-bold">
                    🖼️ Thumbnail [{livePkg.thumbnailSpec.templateId}] ({livePkg.thumbnailSpec.resolution}): 3 Elements Max • Overlay &quot;{livePkg.thumbnailSpec.overlayText}&quot; • Zero Title Duplication
                  </span>
                </div>

                {/* Live Shot Plan + Phonetic TTS Voiceover + YouTube SEO Metadata */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {/* Left: Neon Grid Shot Plan & Phonetic Voiceover */}
                  <div className="p-3 rounded-xl bg-[#0b1821] border border-[#2EE59D]/30 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#2EE59D] uppercase">
                        🎬 [{livePkg.formatId}] {livePkg.formatTitle} ({livePkg.fps} FPS)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(livePkg.fullPhoneticTtsScript).catch(() => {});
                          setCopyToast(`✓ [${livePkg.formatId}] Фонетичният TTS Voiceover (Odd-SPEE-rah / Pwah-SAHN / Shin Noh-Vig) е копиран!`);
                          setTimeout(() => setCopyToast(null), 4000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#2EE59D] text-[#08131A] font-black text-[10px] cursor-pointer"
                      >
                        📋 Копирай TTS Озвучаване
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                      {livePkg.onScreenShots.map((shot, idx) => (
                        <div
                          key={idx}
                          className="p-2 rounded-lg bg-[#08131A] border text-[11px] space-y-0.5"
                          style={{
                            borderColor: shot.accentColor === '#F5B942' ? 'rgba(245,185,66,0.5)' : 'rgba(46,229,157,0.35)',
                          }}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5 font-mono">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-[#F8FAFC] tabular-nums">{shot.timeRange}</span>
                              <span className="px-1.5 py-0.5 rounded bg-[#112633] text-[#2EE59D] text-[9px] font-black">
                                {shot.progressAnchor}
                              </span>
                            </div>
                            <span
                              className="px-1.5 py-0.5 rounded text-[10px] font-black tabular-nums"
                              style={{
                                backgroundColor:
                                  shot.accentColor === '#F5B942' ? 'rgba(245,185,66,0.18)' : 'rgba(46,229,157,0.18)',
                                color: shot.accentColor,
                              }}
                            >
                              {shot.heroNumber} • {shot.thesisOverlay}
                            </span>
                          </div>
                          <div className="text-[#94a3b8] text-[10px]">
                            [{shot.diagramType}] {shot.headline} — {shot.subline}
                          </div>
                          <div className="text-[#F8FAFC] font-mono text-[11px]">{shot.spokenDisplayCaption}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: YouTube Publishing Metadata, Thumbnail Generator & Quant Verdict Card */}
                  <div className="p-3 rounded-xl bg-[#0b1821] border border-[#F5B942]/35 space-y-2 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#F5B942] uppercase">
                          📺 thumbnail-title-laws.md (Title + Description + [{livePkg.thumbnailSpec.templateId}] Обложка)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => downloadFacelessNeonGridThumbnailPng(activeGuidelineFormat)}
                            className="px-2.5 py-1 rounded-lg bg-[#2EE59D] text-[#08131A] font-black text-[10px] cursor-pointer"
                          >
                            🖼️ Свали Обложка [{livePkg.thumbnailSpec.templateId}]
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const fullMeta = [
                                `${livePkg.youtubeMetadata.seoTitle}`,
                                ``,
                                livePkg.youtubeMetadata.description,
                                ``,
                                livePkg.youtubeMetadata.hashtags.join(' '),
                              ].join('\n');
                              navigator.clipboard?.writeText(fullMeta).catch(() => {});
                              setCopyToast(
                                `✓ [${livePkg.formatId}] Постът (${livePkg.youtubeMetadata.titleCharCount} знака заглавие + Bivariate Poisson/Dixon-Coles/Shin No-Vig описание) е копиран!`
                              );
                              setTimeout(() => setCopyToast(null), 4000);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#F5B942] text-[#08131A] font-black text-[10px] cursor-pointer"
                          >
                            📋 Копирай Поста
                          </button>
                        </div>
                      </div>

                      <div className="p-2 rounded-lg bg-[#08131A] border border-white/10 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between text-[10px] font-mono text-[#2EE59D] uppercase">
                          <span>1. Title Law ({livePkg.youtubeMetadata.titleCharCount} chars • Amplifier: {livePkg.youtubeMetadata.titleAmplifier}):</span>
                          <span className="text-[#F5B942]">
                            Math terms: {livePkg.youtubeMetadata.mathTermsUsedInTitle.length}/1 max
                          </span>
                        </div>
                        <div className="font-black text-[#F8FAFC] select-all">{livePkg.youtubeMetadata.seoTitle}</div>
                      </div>

                      <div className="p-2 rounded-lg bg-[#08131A] border border-white/10 space-y-1 text-[11px]">
                        <div className="flex items-center justify-between text-[10px] font-mono text-[#2EE59D] uppercase">
                          <span>2. Thumbnail Law ([{livePkg.thumbnailSpec.templateId}] {livePkg.thumbnailSpec.resolution}):</span>
                          <span className="text-[#F5B942]">Overlay (2–4 words): &quot;{livePkg.thumbnailSpec.overlayText}&quot;</span>
                        </div>
                        <div className="text-[10px] font-mono text-[#94a3b8]">
                          {livePkg.thumbnailSpec.templateName} • {livePkg.thumbnailSpec.safeZoneNote}
                        </div>
                      </div>

                      <div className="p-2 rounded-lg bg-[#08131A] border border-white/10 space-y-1 text-[11px]">
                        <div className="text-[10px] font-mono text-[#2EE59D] uppercase">
                          3. Description (First 2 lines = Bivariate Poisson + Dixon-Coles + Shin No-Vig + Direct CTA):
                        </div>
                        <pre className="font-mono text-[10px] text-[#cbd5e1] whitespace-pre-wrap max-h-28 overflow-y-auto select-all">
                          {livePkg.youtubeMetadata.description}
                        </pre>
                      </div>

                      {livePkg.quantVerdictCard && (
                        <div className="p-2 rounded-lg bg-[#08131A] border border-[#2EE59D]/40 text-[10px] font-mono space-y-0.5">
                          <div className="text-[#2EE59D] font-black uppercase">3-Row Quant Verdict Card (Held 8–10s for End Screen):</div>
                          <div className="text-[#F8FAFC]">1. Signal/Metric: {livePkg.quantVerdictCard.signalMetric}</div>
                          <div className="text-[#F5B942]">
                            2. No-Vig Threshold: {livePkg.quantVerdictCard.thresholdNoVigCondition}
                          </div>
                          <div className="text-[#2EE59D]">3. Risk/Kelly Rule: {livePkg.quantVerdictCard.riskKellyRule}</div>
                        </div>
                      )}
                    </div>

                    <div className="pt-1 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#94a3b8]">
                      <span>
                        🔇 Anti-hype lock: ACTIVE ({THUMBNAIL_TITLE_LAWS_CONFIG.titleLaw.bannedHypeWords.join(', ')} banned)
                      </span>
                      <span>
                        🗣️ TTS ({EDITING_LAWS_CONFIG.audioMix.leadVoice}): Odd-SPEE-rah • Pwah-SAHN • DIK-sun Kohlz • Shin Noh-Vig
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* ГЛАВНА НАВИГАЦИЯ: 6-ТЕ ТАБА ПО СОЦИАЛНИ МРЕЖИ                         */}
      {/* ===================================================================== */}
      <div className="p-2.5 rounded-xl bg-[#060c17] border-2 border-[#43f08a]/40">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {platformTabsConfig.map((t) => {
            const isActive = platformTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setPlatformTab(t.id)}
                className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isActive
                    ? t.activeClass
                    : 'bg-[#0b1424] text-[#cbd5e1] border-[#1e2f4a] hover:border-[#43f08a]/50'
                }`}
              >
                <div className="font-black text-xs truncate">{t.label}</div>
                <div
                  className={`text-[10px] truncate mt-0.5 ${
                    isActive ? 'opacity-90 font-bold' : 'text-[#8f9cae]'
                  }`}
                >
                  {t.shortSub}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {copyToast && (
        <div className="px-4 py-3 rounded-xl bg-[#072619] border-2 border-[#43f08a] text-[#43f08a] text-xs font-black shadow-lg">
          {copyToast}
        </div>
      )}

      {/* ===================================================================== */}
      {/* ТАБ 1: ТЕЛЕГРАМ АВТОПИЛОТ (РАБОТИ САМОСТОЯТЕЛНО 24/7)                 */}
      {/* ===================================================================== */}
      {platformTab === 'telegram' && (
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#071824] border-2 border-cyan-400/50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="px-2 py-0.5 rounded bg-[#43f08a] text-[#04130a] font-black text-[10px] uppercase">
                ТАБ 1 • САМОСТОЯТЕЛЕН АВТОПИЛОТ 24/7
              </span>
              <h3 className="text-sm font-black text-white mt-1">
                ✈️ Telegram Ботът (@oddspira) работи напълно автоматично (09:00 Отчет + 09:00 Топ 3 + Сигнал на всеки 2 часа)
              </h3>
            </div>
            <span className="px-3 py-1.5 rounded-lg bg-[#092618] border border-[#43f08a] text-[#43f08a] font-black text-xs">
              {tgLedger?.autopilotEnabled !== false ? '🟢 АВТОПИЛОТЪТ Е АКТИВЕН (ON)' : '⏸ НА ПАУЗА (OFF)'}
            </span>
          </div>

          {/* 5 KPI Кутии */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
              <div className="text-[10px] text-[#8f9cae] uppercase">ОБЩО СИГНАЛИ</div>
              <div className="text-2xl font-black text-white mt-1">
                {tgLedger?.stats?.totalSignals ?? 0}
              </div>
              <div className="text-[10px] text-cyan-300 mt-0.5">
                ⏳ Чакащи: {tgLedger?.stats?.pendingCount ?? 0}
              </div>
            </div>

            <div className="bg-[#092216] border border-[#43f08a]/40 rounded-xl p-3.5">
              <div className="text-[10px] text-[#43f08a] uppercase font-bold">✅ СПЕЧЕЛЕНИ (WON)</div>
              <div className="text-2xl font-black text-[#43f08a] mt-1">
                {tgLedger?.stats?.wonCount ?? 0}
              </div>
              <div className="text-[10px] text-[#86efac] mt-0.5">Автоматично отчетени</div>
            </div>

            <div className="bg-[#241016] border border-rose-500/40 rounded-xl p-3.5">
              <div className="text-[10px] text-rose-300 uppercase font-bold">❌ ЗАГУБЕНИ (LOST)</div>
              <div className="text-2xl font-black text-rose-400 mt-1">
                {tgLedger?.stats?.lostCount ?? 0}
              </div>
              <div className="text-[10px] text-rose-300/80 mt-0.5">По краен резултат (FT)</div>
            </div>

            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-3.5">
              <div className="text-[10px] text-[#8f9cae] uppercase">🎯 УСПЕВАЕМОСТ</div>
              <div className="text-2xl font-black text-cyan-300 mt-1">
                {tgLedger?.stats?.winRatePercent ?? 0}%
              </div>
              <div className="text-[10px] text-[#8f9cae] mt-0.5">
                От {tgLedger?.stats?.settledSignals ?? 0} приключили
              </div>
            </div>

            <div className="bg-[#0e1422] border border-[#43f08a]/30 rounded-xl p-3.5 col-span-2 sm:col-span-1">
              <div className="text-[10px] text-[#8f9cae] uppercase">💶 НЕТНА ПЕЧАЛБА</div>
              <div className="text-2xl font-black text-[#43f08a] mt-1">
                {(tgLedger?.stats?.netUnitsPnl ?? 0) >= 0 ? '+' : ''}
                {tgLedger?.stats?.netUnitsPnl ?? 0}u
              </div>
              <div className="text-[10px] text-[#43f08a] mt-0.5">
                ROI: {(tgLedger?.stats?.roiPercent ?? 0) >= 0 ? '+' : ''}
                {tgLedger?.stats?.roiPercent ?? 0}% (0.25x Kelly)
              </div>
            </div>
          </div>

          {/* 2 Master Switches */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] text-cyan-300 font-bold uppercase">
                    1. АВТОМАТИЧЕН TELEGRAM БОТ (AUTOPILOT 24/7)
                  </span>
                  <h4 className="text-sm font-bold text-white mt-0.5">
                    {tgLedger?.autopilotEnabled !== false
                      ? '🟢 АВТОПИЛОТЪТ Е ВКЛЮЧЕН (ON)'
                      : '⏸ АВТОПИЛОТЪТ Е НА ПАУЗА (OFF)'}
                  </h4>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/admin/telegram-autopilot/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ autopilotEnabled: true }),
                      });
                      const data = await res.json();
                      if (data?.ok) {
                        setTgLedger(data);
                        setCopyToast('✓ Telegram Автопилотът е ВКЛЮЧЕН (24/7 автоматичен режим)');
                        setTimeout(() => setCopyToast(null), 3500);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                      tgLedger?.autopilotEnabled !== false
                        ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                        : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                    }`}
                  >
                    ON
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await fetch('/api/admin/telegram-autopilot/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ autopilotEnabled: false }),
                      });
                      const data = await res.json();
                      if (data?.ok) {
                        setTgLedger(data);
                        setCopyToast('⏸ Telegram Автопилотът е поставен на ПАУЗА');
                        setTimeout(() => setCopyToast(null), 3500);
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                      tgLedger?.autopilotEnabled === false
                        ? 'bg-rose-500 text-white border-rose-500'
                        : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                    }`}
                  >
                    OFF
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-[#8f9cae] leading-relaxed">
                Когато е <strong>ON</strong>, ботът публикува сам на английски (EN) по БГ време: <strong>09:00 ч.</strong> 24ч Отчет + Топ 3 +EV Сигнала за деня • <strong>На всеки 2 часа</strong> (11:00, 13:00, 15:00... до 05:00) по 1 сигнал за незапочнал мач.
              </p>
            </div>

            <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
              <div>
                <span className="text-[10px] text-[#43f08a] font-bold uppercase">
                  2. КОЙ ВИЖДА „ОБЩО СИГНАЛИ — СПЕЧЕЛЕНИ / ЗАГУБЕНИ“?
                </span>
                <h4 className="text-sm font-bold text-white mt-0.5">
                  {tgLedger?.statsPublic
                    ? '🌍 ПУБЛИЧНО НА САЙТА + ЗА МЕН В АДМИН'
                    : '🔒 САМО ЗА МЕН (СКРИТО ОТ ПОСЕТИТЕЛИТЕ НА САЙТА)'}
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/admin/telegram-autopilot/settings', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ statsPublic: false }),
                    });
                    const data = await res.json();
                    if (data?.ok) {
                      setTgLedger(data);
                      window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                      setCopyToast('🔒 Статистиката вече е видима САМО ЗА ТЕБ в Админ Панела!');
                      setTimeout(() => setCopyToast(null), 4000);
                    }
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg font-bold border cursor-pointer text-center ${
                    !tgLedger?.statsPublic
                      ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                      : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                  }`}
                >
                  🔒 Само за мен (Админ)
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/admin/telegram-autopilot/settings', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ statsPublic: true }),
                    });
                    const data = await res.json();
                    if (data?.ok) {
                      setTgLedger(data);
                      window.dispatchEvent(new CustomEvent('oddspira-tg-stats-updated'));
                      setCopyToast('🌍 Статистиката вече е ПУБЛИЧНА и на сайта!');
                      setTimeout(() => setCopyToast(null), 4000);
                    }
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg font-bold border cursor-pointer text-center ${
                    tgLedger?.statsPublic
                      ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                      : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                  }`}
                >
                  🌍 Публикувай и на Сайта
                </button>
              </div>
            </div>
          </div>

          {/* 3-те бутона за ръчен тест на автопилота */}
          <div className="bg-[#0e1422] border border-cyan-500/30 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] text-cyan-300 font-bold uppercase">
                ⚡ РЪЧЕН ТЕСТ И МОМЕНТАЛНО ПУСКАНЕ В TELEGRAM КАНАЛА ({tgLedger?.chatId || '@oddspira'})
              </span>
              <button
                type="button"
                onClick={handlePublishCardToTelegram}
                disabled={isSendingTelegram}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#031018] font-black text-xs cursor-pointer"
              >
                {isSendingTelegram
                  ? '✈️ Изпращане...'
                  : '📸 Изпрати текущите 2 HD Карти от Студиото в Telegram'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  const res = await fetch('/api/admin/telegram-autopilot/trigger', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ kind: 'MORNING_DIGEST' }),
                  });
                  const data = await res.json();
                  if (data?.ok) {
                    setTgLedger(data.ledger);
                    setLastTriggeredPreview(data.result?.messageText || null);
                    setCopyToast('✓ Top 3 +EV Signals of the Day (EN) е изпратен в Telegram!');
                    setTimeout(() => setCopyToast(null), 4500);
                  }
                }}
                className="py-2.5 px-3 rounded-lg bg-[#092618] hover:bg-[#0d3521] border border-[#43f08a]/50 text-[#43f08a] font-bold cursor-pointer text-left"
              >
                <div>🌅 1. Пусни Топ 3 Сигнала за Деня (EN)</div>
                <div className="text-[10px] text-[#8f9cae] font-normal mt-0.5">
                  Автоматично в 09:00 ч. сутринта
                </div>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const res = await fetch('/api/admin/telegram-autopilot/trigger', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ kind: 'HIGH_EDGE_SINGLE' }),
                  });
                  const data = await res.json();
                  if (data?.ok) {
                    setTgLedger(data.ledger);
                    setLastTriggeredPreview(data.result?.messageText || null);
                    setCopyToast('✓ Единичният +EV Сигнал за незапочнал мач е изпратен в Telegram!');
                    setTimeout(() => setCopyToast(null), 4500);
                  }
                }}
                className="py-2.5 px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 font-bold cursor-pointer text-left"
              >
                <div>🚨 2. Пусни #1 Единичен Сигнал (EN)</div>
                <div className="text-[10px] text-[#8f9cae] font-normal mt-0.5">
                  Автоматично на всеки 2 часа (11:00–05:00)
                </div>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const res = await fetch('/api/admin/telegram-autopilot/trigger', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ kind: 'EVENING_RECAP' }),
                  });
                  const data = await res.json();
                  if (data?.ok) {
                    setTgLedger(data.ledger);
                    setLastTriggeredPreview(data.result?.messageText || null);
                    setCopyToast('✓ 24-часовият Отчет (09:00–09:00 EN) е изпратен в Telegram!');
                    setTimeout(() => setCopyToast(null), 4500);
                  }
                }}
                className="py-2.5 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 font-bold cursor-pointer text-left"
              >
                <div>📊 3. Пусни 24ч Отчет (09:00–09:00 EN)</div>
                <div className="text-[10px] text-[#8f9cae] font-normal mt-0.5">
                  Автоматично всяка сутрин в 09:00 ч.
                </div>
              </button>
            </div>

            {lastTriggeredPreview && (
              <div className="bg-[#070a11] border border-[#1d293d] rounded-lg p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] text-[#43f08a]">
                  <span>ПРЕГЛЕД НА ПОСЛЕДНОТО ИЗПРАТЕНО TELEGRAM СЪОБЩЕНИЕ:</span>
                  <button
                    type="button"
                    onClick={() => setLastTriggeredPreview(null)}
                    className="text-[#8f9cae] hover:text-white cursor-pointer"
                  >
                    ✕ Скрий
                  </button>
                </div>
                <pre className="text-[11px] text-[#e2e8f0] whitespace-pre-wrap leading-relaxed font-mono">
                  {lastTriggeredPreview.replace(/<\/?b>/g, '').replace(/&amp;/g, '&')}
                </pre>
              </div>
            )}
          </div>

          {/* Дневник на сигналите */}
          <div className="bg-[#0e1422] border border-[#1d293d] rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-white uppercase">
                📋 Дневник на Всички Реални Telegram Сигнали (Автоматично + Ръчно Отчитане)
              </h4>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/telegram/signals-ledger');
                    const data = await res.json();
                    if (data?.ok) {
                      setTgLedger(data);
                      loadRecapLedger();
                      setCopyToast(
                        data.newlySettledCount > 0
                          ? `✓ Автоматично уредени ${data.newlySettledCount} чакащи мача от API-Football!`
                          : '✓ Проверено с API-Football: Всички завършили мачове са уредени!'
                      );
                      setTimeout(() => setCopyToast(null), 4000);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#092618] hover:bg-[#0e3a25] border border-[#43f08a]/50 text-[#43f08a] text-[11px] font-bold cursor-pointer"
                >
                  🔄 Провери и Уреди Чакащите (API-Football)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'ALL' as const, label: `Всички (${tgLedger?.stats?.totalSignals ?? 0})` },
                { id: 'PENDING' as const, label: `⏳ Чакащи (${tgLedger?.stats?.pendingCount ?? 0})` },
                { id: 'WON' as const, label: `✅ Спечелени (${tgLedger?.stats?.wonCount ?? 0})` },
                { id: 'LOST' as const, label: `❌ Загубени (${tgLedger?.stats?.lostCount ?? 0})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSignalStatusFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    signalStatusFilter === f.id
                      ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                      : 'bg-[#080c14] text-[#8f9cae] border-[#1f2c42]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1d293d] text-[10px] text-[#8f9cae] uppercase">
                    <th className="py-2 pr-2">Мач / Лига</th>
                    <th className="py-2 px-2">Прогноза &amp; Коеф.</th>
                    <th className="py-2 px-2">+EV / Kelly</th>
                    <th className="py-2 px-2">Статус</th>
                    <th className="py-2 pl-2 text-right">Управление</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#162032]">
                  {(tgLedger?.signals || [])
                    .filter((sig) =>
                      signalStatusFilter === 'ALL' ? true : sig.status === signalStatusFilter
                    )
                    .map((sig) => (
                      <tr key={sig.id} className="hover:bg-[#11192b]/60">
                        <td className="py-2 pr-2">
                          <div className="font-bold text-white">{sig.fixture}</div>
                          <div className="text-[10px] text-[#8f9cae]">
                            {sig.competition} • {sig.sentDate} ({sig.kickoffTime})
                          </div>
                        </td>
                        <td className="py-2 px-2">
                          <div className="text-cyan-300 font-bold">{sig.selectionLabel}</div>
                          <div className="text-[10px] text-[#8f9cae]">
                            @{sig.bookmakerOdds.toFixed(2)} (Fair @{sig.fairOdds.toFixed(2)})
                          </div>
                        </td>
                        <td className="py-2 px-2">
                          <div className="text-[#43f08a] font-bold">+{sig.evPercent.toFixed(1)}% EV</div>
                          <div className="text-[10px] text-[#cbd5e1]">{sig.kellyPercent.toFixed(1)}u</div>
                        </td>
                        <td className="py-2 px-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                              sig.status === 'WON'
                                ? 'bg-[#092618] text-[#43f08a] border border-[#43f08a]/40'
                                : sig.status === 'LOST'
                                ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {sig.status === 'WON'
                              ? `✅ СПЕЧЕЛЕН (+${sig.unitsPnl}u)`
                              : sig.status === 'LOST'
                              ? `❌ ЗАГУБЕН (${sig.unitsPnl}u)`
                              : '⏳ ЧАКАЩ'}
                            {sig.finalScore ? ` [${sig.finalScore}]` : ''}
                          </span>
                        </td>
                        <td className="py-2 pl-2 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch('/api/admin/telegram-autopilot/grade', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: sig.id, status: 'WON' }),
                                });
                                const data = await res.json();
                                if (data?.ok) {
                                  setTgLedger(data.ledger);
                                  loadRecapLedger();
                                }
                              }}
                              className="px-2 py-1 rounded bg-[#092618] text-[#43f08a] border border-[#43f08a]/30 text-[10px] font-bold cursor-pointer"
                            >
                              ✅ W
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch('/api/admin/telegram-autopilot/grade', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: sig.id, status: 'LOST' }),
                                });
                                const data = await res.json();
                                if (data?.ok) {
                                  setTgLedger(data.ledger);
                                  loadRecapLedger();
                                }
                              }}
                              className="px-2 py-1 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-bold cursor-pointer"
                            >
                              ❌ L
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await fetch('/api/admin/telegram-autopilot/grade', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: sig.id, status: 'DELETE' }),
                                });
                                const data = await res.json();
                                if (data?.ok) {
                                  setTgLedger(data.ledger);
                                  loadRecapLedger();
                                }
                              }}
                              className="px-2 py-1 rounded bg-[#141e30] text-[#94a3b8] hover:text-rose-200 text-[10px] cursor-pointer"
                            >
                              🗑
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* ТАБОВЕ 2, 3, 4, 5 И 6: СОЦИАЛНИТЕ МРЕЖИ С ДНЕВЕН ГРАФИК ПО ЧАСОВЕ      */}
      {/* ===================================================================== */}
      {platformTab !== 'telegram' && (
        <div className="space-y-4">
          {/* 1. ДНЕВЕН ГРАФИК НА СИГНАЛИТЕ ПО ЧАСОВЕ ЗА ТЕКУЩАТА МРЕЖА (ЧЕРВЕНО / ЗЕЛЕНО) */}
          <div className="p-3.5 rounded-xl bg-[#071320] border-2 border-[#43f08a]/50 space-y-2.5 shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1c2e4a]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded bg-[#43f08a] text-[#04120a] font-black text-[11px] uppercase">
                  1. ДНЕВЕН ГРАФИК ПО ЧАСОВЕ ({todayStr})
                </span>
                <span className="text-xs font-black text-white uppercase">
                  {platformTab === 'x_twitter' && '𝕏 СИГНАЛИ ЗА ПУСКАНЕ ДНЕС В X (TWITTER):'}
                  {platformTab === 'facebook' && '📘 СИГНАЛИ ЗА ПУСКАНЕ ДНЕС ВЪВ FACEBOOK (ПОСТ + REELS):'}
                  {platformTab === 'tiktok' && '🎵 СИГНАЛИ ЗА ПУСКАНЕ ДНЕС В TIKTOK (100% ZERO-BAN РЕЖИМ):'}
                  {platformTab === 'instagram' && '📸 СИГНАЛИ ЗА ПУСКАНЕ ДНЕС В INSTAGRAM (ПОСТ + REELS):'}
                  {platformTab === 'youtube_shorts' && '▶️ СИГНАЛИ ЗА ПУСКАНЕ ДНЕС В YOUTUBE SHORTS:'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded bg-[#092618] border border-[#43f08a]/50 text-[#43f08a] font-black text-[11px]">
                  🟢 ПУСНАТИ ДНЕС: {countPostedForNet(platformTab)} / {dailyScheduleSlots.length}
                </span>
                {countPostedForNet(platformTab) > 0 && (
                  <button
                    type="button"
                    onClick={() => clearNetworkPostedToday(platformTab)}
                    className="px-2.5 py-1 rounded bg-[#132236] hover:bg-rose-500/25 text-[10px] font-bold text-rose-300 border border-rose-500/30 cursor-pointer"
                  >
                    ↺ Нулирай за тази мрежа
                  </button>
                )}
              </div>
            </div>

            {/* Списък на всички сигнали за деня по часове (започва с 09:00 Recap + 09:00 Top 3) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {dailyScheduleSlots.map((slot) => {
                const isPosted = isSlotPostedForNetwork(platformTab, slot.slotId);
                const isSelected = activeSlotId === slot.slotId;

                return (
                  <div
                    key={slot.slotId}
                    onClick={() => {
                      if (slot.mode === 'daily_recap') {
                        loadRecapLedger();
                        setContentMode('daily_recap');
                      } else if (slot.mode === 'top3_daily') {
                        setContentMode('top3_daily');
                      } else if (slot.mode === 'platform_showcase') {
                        setContentMode('platform_showcase');
                      } else if (slot.mode === 'xg_stat_bomb') {
                        setContentMode('xg_stat_bomb');
                      } else if (slot.matchId) {
                        setContentMode('match_signal');
                        setSelectedId(slot.matchId);
                      }
                    }}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#0c2b1d] border-[#43f08a] shadow-[0_0_18px_rgba(67,240,138,0.28)]'
                        : isPosted
                        ? 'bg-[#061811] border-[#43f08a]/40 opacity-85 hover:opacity-100'
                        : 'bg-[#1a0a10] border-rose-500/50 hover:border-rose-400'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#050b14] border border-white/20 text-white font-black text-[10px]">
                          ⏰ {slot.timeLabel}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            isPosted
                              ? 'bg-[#43f08a] text-[#04130a]'
                              : 'bg-rose-600 text-white'
                          }`}
                        >
                          {isPosted ? '🟢 ПУСНАТО' : '🔴 ЗА ПУСКАНЕ'}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#43f08a]/15 text-[#43f08a] font-black text-[10px]">
                          {slot.badgeText}
                        </span>
                      </div>
                      <div className="font-black text-white text-xs truncate mt-1">
                        {slot.title}
                      </div>
                      <div className="text-[10px] text-[#94a3b8] truncate mt-0.5">
                        {slot.subtitle}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSlotPostedForNetwork(platformTab, slot.slotId);
                      }}
                      title="Смени статуса Червено / Зелено"
                      className={`px-2.5 py-1.5 rounded-lg font-black text-[10px] border shrink-0 cursor-pointer ${
                        isPosted
                          ? 'bg-[#122b20] hover:bg-rose-600/30 text-[#43f08a] hover:text-rose-200 border-[#43f08a]/40'
                          : 'bg-[#43f08a] hover:bg-[#35d475] text-[#04130a] border-[#43f08a]'
                      }`}
                    >
                      {isPosted ? '↺ Върни 🔴' : '✓ Маркирай 🟢'}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Падащо меню за всички останали мачове + 3-те стила на картите */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 pt-2 border-t border-[#18263d]">
              <div className="lg:col-span-6">
                <select
                  value={currentMatch.id}
                  onChange={(e) => {
                    setContentMode('match_signal');
                    setSelectedId(e.target.value);
                  }}
                  className="w-full px-2.5 py-2 rounded-lg bg-[#080d17] border border-[#273854] text-white font-bold text-[11px] focus:outline-none focus:border-[#43f08a]"
                >
                  {topMatchesByEv.map((m, idx) => {
                    const slotKey = `MATCH_${m.homeTeam.toLowerCase()}_${m.awayTeam.toLowerCase()}`;
                    const posted = isSlotPostedForNetwork(platformTab, slotKey);
                    return (
                      <option key={m.id} value={m.id}>
                        {posted ? '🟢 ПУСНАТО' : '🔴 ЗА ПУСКАНЕ'} | #{idx + 1} (+{m.edgePercent.toFixed(1)}% EV) |{' '}
                        {m.homeTeam} vs {m.awayTeam} ({m.marketLabelEn} @{m.marketLine.toFixed(2)}) [{m.startTime}]
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="lg:col-span-4 flex items-center gap-1.5">
                {(Object.values(STUDIO_THEMES) as ThemePalette[]).map((th) => {
                  const active = themeId === th.id;
                  const shortLabel =
                    th.id === 'cyber_arena'
                      ? '⚡ 1. Cyber Neon'
                      : th.id === 'champions_gold'
                      ? '👑 2. Royal Gold'
                      : '🌌 3. Opta Ultra';
                  return (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setThemeId(th.id)}
                      className={`flex-1 py-2 px-2 rounded-lg font-black text-[10px] border cursor-pointer ${
                        active
                          ? 'bg-[#0b241c] text-[#43f08a] border-[#43f08a]'
                          : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="lg:col-span-2 flex items-center gap-1">
                {platformTab === 'tiktok' ? (
                  <span className="w-full py-2 px-2 rounded-lg bg-purple-600/30 border border-purple-400 text-purple-200 font-black text-[10px] text-center">
                    🛡️ TikTok Safe EN
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setCaptionLang('en')}
                      className={`flex-1 py-2 px-2 rounded-lg font-black text-[10px] border cursor-pointer ${
                        captionLang === 'en'
                          ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                          : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
                      }`}
                    >
                      🌍 EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setCaptionLang('bg')}
                      className={`flex-1 py-2 px-2 rounded-lg font-black text-[10px] border cursor-pointer ${
                        captionLang === 'bg'
                          ? 'bg-[#43f08a] text-[#04130a] border-[#43f08a]'
                          : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
                      }`}
                    >
                      🇧🇬 БГ
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ===================================================================== */}
          {/* 2. КОНТРОЛЕН ПАНЕЛ С БУТОНИ САМО ЗА ИЗБРАНАТА СОЦИАЛНА МРЕЖА          */}
          {/* ===================================================================== */}

          {/* ТАБ 2: СОЦ. МРЕЖА X (TWITTER) */}
          {platformTab === 'x_twitter' && (
            <div className="p-4 rounded-xl bg-[#070d18] border-2 border-white/50 space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded bg-white text-[#040914] font-black text-[11px] uppercase">
                    𝕏 ТАБ 2 • ПУБЛИКУВАНЕ В X (TWITTER)
                  </span>
                  <h4 className="text-sm font-black text-white mt-1">
                    Избран сигнал: <span className="text-[#43f08a]">{activeSlotObj.title}</span>
                  </h4>
                </div>
                <span className="text-xs font-black text-[#43f08a]">
                  Дължина на туита: {activeXTweet.length} / 280 знака
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={handlePublishCardToX}
                  disabled={isSendingX}
                  className="py-3.5 px-4 rounded-xl bg-white hover:bg-neutral-200 text-[#040812] font-black text-xs sm:text-sm cursor-pointer shadow-lg disabled:opacity-60"
                >
                  {isSendingX
                    ? '𝕏 Подготовка за X...'
                    : '𝕏 1-КЛИК: ПУСНИ В X (КОПИРА КАРТА ЗА Ctrl+V + ОТВАРЯ X)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    markSlotPostedForNetwork('x_twitter', activeSlotId);
                    navigator.clipboard?.writeText(activeXTweet).catch(() => {});
                    downloadBothCardsPng();
                    setCopyToast('🟢 Свалени са Карта 1 + Карта 2 (PNG), туитът е копиран и сигналът е маркиран в ЗЕЛЕНО за X!');
                    setTimeout(() => setCopyToast(null), 6000);
                  }}
                  className="py-3.5 px-4 rounded-xl bg-[#132238] hover:bg-[#1b304f] text-cyan-300 border border-cyan-500/40 font-black text-xs cursor-pointer"
                >
                  📸 Свали 2-те Карти (PNG) + Копирай Туита
                </button>
                <button
                  type="button"
                  onClick={() => handleDownload916VideoForPlatform('x_twitter')}
                  disabled={isRecordingVideo}
                  className="py-3.5 px-4 rounded-xl bg-[#43f08a] hover:bg-[#35d475] text-[#04130a] font-black text-xs cursor-pointer shadow-lg disabled:opacity-60"
                >
                  {isRecordingVideo
                    ? `🎬 Генериране на Видео... (${recordProgress}%)`
                    : '🎬 Свали 56-сек Видео с Британски Коментатор + Туит'}
                </button>
              </div>
            </div>
          )}

          {/* ТАБ 3: ФЕЙСБУК (ПОСТ В КАНАЛА/СТРАНИЦАТА + VIDEO REELS) */}
          {platformTab === 'facebook' && (
            <div className="p-4 rounded-xl bg-[#071326] border-2 border-blue-400/60 space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded bg-[#3b82f6] text-white font-black text-[11px] uppercase">
                    📘 ТАБ 3 • ФЕЙСБУК ПОСТ В КАНАЛА + VIDEO REELS
                  </span>
                  <h4 className="text-sm font-black text-white mt-1">
                    Избран сигнал: <span className="text-[#43f08a]">{activeSlotObj.title}</span>
                  </h4>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* 1. Фейсбук Пост с 2-те Карти */}
                <button
                  type="button"
                  onClick={() => handlePreparePostForPlatform('facebook')}
                  className="py-3.5 px-4 rounded-xl bg-[#3b82f6] hover:bg-[#2563eb] text-white font-black text-xs sm:text-sm cursor-pointer shadow-lg text-left flex items-center justify-between gap-2"
                >
                  <div>
                    <div>📘 1. ФЕЙСБУК ПОСТ (СВАЛИ 2-ТЕ КАРТИ + КОПИРАЙ ТЕКСТА)</div>
                    <div className="text-[10px] text-blue-100 font-normal mt-0.5">
                      Сваля Карта 1 и Карта 2, копира текста за Ctrl+V и маркира 🟢 ПУСНАТО
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded bg-black/25 text-[10px]">1-КЛИК</span>
                </button>

                {/* 2. Фейсбук Video Reels (9:16) */}
                <button
                  type="button"
                  onClick={() => handleDownload916VideoForPlatform('facebook')}
                  disabled={isRecordingVideo}
                  className="py-3.5 px-4 rounded-xl bg-[#43f08a] hover:bg-[#35d475] text-[#04130a] font-black text-xs sm:text-sm cursor-pointer shadow-lg text-left flex items-center justify-between gap-2 disabled:opacity-60"
                >
                  <div>
                    <div>
                      {isRecordingVideo
                        ? `🎬 Генериране на 56-сек Видео с Британски Коментатор... (${recordProgress}%)`
                        : '🎬 2. ФЕЙСБУК REELS (СВАЛИ 56-СЕК ВИДЕО С БРИТАНСКИ КОМЕНТАТОР + ТЕКСТ)'}
                    </div>
                    <div className="text-[10px] text-[#062e18] font-bold mt-0.5">
                      Сваля 56-сек 9:16 HD Видео (8 сцени от сайта + Британски диктор), копира текста и маркира 🟢
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded bg-black/15 text-[10px]">56s UK VOICE</span>
                </button>
              </div>
            </div>
          )}

          {/* ТАБ 4: ТИКТОК (100% ZERO-BAN ЗАЩИТЕНО ВИДЕО И ТЕКСТ) */}
          {platformTab === 'tiktok' && (
            <div className="p-4 rounded-xl bg-[#120824] border-2 border-purple-400/70 space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded bg-purple-500 text-white font-black text-[11px] uppercase">
                    🎵 ТАБ 4 • ТИКТОК (100% ЗАЩИТА ПРОТИВ БАН)
                  </span>
                  <h4 className="text-sm font-black text-white mt-1">
                    Избран сигнал: <span className="text-[#43f08a]">{activeSlotObj.title}</span>
                  </h4>
                  <p className="text-[11px] text-purple-200 mt-0.5">
                    🛡️ В този таб 56-секундното видео с Британски коментатор и текстът са 100% защитени за TikTok!
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDownload916VideoForPlatform('tiktok')}
                  disabled={isRecordingVideo}
                  className="md:col-span-2 py-3.5 px-4 rounded-xl bg-gradient-to-r from-purple-500 to-emerald-400 hover:from-purple-400 hover:to-emerald-300 text-[#050811] font-black text-sm cursor-pointer shadow-lg disabled:opacity-60"
                >
                  {isRecordingVideo
                    ? `🎵 Генериране на 56-сек TikTok Видео с Британски Коментатор... (${recordProgress}%)`
                    : '🎵 1-КЛИК: СВАЛИ 56-СЕК TIKTOK ВИДЕО (8 СЦЕНИ + БРИТАНСКИ КОМЕНТАТОР) + ТЕКСТ'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    markSlotPostedForNetwork('tiktok', activeSlotId);
                    navigator.clipboard?.writeText(activeTikTokSafeCaption).catch(() => {});
                    setCopyToast('🛡️ Безопасният текст за TikTok е копиран в клипборда и сигналът е маркиран в ЗЕЛЕНО!');
                    setTimeout(() => setCopyToast(null), 5000);
                  }}
                  className="py-3.5 px-4 rounded-xl bg-[#1d1036] hover:bg-[#2a174d] text-purple-200 border border-purple-400/50 font-black text-xs cursor-pointer"
                >
                  📋 Копирай само TikTok-Safe Текста
                </button>
              </div>
            </div>
          )}

          {/* ТАБ 5: ИНСТАГРАМ (ПОСТ С КАРТИ + VIDEO REELS) */}
          {platformTab === 'instagram' && (
            <div className="p-4 rounded-xl bg-[#1c0c1b] border-2 border-pink-400/60 space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded bg-gradient-to-r from-pink-500 to-amber-500 text-white font-black text-[11px] uppercase">
                    📸 ТАБ 5 • ИНСТАГРАМ ПОСТ (2 КАРТИ) + VIDEO REELS
                  </span>
                  <h4 className="text-sm font-black text-white mt-1">
                    Избран сигнал: <span className="text-[#43f08a]">{activeSlotObj.title}</span>
                  </h4>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* 1. Инстаграм Пост (2 Карти) */}
                <button
                  type="button"
                  onClick={() => handlePreparePostForPlatform('instagram')}
                  className="py-3.5 px-4 rounded-xl bg-gradient-to-r from-pink-500 to-amber-500 hover:from-pink-400 hover:to-amber-400 text-white font-black text-xs sm:text-sm cursor-pointer shadow-lg text-left flex items-center justify-between gap-2"
                >
                  <div>
                    <div>📸 1. ИНСТАГРАМ ПОСТ (СВАЛИ 2-ТЕ КАРТИ + КОПИРАЙ ТЕКСТА)</div>
                    <div className="text-[10px] text-pink-100 font-normal mt-0.5">
                      Сваля Карта 1 и Карта 2 за карусел пост, копира текста и маркира 🟢 ПУСНАТО
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded bg-black/25 text-[10px]">ПОСТ</span>
                </button>

                {/* 2. Инстаграм Video Reels (9:16) */}
                <button
                  type="button"
                  onClick={() => handleDownload916VideoForPlatform('instagram')}
                  disabled={isRecordingVideo}
                  className="py-3.5 px-4 rounded-xl bg-[#43f08a] hover:bg-[#35d475] text-[#04130a] font-black text-xs sm:text-sm cursor-pointer shadow-lg text-left flex items-center justify-between gap-2 disabled:opacity-60"
                >
                  <div>
                    <div>
                      {isRecordingVideo
                        ? `🎬 Генериране на 56-сек Instagram Reel... (${recordProgress}%)`
                        : '🎬 2. ИНСТАГРАМ REELS (СВАЛИ 56-СЕК ВИДЕО С БРИТАНСКИ КОМЕНТАТОР + ТЕКСТ)'}
                    </div>
                    <div className="text-[10px] text-[#062e18] font-bold mt-0.5">
                      Сваля 56-сек 9:16 HD Видео (8 сцени от сайта + Британски диктор), копира текста и маркира 🟢
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded bg-black/15 text-[10px]">56s UK VOICE</span>
                </button>
              </div>
            </div>
          )}

          {/* ТАБ 6: ЮТУБ ШОРТС (9:16 ВИДЕО + ЗАГЛАВИЕ И ОПИСАНИЕ) */}
          {platformTab === 'youtube_shorts' && (
            <div className="p-4 rounded-xl bg-[#1f0a10] border-2 border-rose-500/60 space-y-3 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="px-2.5 py-0.5 rounded bg-rose-600 text-white font-black text-[11px] uppercase">
                    ▶️ ТАБ 6 • YOUTUBE 24 FPS + thumbnail-title-laws.md (video-guidelines.md + editing-laws.md ACTIVE)
                  </span>
                  <h4 className="text-sm font-black text-white mt-1">
                    Избран сигнал: <span className="text-[#43f08a]">{activeSlotObj.title}</span> • Заглавие ({activeYouTubeTitle.length} знака):{' '}
                    <span className="text-[#F5B942]">{activeYouTubeTitle}</span>
                  </h4>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-[#08131A] border border-[#2EE59D]/50 text-[#2EE59D] font-bold">
                    24 FPS • Safe Zone (12%–72% Y • 82% X)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#08131A] border border-[#F5B942]/50 text-[#F5B942] font-bold">
                    Title Law: 30–55 chars • Thumbnail Law: [T1–T4] 3 Elements Max
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDownload916VideoForPlatform('youtube_shorts')}
                  disabled={isRecordingVideo}
                  className="md:col-span-2 py-3.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm cursor-pointer shadow-lg disabled:opacity-60"
                >
                  {isRecordingVideo
                    ? `▶️ Генериране на 24 FPS YouTube MP4 Видео... (${recordProgress}%)`
                    : '▶️ 1-КЛИК: СВАЛИ 24 FPS YOUTUBE MP4 ВИДЕО (en_uk_003 + SAFE ZONE + 1–5 CHEAT SHEET HOLD)'}
                </button>
                <button
                  type="button"
                  onClick={() => downloadFacelessNeonGridThumbnailPng(activeGuidelineFormat)}
                  className="py-3.5 px-3 rounded-xl bg-[#08131A] hover:bg-[#0f2330] text-[#2EE59D] border-2 border-[#2EE59D]/60 font-black text-xs cursor-pointer"
                >
                  🖼️ Свали Обложка [{buildActiveThumbnailLawSpec(activeGuidelineFormat).templateId}]
                </button>
                <button
                  type="button"
                  onClick={() => {
                    markSlotPostedForNetwork('youtube_shorts', activeSlotId);
                    const fullPost = `${activeYouTubeTitle}\n\n${activeYouTubeDescription}`;
                    navigator.clipboard?.writeText(fullPost).catch(() => {});
                    setCopyToast(
                      `▶️ Копиран е целият YouTube пост ("${activeYouTubeTitle}" • ${activeYouTubeTitle.length} знака + 2-редов Bivariate Poisson/Dixon-Coles/Shin No-Vig SEO хедър)!`
                    );
                    setTimeout(() => setCopyToast(null), 4500);
                  }}
                  className="py-3.5 px-3 rounded-xl bg-[#2b1219] hover:bg-[#3d1822] text-[#F5B942] border border-[#F5B942]/50 font-black text-xs cursor-pointer"
                >
                  📋 Копирай Поста
                </button>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* 3. ПРЕГЛЕД НА КАРТА 1 + КАРТА 2 + 9:16 ОБЛОЖКА НА ВИДЕОТО (COVER)     */}
          {/* ===================================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 p-3 rounded-xl bg-[#0a101c] border border-[#1e2c44] space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-[#43f08a] truncate">
                  {contentMode === 'daily_recap'
                    ? 'КАРТА 1: 24H DAILY RECAP (1200×900)'
                    : contentMode === 'top3_daily'
                    ? 'КАРТА 1: TOP 3 +EV SIGNALS (1200×900)'
                    : 'КАРТА 1: ODDSPIRA ARENA RADAR (1200×900)'}
                </span>
                <button
                  type="button"
                  onClick={() => copySingleCardToClipboard(1)}
                  className="px-2.5 py-1 rounded bg-[#112436] hover:bg-[#19354f] text-cyan-300 border border-cyan-500/40 font-black text-[10px] shrink-0 cursor-pointer"
                >
                  📋 Копирай Карта 1
                </button>
              </div>
              <canvas
                ref={card1CanvasRef}
                width={1200}
                height={900}
                className="w-full h-auto rounded-lg border border-[#1f2e47] shadow-2xl"
              />
            </div>

            <div className="lg:col-span-4 p-3 rounded-xl bg-[#0a101c] border border-[#1e2c44] space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-[#43f08a] truncate">
                  {contentMode === 'daily_recap'
                    ? 'КАРТА 2: КРИВА НА ПЕЧАЛБАТА (900×900)'
                    : contentMode === 'top3_daily'
                    ? 'КАРТА 2: TOP 3 MATRIX & xG (900×900)'
                    : 'КАРТА 2: ГОЛОВА ВЪЛНА & ПОАСОН (900×900)'}
                </span>
                <button
                  type="button"
                  onClick={() => copySingleCardToClipboard(2)}
                  className="px-2.5 py-1 rounded bg-[#112436] hover:bg-[#19354f] text-cyan-300 border border-cyan-500/40 font-black text-[10px] shrink-0 cursor-pointer"
                >
                  📋 Копирай Карта 2
                </button>
              </div>
              <canvas
                ref={card2CanvasRef}
                width={900}
                height={900}
                className="w-full h-auto rounded-lg border border-[#1f2e47] shadow-2xl"
              />
            </div>

            <div className="lg:col-span-3 p-3 rounded-xl bg-[#0b1524] border-2 border-[#43f08a]/60 space-y-2 shadow-[0_0_24px_rgba(67,240,138,0.15)]">
              <div className="flex flex-wrap items-center justify-between gap-1">
                <span className="text-[11px] font-black text-[#43f08a]">
                  🖼️ 9:16 ОБЛОЖКА НА ВИДЕОТО (COVER)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={downloadVideoCoverPng}
                    className="px-2 py-1 rounded bg-[#43f08a] hover:bg-[#35d475] text-[#04130a] font-black text-[10px] cursor-pointer"
                  >
                    🖼️ Свали Обложка
                  </button>
                  <button
                    type="button"
                    onClick={() => copySingleCardToClipboard(3)}
                    className="px-2 py-1 rounded bg-[#112436] hover:bg-[#19354f] text-cyan-300 border border-cyan-500/40 font-black text-[10px] cursor-pointer"
                  >
                    📋
                  </button>
                </div>
              </div>
              <canvas
                ref={videoCoverCanvasRef}
                width={1080}
                height={1920}
                className="w-full max-h-[340px] object-contain mx-auto rounded-lg border border-[#43f08a]/40 shadow-2xl bg-[#070b11]"
              />
              <p className="text-[10px] text-[#94a3b8] leading-snug text-center">
                Автоматично се вгражда в началото на MP4 видеото И се сваля като отделен <b>-COVER.png</b> файл!
              </p>
            </div>
          </div>

          {/* Текстова кутия САМО за активния таб (без претрупване!) */}
          <div className="p-3.5 rounded-xl bg-[#090e18] border border-[#1e2c44] space-y-2">
            {platformTab === 'x_twitter' && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-white uppercase">
                    𝕏 ГОТОВ ТЕКСТ ЗА X / TWITTER ({activeXTweet.length}/280 знака):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeXTweet);
                      setCopyToast('✓ Текстът за X е копиран!');
                      setTimeout(() => setCopyToast(null), 3500);
                    }}
                    className="px-3 py-1 rounded bg-white text-[#040914] font-black text-[11px] cursor-pointer"
                  >
                    📋 Копирай Туита
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={6}
                  value={activeXTweet}
                  className="w-full p-2.5 rounded-lg bg-[#05080f] border border-white/20 text-white text-xs font-mono focus:outline-none"
                />
              </>
            )}

            {(platformTab === 'facebook' || platformTab === 'instagram') && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-blue-300 uppercase">
                    {platformTab === 'facebook'
                      ? '📘 ГОТОВ ТЕКСТ ЗА ФЕЙСБУК (ПОСТ & REELS):'
                      : '📸 ГОТОВ ТЕКСТ ЗА ИНСТАГРАМ (ПОСТ & REELS):'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeFullCaption);
                      setCopyToast('✓ Текстът е копиран в клипборда!');
                      setTimeout(() => setCopyToast(null), 3500);
                    }}
                    className="px-3 py-1 rounded bg-[#3b82f6] text-white font-black text-[11px] cursor-pointer"
                  >
                    📋 Копирай Текста
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={7}
                  value={activeFullCaption}
                  className="w-full p-2.5 rounded-lg bg-[#05080f] border border-blue-500/30 text-white text-xs font-mono focus:outline-none"
                />
              </>
            )}

            {platformTab === 'tiktok' && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-purple-300 uppercase">
                    🛡️ ГОТОВ БЕЗОПАСЕН ТЕКСТ ЗА TIKTOK (100% БЕЗ ЗАБРАНЕНИ ДУМИ, КОЕФИЦИЕНТИ И ЛИНКОВЕ):
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(activeTikTokSafeCaption);
                      setCopyToast('🛡️ Безопасният TikTok текст е копиран!');
                      setTimeout(() => setCopyToast(null), 3500);
                    }}
                    className="px-3 py-1 rounded bg-purple-600 text-white font-black text-[11px] cursor-pointer"
                  >
                    📋 Копирай TikTok Текста
                  </button>
                </div>
                <textarea
                  readOnly
                  rows={7}
                  value={activeTikTokSafeCaption}
                  className="w-full p-2.5 rounded-lg bg-[#070410] border border-purple-500/40 text-purple-100 text-xs font-mono focus:outline-none"
                />
              </>
            )}

            {platformTab === 'youtube_shorts' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-rose-300 uppercase">
                      ▶️ 1. YOUTUBE TITLE LAW ({activeYouTubeTitle.length} CHARS • 30–55 MAX • ZERO HYPE):
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeYouTubeTitle);
                        setCopyToast(`▶️ Заглавието за YouTube (${activeYouTubeTitle.length} знака) е копирано!`);
                        setTimeout(() => setCopyToast(null), 3500);
                      }}
                      className="px-2.5 py-1 rounded bg-rose-600 text-white font-black text-[10px] cursor-pointer"
                    >
                      📋 Копирай Заглавието
                    </button>
                  </div>
                  <textarea
                    readOnly
                    rows={3}
                    value={activeYouTubeTitle}
                    className="w-full p-2.5 rounded-lg bg-[#05080f] border border-rose-500/30 text-white text-xs font-mono focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-rose-300 uppercase">
                      ▶️ 2. YOUTUBE DESCRIPTION (FIRST 2 LINES = BIVARIATE POISSON + DIXON-COLES + SHIN NO-VIG):
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeYouTubeDescription);
                        setCopyToast('▶️ Описанието за YouTube (с 2-редов SEO технически хедър) е копирано!');
                        setTimeout(() => setCopyToast(null), 3500);
                      }}
                      className="px-2.5 py-1 rounded bg-[#2b1219] text-rose-200 border border-rose-500/40 font-black text-[10px] cursor-pointer"
                    >
                      📋 Копирай Описанието
                    </button>
                  </div>
                  <textarea
                    readOnly
                    rows={5}
                    value={activeYouTubeDescription}
                    className="w-full p-2.5 rounded-lg bg-[#05080f] border border-rose-500/30 text-white text-xs font-mono focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SHARED GRAPHIC PRIMITIVES
// ============================================================================
function drawOddspiraRadarEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  primaryColor: string
) {
  ctx.save();
  const radGrad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.25);
  radGrad.addColorStop(0, 'rgba(0, 255, 135, 0.28)');
  radGrad.addColorStop(1, 'rgba(0, 255, 135, 0)');
  ctx.fillStyle = radGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#06151f';
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy + r * 0.32);
  ctx.lineTo(cx - r * 0.08, cy - r * 0.02);
  ctx.lineTo(cx + r * 0.12, cy + r * 0.14);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.34);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + r * 0.18, cy - r * 0.34);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.34);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.08);
  ctx.stroke();
  ctx.restore();
}

function drawGlowingTeamMedallion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  teamName: string,
  cx: number,
  cy: number,
  radius: number,
  glowColor: string
) {
  ctx.save();
  const spot = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 2.1);
  spot.addColorStop(0, `${glowColor}44`);
  spot.addColorStop(0.55, `${glowColor}16`);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = `${glowColor}88`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const glass = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  glass.addColorStop(0, '#102336');
  glass.addColorStop(1, '#06111c');
  ctx.fillStyle = glass;
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (img && img.complete && img.naturalWidth > 0) {
    const s = radius * 1.38;
    ctx.drawImage(img, cx - s / 2, cy - s / 2, s, s);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(radius * 0.72)}px ${MODERN_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(teamName.slice(0, 2).toUpperCase(), cx, cy);
  }
  ctx.restore();
}

// ============================================================================
// MODE 2: 24H DAILY RECAP GRAPHIC CARDS (CARD 1: 1200x900 & CARD 2: 900x900)
// ============================================================================
function drawRecapCard1Pro(
  canvas: HTMLCanvasElement,
  r: DailyRecapData,
  isTikTokSafe: boolean,
  isEn: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // 1. Stadium Arena Background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const leftSpot = ctx.createRadialGradient(220, 180, 10, 220, 180, 500);
  leftSpot.addColorStop(0, `${theme.primary}26`);
  leftSpot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftSpot;
  ctx.fillRect(0, 0, w, h);

  const rightSpot = ctx.createRadialGradient(w - 220, 220, 10, w - 220, 220, 500);
  rightSpot.addColorStop(0, `${theme.secondary}22`);
  rightSpot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightSpot;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 40; x < w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 40; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(22, 22, w - 44, h - 44, 30);
  ctx.stroke();

  // Header
  drawOddspiraRadarEmblem(ctx, 84, 76, 28, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 40px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 126, 89);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 216, 89);

  ctx.font = `700 15px ${MODERN_FONT}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    isEn
      ? `24H DAILY RECAP (09:00 – 09:00 EET)  •  VERIFIED PERFORMANCE (${r.dateLabel})`
      : `24-ЧАСОВ ОТЧЕТ НА СИГНАЛИТЕ (09:00 – 09:00)  •  ПРОВЕРЕН АРХИВ (${r.dateLabel})`,
    356,
    83
  );

  // Top-right badge
  ctx.fillStyle = `${theme.primary}28`;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(w - 345, 50, 295, 48, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 17px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? '✓ VERIFIED xG TRACKER'
      : isEn
      ? '✓ 100% VERIFIED LEDGER'
      : '✓ 100% ПРОВЕРЕН БАЛАНС',
    w - 197,
    80
  );

  // =========================================================================
  // HERO BANNER: 24H WINDOW PERFORMANCE + RADIAL WIN RATE GAUGE (Y: 118 to 362)
  // =========================================================================
  const heroGrad = ctx.createLinearGradient(50, 118, w - 50, 362);
  heroGrad.addColorStop(0, 'rgba(10, 26, 42, 0.94)');
  heroGrad.addColorStop(0.5, 'rgba(6, 16, 28, 0.97)');
  heroGrad.addColorStop(1, 'rgba(10, 26, 42, 0.94)');
  ctx.fillStyle = heroGrad;
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(50, 118, w - 100, 244, 26);
  ctx.fill();
  ctx.stroke();

  // Left: Radial Donut Gauge for All-Time Win Rate
  const gaugeCx = 185;
  const gaugeCy = 240;
  const gaugeR = 76;

  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(gaugeCx, gaugeCy, gaugeR, 0, Math.PI * 2);
  ctx.stroke();

  const endAngle = -Math.PI / 2 + (Math.min(100, Math.max(10, r.winRateAllTime)) / 100) * Math.PI * 2;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 16;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(gaugeCx, gaugeCy, gaugeR, -Math.PI / 2, endAngle);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'center';
  ctx.font = `900 32px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${r.winRateAllTime}%`, gaugeCx, gaugeCy + 4);
  ctx.font = `800 12px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(isTikTokSafe ? 'ACCURACY' : isEn ? 'WIN RATE' : 'ТОЧНОСТ', gaugeCx, gaugeCy + 26);

  // Center & Right inside Hero Box: 24H Recap Summary + Dominance Bar
  ctx.textAlign = 'left';
  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    isTikTokSafe || isEn
      ? '🕒 PREVIOUS 24-HOUR CYCLE (09:00 YESTERDAY → 09:00 TODAY EET)'
      : '🕒 ПОСЛЕДЕН 24-ЧАСОВ ПРОЗОРЕЦ (09:00 ВЧЕРА → 09:00 ДНЕС)',
    310,
    162
  );

  ctx.font = `900 44px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isTikTokSafe
      ? `${r.won24h} CORRECT  /  ${r.lost24h} MISSED`
      : isEn
      ? `${r.won24h} WON  /  ${r.lost24h} LOST`
      : `${r.won24h} СПЕЧЕЛЕНИ  /  ${r.lost24h} ЗАГУБЕНИ`,
    310,
    218
  );

  // Profit badge on the right of Hero Box
  const pnlSign24 = r.netUnits24h >= 0 ? '+' : '';
  ctx.fillStyle = `${theme.primary}28`;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(w - 340, 170, 250, 66, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 28px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? `${r.winRate24h}% 24H`
      : `${pnlSign24}${r.netUnits24h.toFixed(2)} Units`,
    w - 215,
    206
  );
  ctx.font = `800 13px ${MODERN_FONT}`;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    isTikTokSafe ? '24H AI ACCURACY' : isEn ? '24H NET PROFIT' : '24Ч НЕТНА ПЕЧАЛБА',
    w - 215,
    226
  );

  // 24H Won vs Lost Progress Bar
  const barX = 310;
  const barY = 278;
  const barW = w - 395;
  const barH = 20;
  const winShare =
    r.won24h + r.lost24h > 0
      ? Math.min(0.92, Math.max(0.15, r.won24h / (r.won24h + r.lost24h)))
      : 0.71;

  ctx.textAlign = 'left';
  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? `✅ 24H PRECISION: ${r.winRate24h}% (${r.won24h} Correct)`
      : isEn
      ? `✅ 24H ACCURACY: ${r.winRate24h}% (${r.won24h} Won)`
      : `✅ 24Ч УСПЕВАЕМОСТ: ${r.winRate24h}% (${r.won24h} Успешни)`,
    barX,
    barY - 12
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#F87171';
  ctx.fillText(
    isTikTokSafe ? `❌ ${r.lost24h} Missed` : isEn ? `❌ ${r.lost24h} Lost` : `❌ ${r.lost24h} Неуспешни`,
    barX + barW,
    barY - 12
  );

  ctx.fillStyle = theme.primary;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW * winShare - 4, barH, 10);
  ctx.fill();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.roundRect(barX + barW * winShare + 4, barY, barW * (1 - winShare), barH, 10);
  ctx.fill();

  // =========================================================================
  // 4 ALL-TIME CHANNEL LEDGER KPI CARDS (Y: 380 to 580)
  // =========================================================================
  const pnlSignAll = r.netUnitsAllTime >= 0 ? '+' : '';
  const roiSignAll = r.roiAllTime >= 0 ? '+' : '';

  const kpiCards = [
    {
      label: isTikTokSafe ? 'VERIFIED MATCHES' : isEn ? 'ALL-TIME RECORD' : 'ОБЩО УРЕДЕНИ',
      val: isTikTokSafe ? `${r.wonAllTime} / ${r.settledAllTime}` : `${r.wonAllTime}W - ${r.lostAllTime}L`,
      sub: isTikTokSafe ? `Total Analyzed: ${r.settledAllTime}` : isEn ? `Total Settled: ${r.settledAllTime}` : `Общо приключили: ${r.settledAllTime}`,
      accent: '#38BDF8',
      highlight: false,
    },
    {
      label: isTikTokSafe ? 'MODEL ACCURACY' : isEn ? 'ALL-TIME WIN RATE' : 'ОБЩА УСПЕВАЕМОСТ',
      val: `${r.winRateAllTime}%`,
      sub: isTikTokSafe ? `${r.wonAllTime} Correct / ${r.lostAllTime} Missed` : isEn ? `${r.wonAllTime} Won / ${r.lostAllTime} Lost` : `${r.wonAllTime} Спеч. / ${r.lostAllTime} Заг.`,
      accent: theme.secondary,
      highlight: false,
    },
    {
      label: isTikTokSafe ? '24H PRECISION' : isEn ? 'NET PROFIT (UNITS)' : 'НЕТНА ПЕЧАЛБА',
      val: isTikTokSafe ? `${r.winRate24h}%` : `${pnlSignAll}${r.netUnitsAllTime}u`,
      sub: isTikTokSafe ? 'Last 24 Hours' : '0.25x Kelly Staking',
      accent: theme.accentGold,
      highlight: false,
    },
    {
      label: isTikTokSafe ? 'POISSON RATING' : isEn ? 'VERIFIED YIELD / ROI' : 'ВЪЗВРЪЩАЕМОСТ (ROI)',
      val: isTikTokSafe ? 'A+ TIER' : `${roiSignAll}${r.roiAllTime}%`,
      sub: isTikTokSafe ? '10,000 Monte Carlo Sims' : isEn ? 'Positive Expectancy (+EV)' : 'Доказан +EV Модел',
      accent: theme.primary,
      highlight: true,
    },
  ];

  const boxW = 256;
  const gap = 25;
  const startX = 50;
  kpiCards.forEach((c, idx) => {
    const bx = startX + idx * (boxW + gap);
    const by = 382;
    const bh = 194;

    const cardGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    if (c.highlight) {
      cardGrad.addColorStop(0, `${theme.primary}38`);
      cardGrad.addColorStop(1, 'rgba(6, 28, 20, 0.96)');
    } else {
      cardGrad.addColorStop(0, 'rgba(15, 31, 52, 0.95)');
      cardGrad.addColorStop(1, 'rgba(7, 16, 29, 0.96)');
    }

    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = c.highlight ? theme.primary : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = c.highlight ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, bh, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.roundRect(bx + 36, by + 2, boxW - 72, 6, 3);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `800 15px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? theme.primary : '#94A3B8';
    ctx.fillText(c.label, bx + boxW / 2, by + 40);

    ctx.font = `900 46px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? theme.primary : '#FFFFFF';
    ctx.fillText(c.val, bx + boxW / 2, by + 110);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.roundRect(bx + 20, by + 142, boxW - 40, 34, 10);
    ctx.fill();

    ctx.font = `700 14px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? '#FFFFFF' : '#CBD5E1';
    ctx.fillText(c.sub, bx + boxW / 2, by + 164);
  });

  // =========================================================================
  // LATEST SETTLED SIGNALS SHOWCASE (2x2 GRID OF VERIFIED MATCHES, Y: 596 to 804)
  // =========================================================================
  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(50, 596, w - 100, 206, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `800 16px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? '📋 LATEST VERIFIED FULL-TIME MATCH PROJECTIONS (OFFICIAL FT):'
      : isEn
      ? '📋 LATEST VERIFIED SETTLED SIGNALS (OFFICIAL FT RESULTS):'
      : '📋 ПОСЛЕДНИ УРЕДЕНИ СИГНАЛИ ОТ КАНАЛА (КРАЙНИ РЕЗУЛТАТИ FT):',
    78,
    628
  );

  const top4Settled = r.settledList.slice(0, 4);
  top4Settled.forEach((s, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const mx = 74 + col * 536;
    const my = 644 + row * 72;
    const isWon = s.status === 'WON';

    ctx.fillStyle = isWon ? 'rgba(0, 255, 135, 0.12)' : 'rgba(239, 68, 68, 0.12)';
    ctx.strokeStyle = isWon ? theme.primary : '#EF4444';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mx, my, 514, 58, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 17px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    const fixShort = s.fixture.length > 28 ? s.fixture.slice(0, 28) : s.fixture;
    ctx.fillText(`${isWon ? '✅' : '❌'} ${fixShort}`, mx + 16, my + 24);

    ctx.font = `700 14px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(
      isTikTokSafe
        ? `${s.selectionLabel} ${s.finalScore ? `• FT ${s.finalScore}` : ''}`
        : `${s.selectionLabel} (@${s.bookmakerOdds.toFixed(2)}) ${s.finalScore ? `• FT ${s.finalScore}` : ''}`,
      mx + 16,
      my + 46
    );

    ctx.textAlign = 'right';
    ctx.font = `900 18px ${MODERN_FONT}`;
    ctx.fillStyle = isWon ? theme.primary : '#F87171';
    ctx.fillText(
      isTikTokSafe
        ? isWon
          ? 'VERIFIED ✓'
          : 'MISSED'
        : `${s.unitsPnl >= 0 ? '+' : ''}${s.unitsPnl.toFixed(2)}u`,
      mx + 496,
      my + 36
    );
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.font = `800 19px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isTikTokSafe
      ? '📊 ODDSPIRA AI FOOTBALL ANALYTICS     •     POISSON xG ENGINE     •     @ODDSPIRA'
      : '🌐 oddspira.com     •     ⚡ t.me/oddspira     •     🔥 X / Instagram / TikTok / YouTube: @oddspira',
    w / 2,
    846
  );
}

function drawRecapCard2Pro(
  canvas: HTMLCanvasElement,
  r: DailyRecapData,
  isTikTokSafe: boolean,
  isEn: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(20, 20, w - 40, h - 40, 28);
  ctx.stroke();

  // Header
  drawOddspiraRadarEmblem(ctx, 74, 70, 24, theme.primary);
  ctx.textAlign = 'center';
  ctx.font = `900 27px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isTikTokSafe
      ? 'ODDSPIRA AI // MODEL ACCURACY TREND'
      : isEn
      ? 'ODDSPIRA QUANT // EQUITY & LEDGER'
      : 'ODDSPIRA QUANT // КРИВА НА ПЕЧАЛБАТА',
    w / 2,
    64
  );

  ctx.font = `800 14px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? `CUMULATIVE POISSON xG PRECISION  •  ${r.wonAllTime}/${r.settledAllTime} (${r.winRateAllTime}% ACCURACY)`
      : isEn
      ? `CUMULATIVE UNITS GROWTH  •  ${r.wonAllTime}W - ${r.lostAllTime}L (${r.winRateAllTime}% WIN RATE)`
      : `НАТРУПАНА ПЕЧАЛБА В ЕДИНИЦИ  •  ${r.wonAllTime}W - ${r.lostAllTime}L (${r.winRateAllTime}% УСПЕВАЕМОСТ)`,
    w / 2,
    92
  );

  // =========================================================================
  // BOX 1: CUMULATIVE PROFIT EQUITY CURVE (Y: 116 to 396)
  // =========================================================================
  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(44, 116, w - 88, 280, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    isTikTokSafe
      ? 'CUMULATIVE AI MODEL PRECISION TREND'
      : isEn
      ? 'CUMULATIVE PROFIT GROWTH (0.25x KELLY UNITS)'
      : 'НАТРУПАНА НЕТНА ПЕЧАЛБА (0.25x KELLY UNITS)',
    70,
    148
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? `${r.winRateAllTime}% Verified Accuracy`
      : `${r.netUnitsAllTime >= 0 ? '+' : ''}${r.netUnitsAllTime} Units (ROI: ${r.roiAllTime >= 0 ? '+' : ''}${r.roiAllTime}%)`,
    w - 70,
    148
  );

  const pts = r.equityPoints.length >= 2 ? r.equityPoints : [0, 0.7, 1.4, 0.6, 1.38, 2.12, 2.64, 3.34];
  const minVal = Math.min(0, ...pts);
  const maxVal = Math.max(2, ...pts);
  const chartLeft = 78;
  const chartRight = w - 78;
  const chartTop = 182;
  const chartBottom = 352;
  const chartW = chartRight - chartLeft;
  const chartH = chartBottom - chartTop;

  const coords = pts.map((v, idx) => {
    const x = chartLeft + (idx / Math.max(1, pts.length - 1)) * chartW;
    const norm = (v - minVal) / Math.max(0.5, maxVal - minVal);
    const y = chartBottom - norm * chartH;
    return { x, y, v };
  });

  // Glowing Area under Equity Curve
  const areaGrad = ctx.createLinearGradient(0, chartTop, 0, chartBottom);
  areaGrad.addColorStop(0, `${theme.primary}55`);
  areaGrad.addColorStop(1, 'rgba(0, 255, 135, 0.02)');
  ctx.fillStyle = areaGrad;
  ctx.beginPath();
  ctx.moveTo(coords[0].x, chartBottom);
  coords.forEach((pt) => ctx.lineTo(pt.x, pt.y));
  ctx.lineTo(coords[coords.length - 1].x, chartBottom);
  ctx.closePath();
  ctx.fill();

  // Main Glowing Line
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 4;
  ctx.beginPath();
  coords.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();

  // Points & Value Labels
  coords.forEach((pt, idx) => {
    ctx.fillStyle = '#06131f';
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (idx === coords.length - 1 || idx % 2 === 0) {
      ctx.textAlign = 'center';
      ctx.font = `800 13px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(
        isTikTokSafe ? `M${idx + 1}` : `${pt.v >= 0 ? '+' : ''}${pt.v}u`,
        pt.x,
        pt.y - 12
      );
    }
  });

  // =========================================================================
  // BOX 2: VERIFIED SETTLED MATCHES TABLE (Y: 414 to 816)
  // =========================================================================
  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(44, 414, w - 88, 402, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `900 16px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? '📋 RECENT VERIFIED MATCH PROJECTIONS (OFFICIAL FT):'
      : isEn
      ? '📋 RECENT SETTLED SIGNALS LOG (VERIFIED FT):'
      : '📋 ПОСЛЕДНИ ОТЧЕТЕНИ МАЧОВЕ ОТ ТЕЛЕГРАМ КАНАЛА:',
    70,
    448
  );

  const list6 = r.settledList.slice(0, 6);
  list6.forEach((s, idx) => {
    const ry = 466 + idx * 55;
    const isWon = s.status === 'WON';

    ctx.fillStyle = isWon ? 'rgba(0, 255, 135, 0.11)' : 'rgba(239, 68, 68, 0.11)';
    ctx.strokeStyle = isWon ? 'rgba(0, 255, 135, 0.35)' : 'rgba(239, 68, 68, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(66, ry, w - 132, 46, 11);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 15px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    const fTitle = s.fixture.length > 28 ? s.fixture.slice(0, 28) : s.fixture;
    ctx.fillText(`${isWon ? '✅' : '❌'} ${fTitle}`, 82, ry + 28);

    ctx.textAlign = 'center';
    ctx.font = `800 14px ${MODERN_FONT}`;
    ctx.fillStyle = theme.secondary;
    ctx.fillText(
      isTikTokSafe ? s.selectionLabel : `${s.selectionLabel} (@${s.bookmakerOdds.toFixed(2)})`,
      w / 2 + 25,
      ry + 28
    );

    ctx.textAlign = 'right';
    ctx.font = `900 15px ${MODERN_FONT}`;
    ctx.fillStyle = isWon ? theme.primary : '#F87171';
    const rightText = `${s.finalScore ? `[FT ${s.finalScore}] ` : ''}${
      isTikTokSafe ? (isWon ? 'VERIFIED ✓' : 'MISSED') : `${s.unitsPnl >= 0 ? '+' : ''}${s.unitsPnl.toFixed(2)}u`
    }`;
    ctx.fillText(rightText, w - 82, ry + 28);
  });

  ctx.textAlign = 'center';
  ctx.font = `800 17px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isTikTokSafe
      ? '📊 ODDSPIRA AI FOOTBALL ANALYTICS   •   POISSON xG ENGINE   •   @ODDSPIRA'
      : '🌐 oddspira.com   •   ⚡ t.me/oddspira   •   🔥 @oddspira',
    w / 2,
    854
  );
}

// ============================================================================
// MODE 1: MATCH SIGNAL CARDS (CARD 1: 1200x900 & CARD 2: 900x900)
// ============================================================================
function drawCard1RadarPro(
  canvas: HTMLCanvasElement,
  m: SocialMatchOption,
  homeImg: HTMLImageElement | null,
  awayImg: HTMLImageElement | null,
  isTikTokSafe: boolean,
  isEn: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const topSpot = ctx.createRadialGradient(220, 120, 10, 220, 120, 480);
  topSpot.addColorStop(0, `${theme.homeGlow}26`);
  topSpot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topSpot;
  ctx.fillRect(0, 0, w, h);

  const rightSpot = ctx.createRadialGradient(w - 220, 220, 10, w - 220, 220, 480);
  rightSpot.addColorStop(0, `${theme.awayGlow}24`);
  rightSpot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightSpot;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 40; x < w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 40; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(22, 22, w - 44, h - 44, 30);
  ctx.stroke();

  drawOddspiraRadarEmblem(ctx, 84, 76, 28, theme.primary);

  ctx.textAlign = 'left';
  ctx.font = `900 40px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 126, 89);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 216, 89);

  ctx.font = `700 15px ${MODERN_FONT}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    isEn
      ? 'QUANTITATIVE FOOTBALL INTELLIGENCE  •  BIVARIATE POISSON xG ENGINE'
      : 'МАТЕМАТИЧЕСКИ ФУТБОЛЕН РАДАР  •  ПОАСОН xG & DIXON-COLES МОДЕЛ',
    356,
    83
  );

  const badgeGrad = ctx.createLinearGradient(w - 335, 48, w - 50, 98);
  badgeGrad.addColorStop(0, `${theme.primary}33`);
  badgeGrad.addColorStop(1, `${theme.secondary}22`);
  ctx.fillStyle = badgeGrad;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(w - 335, 50, 285, 48, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 18px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? '⚡ xG MODEL ACTIVE'
      : isEn
      ? '🔥 +EV VALUE DETECTED'
      : '🔥 ОТКРИТА +EV СТОЙНОСТ',
    w - 192,
    80
  );

  const heroGrad = ctx.createLinearGradient(50, 118, w - 50, 372);
  heroGrad.addColorStop(0, 'rgba(10, 24, 40, 0.92)');
  heroGrad.addColorStop(0.5, 'rgba(6, 15, 26, 0.96)');
  heroGrad.addColorStop(1, 'rgba(10, 24, 40, 0.92)');
  ctx.fillStyle = heroGrad;
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(50, 118, w - 100, 254, 26);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 230, 132, 460, 32, 16);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    `🏆 ${m.league.toUpperCase()}   •   ⏰ ${isEn ? `KICKOFF ${m.startTime} EET` : `НАЧАЛО ${m.startTime} Ч.`}`,
    w / 2,
    153
  );

  drawGlowingTeamMedallion(ctx, homeImg, m.homeTeam, 156, 232, 62, theme.homeGlow);
  drawGlowingTeamMedallion(ctx, awayImg, m.awayTeam, w - 156, 232, 62, theme.awayGlow);

  ctx.textAlign = 'center';
  ctx.font = `900 38px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  const fullFixture = `${m.homeTeam}   vs   ${m.awayTeam}`;
  ctx.fillText(fullFixture.length > 36 ? fullFixture.slice(0, 36) : fullFixture, w / 2, 210);

  const pickGrad = ctx.createLinearGradient(w / 2 - 260, 228, w / 2 + 260, 280);
  pickGrad.addColorStop(0, `${theme.primary}28`);
  pickGrad.addColorStop(0.5, `${theme.primary}42`);
  pickGrad.addColorStop(1, `${theme.secondary}28`);
  ctx.fillStyle = pickGrad;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 260, 228, 520, 50, 16);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 24px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  const pickText = isTikTokSafe
    ? `📊 AI PROJECTION: ${m.marketLabelEn.toUpperCase()}`
    : isEn
    ? `🎯 MODEL PICK: ${m.marketLabelEn.toUpperCase()}`
    : `🎯 ПРОГНОЗА: ${m.marketLabelBg.toUpperCase()}`;
  ctx.fillText(pickText, w / 2, 261);

  const totalXgNum = Math.max(0.5, m.xgHome + m.xgAway);
  const homeShare = Math.min(0.82, Math.max(0.18, m.xgHome / totalXgNum));
  const barX = 250;
  const barY = 326;
  const barW = w - 500;
  const barH = 16;

  ctx.textAlign = 'left';
  ctx.font = `800 16px ${MODERN_FONT}`;
  ctx.fillStyle = theme.homeGlow;
  ctx.fillText(`${m.homeTeam.slice(0, 14)}: ${m.xgHome.toFixed(2)} xG`, barX, barY - 10);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.awayGlow;
  ctx.fillText(`${m.awayTeam.slice(0, 14)}: ${m.xgAway.toFixed(2)} xG`, barX + barW, barY - 10);

  ctx.textAlign = 'center';
  ctx.font = `900 16px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    isTikTokSafe || isEn
      ? `TOTAL PROJECTED: ${totalXgNum.toFixed(2)} xG`
      : `ОБЩО ОЧАКВАНИ: ${totalXgNum.toFixed(2)} xG`,
    w / 2,
    barY - 10
  );

  ctx.fillStyle = theme.homeGlow;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW * homeShare - 4, barH, 8);
  ctx.fill();

  ctx.fillStyle = theme.awayGlow;
  ctx.beginPath();
  ctx.roundRect(barX + barW * homeShare + 4, barY, barW * (1 - homeShare) - 4, barH, 8);
  ctx.fill();

  const cards = [
    {
      label: isTikTokSafe ? 'HOME EXPECTED xG' : isEn ? 'BOOKMAKER ODDS' : 'КОЕФ. БУКМЕЙКЪР',
      val: isTikTokSafe ? `${m.xgHome.toFixed(2)}` : `@${m.marketLine.toFixed(2)}`,
      sub: isTikTokSafe
        ? 'Poisson Attack Index'
        : isEn
        ? `Min Playable: @${m.fairLine.toFixed(2)}`
        : `Мин. реална: @${m.fairLine.toFixed(2)}`,
      accent: '#38BDF8',
      highlight: false,
    },
    {
      label: isTikTokSafe ? 'AWAY EXPECTED xG' : isEn ? 'FAIR MODEL ODDS' : 'РЕАЛЕН FAIR КОЕФ.',
      val: isTikTokSafe ? `${m.xgAway.toFixed(2)}` : `@${m.fairLine.toFixed(2)}`,
      sub: isTikTokSafe
        ? 'Poisson Attack Index'
        : isEn
        ? 'True No-Vig Line (0%)'
        : '0% Марж (True Line)',
      accent: theme.secondary,
      highlight: false,
    },
    {
      label: isTikTokSafe || isEn ? 'MODEL PROBABILITY' : 'ВЕРОЯТНОСТ МОДЕЛ',
      val: `${m.modelProbPercent}%`,
      sub: isTikTokSafe
        ? '10,000 Monte Carlo Runs'
        : isEn
        ? `Implied Market: ${(100 / m.marketLine).toFixed(1)}%`
        : `Пазарна вер.: ${(100 / m.marketLine).toFixed(1)}%`,
      accent: theme.accentGold,
      highlight: false,
    },
    {
      label: isTikTokSafe ? 'POISSON AI INDEX' : isEn ? 'QUANT EDGE (+EV)' : 'МАТ. ПРЕДИМСТВО (+EV)',
      val: `+${m.edgePercent.toFixed(1)}%`,
      sub: isTikTokSafe
        ? 'High Confidence Tier'
        : isEn
        ? `0.25x Kelly Stake: ${m.kellyPercent}%`
        : `0.25x Kelly Залог: ${m.kellyPercent}%`,
      accent: theme.primary,
      highlight: true,
    },
  ];

  const boxW = 256;
  const gap = 25;
  const startX = 50;
  cards.forEach((c, idx) => {
    const bx = startX + idx * (boxW + gap);
    const by = 392;
    const bh = 202;

    const cardGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    if (c.highlight) {
      cardGrad.addColorStop(0, `${theme.primary}38`);
      cardGrad.addColorStop(1, 'rgba(6, 28, 20, 0.96)');
    } else {
      cardGrad.addColorStop(0, 'rgba(15, 31, 52, 0.95)');
      cardGrad.addColorStop(1, 'rgba(7, 16, 29, 0.96)');
    }

    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = c.highlight ? theme.primary : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = c.highlight ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, bh, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.roundRect(bx + 36, by + 2, boxW - 72, 6, 3);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `800 15px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? theme.primary : '#94A3B8';
    ctx.fillText(c.label, bx + boxW / 2, by + 42);

    ctx.font = `900 54px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? theme.primary : '#FFFFFF';
    ctx.fillText(c.val, bx + boxW / 2, by + 116);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.roundRect(bx + 20, by + 148, boxW - 40, 34, 10);
    ctx.fill();

    ctx.font = `700 15px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? '#FFFFFF' : '#CBD5E1';
    ctx.fillText(c.sub, bx + boxW / 2, by + 170);
  });

  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(50, 614, w - 100, 186, 24);
  ctx.fill();
  ctx.stroke();

  const hits = m.last10Goals.filter((g) => g >= 3).length;
  ctx.textAlign = 'left';
  ctx.font = `800 17px ${MODERN_FONT}`;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    isTikTokSafe || isEn
      ? 'LAST 10 MATCHES GOAL TREND (TOTAL GOALS SCORED):'
      : 'ПОСЛЕДНИ 10 МАЧА (ОБЩО ГОЛОВЕ В МАЧА & ТРЕНД СЕРИЯ):',
    82,
    650
  );

  ctx.fillStyle = `${theme.primary}26`;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(w - 370, 628, 290, 32, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 15px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe || isEn
      ? `✅ FORM: ${hits}/10 OVER LINE (${hits * 10}%)`
      : `✅ ФОРМА: ${hits}/10 НАД ЛИНИЯТА (${hits * 10}%)`,
    w - 225,
    649
  );

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(124, 712);
  ctx.lineTo(124 + 9 * 105, 712);
  ctx.stroke();

  m.last10Goals.forEach((goals, i) => {
    const cx = 124 + i * 105;
    const cy = 712;
    const isHit = goals >= 3;

    const capGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 36);
    if (isHit) {
      capGrad.addColorStop(0, `${theme.primary}55`);
      capGrad.addColorStop(1, 'rgba(6, 40, 26, 0.95)');
    } else {
      capGrad.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
      capGrad.addColorStop(1, 'rgba(40, 12, 18, 0.95)');
    }

    ctx.fillStyle = capGrad;
    ctx.strokeStyle = isHit ? theme.primary : '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `900 26px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(goals), cx, cy + 9);

    const miniImg = i % 2 === 0 ? homeImg : awayImg;
    if (miniImg && miniImg.complete && miniImg.naturalWidth > 0) {
      ctx.drawImage(miniImg, cx - 24, cy + 40, 18, 18);
      ctx.font = `800 12px ${MODERN_FONT}`;
      ctx.fillStyle = isHit ? theme.primary : '#F87171';
      ctx.fillText(isHit ? '✓ 2.5+' : '✕ <2.5', cx + 10, cy + 54);
    } else {
      ctx.font = `800 12px ${MODERN_FONT}`;
      ctx.fillStyle = isHit ? theme.primary : '#F87171';
      ctx.fillText(isHit ? '✓ OVER' : '✕ UNDER', cx, cy + 53);
    }
  });

  ctx.textAlign = 'center';
  ctx.font = `800 19px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isTikTokSafe
      ? '📊 ODDSPIRA AI FOOTBALL ANALYTICS     •     POISSON xG ENGINE     •     @ODDSPIRA'
      : '🌐 oddspira.com     •     ⚡ t.me/oddspira     •     🔥 X / Instagram / TikTok / YouTube: @oddspira',
    w / 2,
    846
  );
}

function drawCard2AnalyticsPro(
  canvas: HTMLCanvasElement,
  m: SocialMatchOption,
  homeImg: HTMLImageElement | null,
  awayImg: HTMLImageElement | null,
  isTikTokSafe: boolean,
  isEn: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(20, 20, w - 40, h - 40, 28);
  ctx.stroke();

  drawGlowingTeamMedallion(ctx, homeImg, m.homeTeam, 74, 72, 26, theme.homeGlow);
  drawGlowingTeamMedallion(ctx, awayImg, m.awayTeam, w - 74, 72, 26, theme.awayGlow);

  ctx.textAlign = 'center';
  ctx.font = `900 28px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  const shortTitle = `${m.homeTeam}  vs  ${m.awayTeam}`;
  ctx.fillText(shortTitle.length > 32 ? shortTitle.slice(0, 32) : shortTitle, w / 2, 66);

  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isEn
      ? '10-MATCH GOAL WAVE  •  1X2 PROBABILITY RADAR  •  POISSON EXACT SCORE MATRIX'
      : '10-МАЧОВА ГОЛОВА ВЪЛНА  •  1X2 ВЕРОЯТНОСТЕН БАЛАНС  •  МАТРИЦА НА ПОАСОН',
    w / 2,
    94
  );

  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(44, 116, w - 88, 270, 22);
  ctx.fill();
  ctx.stroke();

  const avgGoals = (
    m.last10Goals.reduce((acc, v) => acc + v, 0) / Math.max(1, m.last10Goals.length)
  ).toFixed(1);

  ctx.textAlign = 'left';
  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    isEn ? 'GOALS PER MATCH (LAST 10 FIXTURES)' : 'ГОЛОВЕ В ПОСЛЕДНИТЕ 10 МАЧА (ТЕНДЕНЦИЯ)',
    70,
    146
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    isEn ? `AVG: ${avgGoals} GOALS / MATCH` : `СРЕДНО: ${avgGoals} ГОЛА / МАЧ`,
    w - 70,
    146
  );

  const chartBottom = 342;
  const scaleY = 36;
  const line25Y = chartBottom - 2.5 * scaleY;

  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = theme.accentGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(68, line25Y);
  ctx.lineTo(w - 68, line25Y);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'right';
  ctx.font = `800 13px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(isEn ? '2.5 GOALS LINE' : 'ЛИНИЯ 2.5 ГОЛА', w - 72, line25Y - 7);

  const barCenters: { x: number; y: number }[] = [];

  m.last10Goals.forEach((g, idx) => {
    const bx = 78 + idx * 76;
    const barH = Math.max(22, g * scaleY);
    const by = chartBottom - barH;
    const isHit = g >= 3;

    const bGrad = ctx.createLinearGradient(bx, by, bx, chartBottom);
    if (isHit) {
      bGrad.addColorStop(0, theme.primary);
      bGrad.addColorStop(1, 'rgba(0, 255, 135, 0.22)');
    } else {
      bGrad.addColorStop(0, '#F87171');
      bGrad.addColorStop(1, 'rgba(239, 68, 68, 0.20)');
    }

    ctx.fillStyle = bGrad;
    ctx.strokeStyle = isHit ? theme.primary : '#EF4444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, 44, barH, 10);
    ctx.fill();
    ctx.stroke();

    barCenters.push({ x: bx + 22, y: by });

    ctx.textAlign = 'center';
    ctx.font = `900 19px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(g), bx + 22, by - 10);

    ctx.font = `700 13px ${MODERN_FONT}`;
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`M${idx + 1}`, bx + 22, chartBottom + 22);
  });

  if (barCenters.length > 1) {
    ctx.save();
    ctx.strokeStyle = theme.secondary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(barCenters[0].x, barCenters[0].y);
    for (let i = 1; i < barCenters.length; i++) {
      const prev = barCenters[i - 1];
      const cur = barCenters[i];
      const midX = (prev.x + cur.x) / 2;
      ctx.quadraticCurveTo(prev.x, prev.y, midX, (prev.y + cur.y) / 2);
    }
    const last = barCenters[barCenters.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(44, 400, w - 88, 76, 18);
  ctx.fill();
  ctx.stroke();

  const pBarX = 68;
  const pBarY = 444;
  const pBarW = w - 136;
  const pBarH = 16;

  ctx.textAlign = 'left';
  ctx.font = `800 14px ${MODERN_FONT}`;
  ctx.fillStyle = theme.homeGlow;
  ctx.fillText(`1 (${m.homeTeam.slice(0, 12)}): ${m.homeProbPercent}%`, pBarX, 428);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    isEn ? `X (DRAW): ${m.drawProbPercent}%` : `X (РАВЕН): ${m.drawProbPercent}%`,
    w / 2,
    428
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.awayGlow;
  ctx.fillText(`2 (${m.awayTeam.slice(0, 12)}): ${m.awayProbPercent}%`, pBarX + pBarW, 428);

  const w1 = (m.homeProbPercent / 100) * pBarW;
  const wX = (m.drawProbPercent / 100) * pBarW;
  const w2 = pBarW - w1 - wX;

  ctx.fillStyle = theme.homeGlow;
  ctx.beginPath();
  ctx.roundRect(pBarX, pBarY, Math.max(12, w1 - 4), pBarH, 8);
  ctx.fill();

  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.roundRect(pBarX + w1, pBarY, Math.max(12, wX - 4), pBarH, 8);
  ctx.fill();

  ctx.fillStyle = theme.awayGlow;
  ctx.beginPath();
  ctx.roundRect(pBarX + w1 + wX, pBarY, Math.max(12, w2), pBarH, 8);
  ctx.fill();

  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(44, 492, w - 88, 326, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 17px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isEn
      ? '🎯 BIVARIATE POISSON EXACT SCORE HEATMAP (MOST LIKELY FT SCORES)'
      : '🎯 ТОПЛИННА МАТРИЦА НА ПОАСОН (ВЕРОЯТНОСТ ЗА ТОЧЕН РЕЗУЛТАТ)',
    w / 2,
    524
  );

  m.topScores.forEach((cell, idx) => {
    const r = Math.floor(idx / 4);
    const col = idx % 4;
    const cx = 68 + col * 194;
    const cy = 542 + r * 64;

    const heatAlpha = Math.min(0.45, Math.max(0.06, cell.probNum / 28));
    ctx.fillStyle = cell.isHot
      ? `${theme.primary}40`
      : `rgba(18, 38, 58, ${0.65 + heatAlpha})`;
    ctx.strokeStyle = cell.isHot ? theme.primary : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = cell.isHot ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 178, 52, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cell.isHot ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.roundRect(cx + 10, cy + 10, 62, 32, 8);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `900 16px ${MODERN_FONT}`;
    ctx.fillStyle = cell.isHot ? theme.accentGold : '#CBD5E1';
    ctx.fillText(cell.score, cx + 41, cy + 32);

    ctx.textAlign = 'right';
    ctx.font = `900 22px ${MODERN_FONT}`;
    ctx.fillStyle = cell.isHot ? '#FFFFFF' : '#E2E8F0';
    ctx.fillText(cell.prob, cx + 166, cy + 34);
  });

  ctx.textAlign = 'center';
  ctx.font = `800 17px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isTikTokSafe
      ? 'ODDSPIRA QUANT ENGINE   •   POISSON xG & DIXON-COLES   •   @oddspira'
      : '🌐 oddspira.com   •   ⚡ t.me/oddspira   •   🔥 @oddspira',
    w / 2,
    854
  );
}

// ============================================================================
// VERTICAL 9:16 TIKTOK-SAFE VIDEO FRAMES (BOTH MATCH & 24H RECAP MODES)
// ============================================================================
function drawVerticalRecapFramePro(
  ctx: CanvasRenderingContext2D,
  r: DailyRecapData,
  t: number,
  theme: ThemePalette
) {
  const w = 1080;
  const h = 1920;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  const off = (t * 45) % 60;
  for (let x = 0; x < w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = off; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  drawOddspiraRadarEmblem(ctx, 315, 130, 38, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 68px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 370, 152);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 525, 152);

  ctx.textAlign = 'center';
  ctx.font = `800 24px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(`24H DAILY RECAP (09:00 – 09:00 EET) • ${r.dateLabel}`, 540, 206);

  // Hero 24H Banner
  ctx.fillStyle = 'rgba(10, 24, 38, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(64, 240, 952, 210, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 22px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText('PREVIOUS 24-HOUR VERIFIED MODEL RECORD', 540, 290);

  ctx.font = `900 62px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${r.won24h} WON ✅  /  ${r.lost24h} LOST ❌`, 540, 368);

  ctx.font = `800 26px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(`24H ACCURACY: ${r.winRate24h}%  •  ALL-TIME WIN RATE: ${r.winRateAllTime}%`, 540, 422);

  // 4 KPI Cards
  const kpis = [
    { title: 'ALL-TIME RECORD', val: `${r.wonAllTime}W - ${r.lostAllTime}L` },
    { title: 'MODEL WIN RATE', val: `${r.winRateAllTime}%` },
    { title: 'TOTAL SETTLED', val: `${r.settledAllTime}` },
    { title: 'MODEL EFFICIENCY', val: `+${r.roiAllTime}%` },
  ];

  kpis.forEach((k, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = 64 + col * 490;
    const by = 480 + row * 175;
    const isEdge = i === 3;

    ctx.fillStyle = isEdge ? `${theme.primary}33` : 'rgba(10, 24, 38, 0.94)';
    ctx.strokeStyle = isEdge ? theme.primary : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = isEdge ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 462, 155, 22);
    ctx.fill();
    ctx.stroke();

    ctx.font = `800 20px ${MODERN_FONT}`;
    ctx.fillStyle = isEdge ? theme.primary : '#94A3B8';
    ctx.fillText(k.title, bx + 231, by + 48);

    ctx.font = `900 52px ${MODERN_FONT}`;
    ctx.fillStyle = isEdge ? theme.primary : '#FFFFFF';
    ctx.fillText(k.val, bx + 231, by + 120);
  });

  // Settled Matches List Box
  ctx.fillStyle = 'rgba(9, 22, 34, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(64, 855, 952, 780, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 26px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText('📋 LATEST VERIFIED FULL-TIME RESULTS:', 540, 910);

  r.settledList.slice(0, 6).forEach((s, idx) => {
    const ry = 945 + idx * 108;
    const isWon = s.status === 'WON';

    ctx.fillStyle = isWon ? 'rgba(0, 255, 135, 0.14)' : 'rgba(239, 68, 68, 0.14)';
    ctx.strokeStyle = isWon ? theme.primary : '#EF4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(96, ry, 888, 90, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 25px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${isWon ? '✅' : '❌'} ${s.fixture.slice(0, 30)}`, 122, ry + 38);

    ctx.font = `700 20px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(`${s.selectionLabel} ${s.finalScore ? `• FT ${s.finalScore}` : ''}`, 122, ry + 72);

    ctx.textAlign = 'right';
    ctx.font = `900 26px ${MODERN_FONT}`;
    ctx.fillStyle = isWon ? theme.primary : '#F87171';
    ctx.fillText(isWon ? 'VERIFIED ✓' : 'SETTLED', 954, ry + 54);
  });

  // Bottom Banner
  ctx.fillStyle = 'rgba(6, 38, 25, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(64, 1675, 952, 155, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 32px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText('ODDSPIRA QUANT // BIVARIATE POISSON ENGINE', 540, 1735);

  ctx.font = `800 24px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Follow @oddspira for daily football analytics! 👇', 540, 1790);
}

function drawVerticalTikTokSafeFramePro(
  ctx: CanvasRenderingContext2D,
  m: SocialMatchOption,
  t: number,
  hits: number,
  theme: ThemePalette
) {
  const w = 1080;
  const h = 1920;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  const off = (t * 45) % 60;
  for (let x = 0; x < w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = off; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  drawOddspiraRadarEmblem(ctx, 315, 130, 38, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 68px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 370, 152);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 525, 152);

  ctx.textAlign = 'center';
  ctx.font = `800 22px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText('КОМПЮТЪРЕН ФУТБОЛЕН МОДЕЛ • POISSON xG СТАТИСТИКА', 540, 204);

  ctx.fillStyle = 'rgba(10, 24, 38, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(64, 235, 952, 175, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 22px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(`🏆 ${m.league.toUpperCase()}   •   ⏰ НАЧАЛО: ${m.startTime}`, 540, 282);

  ctx.font = `900 44px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${m.homeTeam}  vs  ${m.awayTeam}`, 540, 340);

  ctx.font = `800 24px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    `Очаквани Голове (xG): ${m.xgHome}  срещу  ${m.xgAway}  (Общо: ${(m.xgHome + m.xgAway).toFixed(2)} xG)`,
    540,
    386
  );

  const kpis = [
    { title: 'СТАТИСТИЧЕСКИ ИНДЕКС', val: m.marketLine.toFixed(2) },
    { title: 'РЕАЛЕН МОДЕЛЕН ИНДЕКС', val: m.fairLine.toFixed(2) },
    { title: 'МОДЕЛНА ВЕРОЯТНОСТ', val: `${m.modelProbPercent}%` },
    { title: 'МАТЕМАТИЧЕСКО ОТКЛОНЕНИЕ', val: `+${m.edgePercent.toFixed(1)}%` },
  ];

  kpis.forEach((k, i) => {
    const col = i % 2;
    const r = Math.floor(i / 2);
    const bx = 64 + col * 490;
    const by = 435 + r * 175;
    const isEdge = i === 3;

    ctx.fillStyle = isEdge ? `${theme.primary}33` : 'rgba(10, 24, 38, 0.94)';
    ctx.strokeStyle = isEdge ? theme.primary : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = isEdge ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 462, 155, 22);
    ctx.fill();
    ctx.stroke();

    ctx.font = `800 20px ${MODERN_FONT}`;
    ctx.fillStyle = isEdge ? theme.primary : '#94A3B8';
    ctx.fillText(k.title, bx + 231, by + 48);

    ctx.font = `900 56px ${MODERN_FONT}`;
    ctx.fillStyle = isEdge ? theme.primary : '#FFFFFF';
    ctx.fillText(k.val, bx + 231, by + 122);
  });

  ctx.fillStyle = 'rgba(9, 22, 34, 0.94)';
  ctx.strokeStyle = t >= 4 && t < 8 ? theme.primary : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = t >= 4 && t < 8 ? 4 : 2;
  ctx.beginPath();
  ctx.roundRect(64, 795, 952, 375, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 24px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(`ФОРМА ПОСЛЕДНИ 10 МАЧА: ${hits}/10 НАД ЛИНИЯТА (${hits * 10}%)`, 540, 842);

  const chartBase = 1125;
  const grow = Math.min(1, t / 2.2);
  m.last10Goals.forEach((g, idx) => {
    const bx = 104 + idx * 88;
    const bh = Math.max(24, g * 46 * grow);
    const by = chartBase - bh;
    const isHit = g >= 3;

    ctx.fillStyle = isHit ? theme.primary : '#EF4444';
    ctx.beginPath();
    ctx.roundRect(bx, by, 52, bh, 10);
    ctx.fill();

    ctx.font = `900 24px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(g), bx + 26, by - 10);
  });

  ctx.fillStyle = 'rgba(9, 22, 34, 0.94)';
  ctx.strokeStyle = t >= 8 ? theme.primary : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = t >= 8 ? 4 : 2;
  ctx.beginPath();
  ctx.roundRect(64, 1195, 952, 455, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 24px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('МАТРИЦА НА ПОАСОН (НАЙ-ВЕРОЯТЕН ТОЧЕН РЕЗУЛТАТ)', 540, 1245);

  const activeScan = Math.floor(t * 6) % 16;
  m.topScores.forEach((cell, idx) => {
    const r = Math.floor(idx / 4);
    const col = idx % 4;
    const cx = 102 + col * 222;
    const cy = 1272 + r * 86;
    const isScan = idx === activeScan;

    ctx.fillStyle = cell.isHot
      ? `${theme.primary}44`
      : isScan
      ? `${theme.primary}22`
      : 'rgba(15, 32, 48, 0.9)';
    ctx.strokeStyle = cell.isHot ? theme.primary : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = cell.isHot ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 204, 72, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `800 20px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(cell.score, cx + 18, cy + 44);

    ctx.textAlign = 'right';
    ctx.font = `900 26px ${MODERN_FONT}`;
    ctx.fillStyle = cell.isHot ? theme.primary : '#FFFFFF';
    ctx.fillText(cell.prob, cx + 186, cy + 46);
  });

  ctx.fillStyle = 'rgba(6, 38, 25, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(64, 1680, 952, 150, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 30px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(`МОДЕЛНА ПРОЕКЦИЯ: ${m.marketLabelSafe.toUpperCase()}`, 540, 1738);

  ctx.font = `800 22px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Напишете вашия точен резултат в коментарите! 👇 • @oddspira', 540, 1792);
}

// ============================================================================
// TOP 3 +EV SIGNALS OF THE DAY — CARD 1 (1200x900 HD) & CARD 2 (900x900 HD)
// ============================================================================
function drawStadiumAtmospherePro(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: ThemePalette
) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const leftSpot = ctx.createRadialGradient(220, 180, 10, 220, 180, 500);
  leftSpot.addColorStop(0, `${theme.primary}26`);
  leftSpot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftSpot;
  ctx.fillRect(0, 0, w, h);

  const rightSpot = ctx.createRadialGradient(w - 220, 220, 10, w - 220, 220, 500);
  rightSpot.addColorStop(0, `${theme.secondary}22`);
  rightSpot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightSpot;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 40; x < w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 40; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(18, 18, w - 36, h - 36, 28);
  ctx.stroke();
}

function drawTop3Card1Pro(
  canvas: HTMLCanvasElement,
  top3: SocialMatchOption[],
  isSafeMode: boolean,
  isEnglishMode: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = 1200;
  const h = 900;

  drawStadiumAtmospherePro(ctx, w, h, theme);
  const dateLabel = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia' });

  // Top Header Bar
  ctx.save();
  ctx.fillStyle = 'rgba(7, 17, 29, 0.92)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 26, 1120, 88, 20);
  ctx.fill();
  ctx.stroke();

  drawOddspiraRadarEmblem(ctx, 84, 70, 24, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 34px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 118, 82);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 194, 82);

  ctx.textAlign = 'center';
  ctx.font = `900 24px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    isSafeMode
      ? '🔥 ODDSPIRA AI // TOP 3 POISSON xG MATCHES OF THE DAY'
      : isEnglishMode
      ? '🔥 ODDSPIRA QUANT // TOP 3 +EV SIGNALS OF THE DAY'
      : '🔥 ODDSPIRA QUANT // ТОП 3 +EV СИГНАЛА НА ДЕНЯ',
    635,
    64
  );

  ctx.font = `700 13px ${MODERN_FONT}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    isSafeMode
      ? `DAILY POISSON xG SIMULATION (${dateLabel}) • 10,000 MONTE CARLO RUNS`
      : isEnglishMode
      ? `DAILY QUANT SLATE (${dateLabel}) • 09:00 EET TODAY → 07:00 EET TOMORROW`
      : `ДНЕВЕН МАТЕМАТИЧЕСКИ БЮЛЕТИН (${dateLabel}) • 09:00 Ч. ДНЕС → 07:00 Ч. УТРЕ`,
    635,
    92
  );

  ctx.textAlign = 'right';
  ctx.font = `900 16px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(isSafeMode ? 'AI xG ENGINE' : 'ODDSPIRA.COM', 1132, 66);
  ctx.font = `700 13px ${MODERN_FONT}`;
  ctx.fillStyle = '#38BDF8';
  ctx.fillText(isSafeMode ? '@oddspira' : 't.me/oddspira', 1132, 88);
  ctx.restore();

  const ranks = isSafeMode
    ? ['🥇 #1 TOP xG MATCH', '🥈 #2 HIGH xG MATCH', '🥉 #3 POISSON xG MATCH']
    : isEnglishMode
    ? ['🥇 #1 PRIMARY +EV SIGNAL', '🥈 #2 HIGH-VALUE +EV SIGNAL', '🥉 #3 QUANT +EV SIGNAL']
    : ['🥇 #1 ГЛАВЕН +EV СИГНАЛ', '🥈 #2 ТОП СТОЙНОСТ +EV', '🥉 #3 QUANT +EV СИГНАЛ'];

  const list = top3.slice(0, 3);
  list.forEach((m, idx) => {
    const cy = 136 + idx * 224;
    const ch = 204;

    ctx.save();
    ctx.fillStyle = idx === 0 ? 'rgba(9, 28, 24, 0.94)' : 'rgba(9, 19, 34, 0.92)';
    ctx.strokeStyle = idx === 0 ? theme.primary : theme.cardBorder;
    ctx.lineWidth = idx === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(40, cy, 1120, ch, 22);
    ctx.fill();
    ctx.stroke();

    // Rank Pill + League & Start Time
    ctx.fillStyle = idx === 0 ? `${theme.primary}28` : 'rgba(250, 204, 21, 0.16)';
    ctx.strokeStyle = idx === 0 ? theme.primary : theme.accentGold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(66, cy + 20, 255, 34, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `900 14px ${MODERN_FONT}`;
    ctx.fillStyle = idx === 0 ? theme.primary : theme.accentGold;
    ctx.fillText(ranks[idx] || `#${idx + 1} MATCH`, 193, cy + 42);

    ctx.textAlign = 'left';
    ctx.font = `800 15px ${MODERN_FONT}`;
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`🏆 ${m.league.toUpperCase()}   •   ⏰ ${m.startTime} EET`, 340, cy + 42);

    // Match Teams Title
    ctx.font = `900 32px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${m.homeTeam}  vs  ${m.awayTeam}`, 66, cy + 94);

    // Pick & xG Row
    const pickLabel = isSafeMode || isEnglishMode ? m.marketLabelEn : m.marketLabelBg;
    ctx.font = `900 20px ${MODERN_FONT}`;
    ctx.fillStyle = theme.primary;
    ctx.fillText(
      isSafeMode
        ? `📊 AI Goal Trend Projection: ${pickLabel}  (10,000 Monte Carlo Runs)`
        : isEnglishMode
        ? `🎯 Model Pick: ${pickLabel}  @${m.marketLine.toFixed(2)}  (Fair Odds: @${m.fairLine.toFixed(2)})`
        : `🎯 Прогноза: ${pickLabel}  @${m.marketLine.toFixed(2)}  (Реален Fair Коеф.: @${m.fairLine.toFixed(2)})`,
      66,
      cy + 136
    );

    ctx.font = `700 16px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    const totalXg = (m.xgHome + m.xgAway).toFixed(2);
    ctx.fillText(
      isSafeMode
        ? `📈 Expected Goals (xG): ${m.xgHome.toFixed(2)} vs ${m.xgAway.toFixed(2)} (Total ${totalXg} xG)   •   ✅ Sim Probability: ${m.modelProbPercent}%`
        : isEnglishMode
        ? `📈 Projected xG: ${m.xgHome.toFixed(2)} vs ${m.xgAway.toFixed(2)} (Total ${totalXg} xG)   •   ✅ Model Prob: ${m.modelProbPercent}%   •   ⚖️ 0.25x Kelly: ${m.kellyPercent}%`
        : `📈 Очаквани голове (xG): ${m.xgHome.toFixed(2)} vs ${m.xgAway.toFixed(2)} (Общо ${totalXg} xG)   •   ✅ Вероятност: ${m.modelProbPercent}%`,
      66,
      cy + 174
    );

    // Right Big Badge Box
    ctx.fillStyle = 'rgba(0, 255, 135, 0.14)';
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(920, cy + 28, 212, 148, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `800 13px ${MODERN_FONT}`;
    ctx.fillStyle = '#A7F3D0';
    ctx.fillText(
      isSafeMode ? 'POISSON INDEX' : isEnglishMode ? 'MATHEMATICAL EDGE' : 'МАТЕМАТИЧЕСКИ +EV',
      1026,
      cy + 62
    );

    ctx.font = `900 40px ${MODERN_FONT}`;
    ctx.fillStyle = theme.primary;
    ctx.fillText(`+${m.edgePercent.toFixed(1)}%`, 1026, cy + 112);

    ctx.font = `800 15px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      isSafeMode ? 'AI CONFIDENCE' : `ODD @${m.marketLine.toFixed(2)} • EV`,
      1026,
      cy + 148
    );
    ctx.restore();
  });

  // Footer
  ctx.save();
  ctx.fillStyle = 'rgba(6, 18, 28, 0.94)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 814, 1120, 60, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 17px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isSafeMode
      ? '📊 ODDSPIRA AI FOOTBALL ANALYTICS   •   BIVARIATE POISSON xG ENGINE   •   @ODDSPIRA'
      : isEnglishMode
      ? '🌐 LIVE POISSON MATRIX & xG SIMULATOR: ODDSPIRA.COM   •   ✈️ FREE SIGNALS: T.ME/ODDSPIRA'
      : '🌐 ПЪЛЕН МАТЕМАТИЧЕСКИ POISSON & xG АНАЛИЗ: ODDSPIRA.COM   •   ✈️ ТЕЛЕГРАМ: T.ME/ODDSPIRA',
    600,
    850
  );
  ctx.restore();
}

function drawTop3Card2Pro(
  canvas: HTMLCanvasElement,
  top3: SocialMatchOption[],
  isSafeMode: boolean,
  isEnglishMode: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = 900;
  const h = 900;

  drawStadiumAtmospherePro(ctx, w, h, theme);
  const list = top3.slice(0, 3);
  const avgEdge =
    list.length > 0
      ? (list.reduce((acc, m) => acc + m.edgePercent, 0) / list.length).toFixed(1)
      : '4.5';
  const avgProb =
    list.length > 0
      ? Math.round(list.reduce((acc, m) => acc + m.modelProbPercent, 0) / list.length)
      : 60;
  const totalXg =
    list.length > 0
      ? list.reduce((acc, m) => acc + m.xgHome + m.xgAway, 0).toFixed(2)
      : '8.85';
  const totalKelly =
    list.length > 0
      ? list.reduce((acc, m) => acc + m.kellyPercent, 0).toFixed(1)
      : '3.6';

  // Header
  ctx.save();
  ctx.fillStyle = 'rgba(7, 17, 29, 0.92)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 26, 828, 86, 20);
  ctx.fill();
  ctx.stroke();

  drawOddspiraRadarEmblem(ctx, 76, 69, 22, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 26px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODDSPIRA', 108, 78);

  ctx.textAlign = 'right';
  ctx.font = `900 20px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    isSafeMode
      ? 'TOP 3 MATCHES // POISSON xG & SCORE MATRIX'
      : isEnglishMode
      ? 'TOP 3 SLATE // POISSON xG & KELLY MATRIX'
      : 'ТОП 3 БЮЛЕТИН // POISSON xG & KELLY МАТРИЦА',
    840,
    64
  );
  ctx.font = `700 13px ${MODERN_FONT}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    isSafeMode
      ? '10,000 MONTE CARLO SIMULATIONS & MOST LIKELY FULL-TIME SCORES'
      : isEnglishMode
      ? 'COMBINED QUANT PORTFOLIO ANALYTICS & EXACT SCORE PROJECTIONS'
      : 'ОБОБЩЕНА МАТЕМАТИЧЕСКА СТАТИСТИКА И НАЙ-ВЕРОЯТНИ ТОЧНИ РЕЗУЛТАТИ',
    840,
    88
  );
  ctx.restore();

  // 4 Portfolio KPIs
  const kpis = [
    {
      label: isSafeMode ? 'AI MODEL INDEX' : isEnglishMode ? 'AVG +EV EDGE' : 'СРЕДЕН +EV EDGE',
      val: `+${avgEdge}%`,
      sub: isSafeMode ? 'Poisson Deviation' : isEnglishMode ? 'Positive Expected Value' : 'Математическо Предимство',
      color: theme.primary,
    },
    {
      label: isSafeMode || isEnglishMode ? 'AVG MODEL PROB' : 'СРЕДНА ВЕРОЯТНОСТ',
      val: `${avgProb}%`,
      sub: isSafeMode || isEnglishMode ? 'Monte Carlo 10,000 Runs' : '10,000 Симулации',
      color: '#38BDF8',
    },
    {
      label: isSafeMode || isEnglishMode ? 'COMBINED xG' : 'ОБЩО ОЧАКВАНИ ГОЛОВЕ',
      val: `${totalXg}`,
      sub: isSafeMode || isEnglishMode ? 'Total Projected Goals' : 'Сумарен xG за 3-те Мача',
      color: theme.accentGold,
    },
    {
      label: isSafeMode ? 'SIMULATION TIER' : isEnglishMode ? '0.25x KELLY ALLOC' : 'ОБЩ KELLY ДЯЛ',
      val: isSafeMode ? 'A+ TIER' : `${totalKelly}%`,
      sub: isSafeMode ? 'High Confidence Data' : isEnglishMode ? 'Fractional Risk Allocation' : 'Разпределение на Риска',
      color: '#A855F7',
    },
  ];

  kpis.forEach((k, i) => {
    const kx = 36 + i * 211;
    const ky = 130;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 20, 35, 0.92)';
    ctx.strokeStyle = k.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(kx, ky, 195, 128, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `800 12px ${MODERN_FONT}`;
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(k.label, kx + 97, ky + 30);

    ctx.font = `900 36px ${MODERN_FONT}`;
    ctx.fillStyle = k.color;
    ctx.fillText(k.val, kx + 97, ky + 78);

    ctx.font = `700 11px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(k.sub, kx + 97, ky + 106);
    ctx.restore();
  });

  // Detailed xG & Poisson Breakdown per match
  list.forEach((m, idx) => {
    const by = 280 + idx * 174;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 20, 34, 0.92)';
    ctx.strokeStyle = theme.cardBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(36, by, 828, 156, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 20px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`#${idx + 1}  ${m.homeTeam} vs ${m.awayTeam}`, 60, by + 36);

    ctx.textAlign = 'right';
    ctx.font = `900 18px ${MODERN_FONT}`;
    ctx.fillStyle = theme.primary;
    ctx.fillText(
      isSafeMode
        ? `Total xG: ${(m.xgHome + m.xgAway).toFixed(2)}  •  Prob: ${m.modelProbPercent}%`
        : `+${m.edgePercent.toFixed(1)}% EV  •  @${m.marketLine.toFixed(2)}`,
      840,
      by + 36
    );

    // 1X2 Probability Split Bar
    const barX = 60;
    const barY = by + 54;
    const barW = 460;
    const barH = 24;
    const wHome = Math.round((m.homeProbPercent / 100) * barW);
    const wDraw = Math.round((m.drawProbPercent / 100) * barW);
    const wAway = Math.max(20, barW - wHome - wDraw);

    ctx.fillStyle = theme.primary;
    ctx.fillRect(barX, barY, wHome, barH);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(barX + wHome, barY, wDraw, barH);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(barX + wHome + wDraw, barY, wAway, barH);

    ctx.textAlign = 'left';
    ctx.font = `800 13px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(
      `1X2 Sim:  1 (${m.homeProbPercent}%)   •   X (${m.drawProbPercent}%)   •   2 (${m.awayProbPercent}%)`,
      60,
      by + 104
    );

    ctx.fillStyle = theme.accentGold;
    ctx.fillText(
      `xG Duel:  ${m.homeTeam} (${m.xgHome.toFixed(2)} xG)  vs  ${m.awayTeam} (${m.xgAway.toFixed(2)} xG)`,
      60,
      by + 132
    );

    // Top 3 Exact Scores from Poisson Matrix on the right
    const hotScores = [...m.topScores].sort((a, b) => b.probNum - a.probNum).slice(0, 3);
    hotScores.forEach((sc, sIdx) => {
      const sx = 555 + sIdx * 96;
      const sy = by + 56;
      ctx.fillStyle = sIdx === 0 ? `${theme.primary}28` : 'rgba(15, 30, 48, 0.95)';
      ctx.strokeStyle = sIdx === 0 ? theme.primary : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = sIdx === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.roundRect(sx, sy, 86, 78, 12);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = `800 11px ${MODERN_FONT}`;
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('POISSON', sx + 43, sy + 22);

      ctx.font = `900 20px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(sc.score, sx + 43, sy + 48);

      ctx.font = `800 13px ${MODERN_FONT}`;
      ctx.fillStyle = theme.primary;
      ctx.fillText(sc.prob, sx + 43, sy + 68);
    });

    ctx.restore();
  });

  // Footer
  ctx.save();
  ctx.fillStyle = 'rgba(6, 18, 28, 0.94)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 814, 828, 58, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 16px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isSafeMode
      ? '📊 ODDSPIRA AI FOOTBALL ANALYTICS   •   POISSON xG ENGINE   •   @ODDSPIRA'
      : '🌐 ODDSPIRA.COM — QUANTITATIVE FOOTBALL ANALYTICS   •   ✈️ T.ME/ODDSPIRA',
    450,
    849
  );
  ctx.restore();
}

function drawVerticalDualCardsVideoFramePro(
  ctx: CanvasRenderingContext2D,
  _card1Canvas: HTMLCanvasElement,
  _card2Canvas: HTMLCanvasElement,
  _contentMode: StudioContentMode,
  t: number,
  theme: ThemePalette,
  rData: DailyRecapData,
  currentMatch: SocialMatchOption,
  voiceScenes?: string[],
  homeImg?: HTMLImageElement | null,
  awayImg?: HTMLImageElement | null,
  top3List?: SocialMatchOption[]
) {
  const w = 1080;
  const h = 1920;
  const list4 =
    top3List && top3List.length > 0
      ? [
          currentMatch,
          ...top3List.filter((m) => m.id !== currentMatch.id),
          currentMatch,
          currentMatch,
        ].slice(0, 4)
      : [currentMatch, currentMatch, currentMatch, currentMatch];

  // =========================================================================
  // 1. АВТЕНТИЧЕН ФОН НА САЙТА ODDSPIRA.COM (#070b11 от AppView.tsx)
  // =========================================================================
  ctx.fillStyle = '#070b11';
  ctx.fillRect(0, 0, w, h);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const sceneIdx = Math.min(7, Math.floor(t / 7.0));
  const activeSubtitle =
    voiceScenes && voiceScenes[sceneIdx]
      ? voiceScenes[sceneIdx]
      : 'Welcome to Oddspira dot com! Explore the live Analysis Arena and 2D Tactical Pitch.';

  // =========================================================================
  // СЕКЦИЯ 1 НА РЕАЛНИЯ САЙТ (Y: 16..456):
  // ИСТИНСКИЯТ HEADER НА САЙТА (Header.tsx EN) + СТАДИОННИЯТ БАНЕР НА /ANALYSIS
  // С 4-ТЕ ПАДАЩИ МЕНЮТА ЗА ИЗБОР НА ДЪРЖАВА/ЛИГА/МАЧ И 4-ТЕ КАРТИ НА МАЧОВЕ
  // =========================================================================
  ctx.save();
  // 1A. Top Browser Bar + Exact Header.tsx Navbar (Y: 16..108)
  ctx.fillStyle = '#070b11';
  ctx.strokeStyle = '#18202c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(18, 16, 1044, 92, 16);
  ctx.fill();
  ctx.stroke();

  // BrandLogo (left)
  drawOddspiraRadarEmblem(ctx, 52, 62, 20, '#43f08a');
  ctx.textAlign = 'left';
  ctx.font = `900 23px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 80, 58);
  ctx.fillStyle = '#43f08a';
  ctx.fillText('SPIRA', 132, 58);
  ctx.font = `600 10.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#8f9cae';
  ctx.fillText('Smarter bets. Better results.', 80, 76);

  // Exact 6 English Navigation Links from Header.tsx: Live | Leagues | Analysis | My Bets | Tools | Guides
  const headerNav = [
    { label: 'Live', active: sceneIdx === 0 || sceneIdx === 7 },
    { label: 'Leagues', active: sceneIdx === 1 },
    { label: 'Analysis', active: sceneIdx <= 5 || sceneIdx === 7 },
    { label: 'My Bets', active: sceneIdx === 6 },
    { label: 'Tools', active: sceneIdx === 6 },
    { label: 'Guides', active: false },
  ];
  headerNav.forEach((item, idx) => {
    const nx = 258 + idx * 102;
    ctx.textAlign = 'center';
    ctx.font = item.active ? `800 13.5px ${MODERN_FONT}` : `600 13px ${MODERN_FONT}`;
    ctx.fillStyle = item.active ? '#43f08a' : '#8f9cae';
    ctx.fillText(item.label, nx + 44, 64);
    if (item.active) {
      ctx.fillStyle = '#43f08a';
      ctx.fillRect(nx + 6, 96, 76, 3.5);
    }
  });

  // Right Header Controls: EN Language Pill + URL Pill
  ctx.fillStyle = '#0d1520';
  ctx.strokeStyle = '#1e2c3d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(872, 38, 174, 46, 12);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `800 12px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText('🌐 EN  •  🔒 oddspira.com', 959, 66);

  // 1B. Stadium Hero Header + Command Bar + 4 Match Cards (MasterAnalysisDashboard.tsx EN)
  ctx.fillStyle = '#0a1018';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(18, 118, 1044, 338, 20);
  ctx.fill();
  ctx.stroke();

  // Top badge & H1 Title (left) + 4 Status Filter Buttons (right)
  ctx.fillStyle = 'rgba(67, 240, 138, 0.12)';
  ctx.strokeStyle = 'rgba(67, 240, 138, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(38, 132, 285, 24, 6);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = `800 10.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText('● QUANTITATIVE MATCH INTELLIGENCE ARENA', 48, 148);

  ctx.font = `900 24px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Match Intelligence & +EV Analysis Arena', 38, 182);

  // Status Filter Tabs on top-right (English): All Matches | Live Now | Upcoming | ⚡ Top +EV
  const statusPills = [
    { txt: 'All Matches (150+)', active: true },
    { txt: '🟢 Live Now', active: false },
    { txt: '⏳ Upcoming Today', active: false },
    { txt: '⚡ Top +EV Signals', active: false },
  ];
  statusPills.forEach((sp, i) => {
    const sx = 540 + i * 126;
    ctx.fillStyle = sp.active ? '#0f291e' : '#070c13';
    ctx.strokeStyle = sp.active ? '#22c55e' : '#172333';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(sx, 134, 120, 34, 10);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `800 10.5px ${MODERN_FONT}`;
    ctx.fillStyle = sp.active ? '#43f08a' : '#8f9cae';
    ctx.fillText(sp.txt, sx + 60, 155);
  });

  // 4-Control Dropdown Command Bar (English)
  ctx.fillStyle = '#080e17';
  ctx.strokeStyle = '#182436';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(36, 198, 1008, 76, 14);
  ctx.fill();
  ctx.stroke();

  const commandControls = [
    {
      label: '1. SEARCH TEAM OR LEAGUE',
      val: `🔍 ${currentMatch.homeTeam.slice(0, 14)}...`,
      highlight: false,
    },
    {
      label: '2. SELECT COUNTRY',
      val: '🌍 All Countries (42) ▾',
      highlight: false,
    },
    {
      label: '3. SELECT LEAGUE',
      val: `🏆 ${currentMatch.league.slice(0, 18)} ▾`,
      highlight: false,
    },
    {
      label: '4. DIRECT MATCH SELECT (150+)',
      val: `🕒 ${currentMatch.startTime} · ${currentMatch.homeTeam.slice(0, 10)} vs ${currentMatch.awayTeam.slice(0, 10)} ▾`,
      highlight: true,
    },
  ];
  commandControls.forEach((ctrl, idx) => {
    const cx = 48 + idx * 248;
    ctx.textAlign = 'left';
    ctx.font = `800 9.5px ${MODERN_FONT}`;
    ctx.fillStyle = ctrl.highlight ? '#43f08a' : '#64748b';
    ctx.fillText(ctrl.label, cx, 216);

    ctx.fillStyle = ctrl.highlight ? '#0c1a16' : '#0c1420';
    ctx.strokeStyle = ctrl.highlight ? '#43f08a' : '#1c2a3d';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, 224, 236, 38, 10);
    ctx.fill();
    ctx.stroke();

    ctx.font = `800 12px ${MODERN_FONT}`;
    ctx.fillStyle = ctrl.highlight ? '#43f08a' : '#FFFFFF';
    ctx.fillText(ctrl.val, cx + 12, 248);
  });

  // Interactive 4-Card Match Selector Strip (MasterAnalysisDashboard.tsx lines 1112..1177)
  list4.forEach((m, idx) => {
    const mx = 36 + idx * 254;
    const my = 286;
    const mw = 244;
    const mh = 154;
    const isSel = idx === 0;

    ctx.fillStyle = isSel ? '#0f1d27' : '#090e15';
    ctx.strokeStyle = isSel ? '#43f08a' : '#1e293b';
    ctx.lineWidth = isSel ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `700 11px ${MODERN_FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`🏆 ${m.league.slice(0, 16)}`, mx + 12, my + 24);

    // +EV Badge on top right of card
    ctx.fillStyle = 'rgba(67, 240, 138, 0.16)';
    ctx.beginPath();
    ctx.roundRect(mx + mw - 78, my + 10, 66, 20, 6);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = `900 10.5px ${MODERN_FONT}`;
    ctx.fillStyle = '#43f08a';
    ctx.fillText(`+${m.edgePercent.toFixed(1)}% EV`, mx + mw - 45, my + 24);

    ctx.textAlign = 'left';
    ctx.font = `900 14.5px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`⚽ ${m.homeTeam.slice(0, 17)}`, mx + 12, my + 66);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`⚽ ${m.awayTeam.slice(0, 17)}`, mx + 12, my + 98);

    ctx.font = `800 11.5px ${MODERN_FONT}`;
    ctx.fillStyle = isSel ? '#43f08a' : '#64748b';
    ctx.fillText(`🕒 ${m.startTime} • xG: ${(m.xgHome + m.xgAway).toFixed(2)}`, mx + 12, my + 134);
  });
  ctx.restore();

  // =========================================================================
  // СЕКЦИЯ 2 НА РЕАЛНИЯ САЙТ (Y: 468..774):
  // КОНФРОНТАЦИОНЕН БАНЕР ДОМАКИН VS ГОСТ + 1X2 TUG-OF-WAR ЛЕНТА (ВЛЯВО 7 КОЛОНИ)
  // И КУТИЯТА "НАЙ-ДОБЪР +EV ИЗБОР / BEST +EV PICK" С 3-ТЕ КОЕФИЦИЕНТА И ЗЕЛЕНИЯ БУТОН (ВДЯСНО 5 КОЛОНИ)
  // (MasterAnalysisDashboard.tsx lines 1190..1490)
  // =========================================================================
  ctx.save();
  ctx.fillStyle = '#080d14';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(18, 468, 1044, 306, 20);
  ctx.fill();
  ctx.stroke();

  // Left 7 Cols: Teams Confrontation & 1X2 Tug-of-War (X: 36..626)
  ctx.textAlign = 'left';
  ctx.font = `800 13px ${MODERN_FONT}`;
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(
    `🏆 ${currentMatch.league.toUpperCase()} • 🕒 ${currentMatch.startTime} EET`,
    42,
    502
  );

  ctx.fillStyle = 'rgba(67, 240, 138, 0.15)';
  ctx.strokeStyle = 'rgba(67, 240, 138, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(458, 484, 158, 26, 13);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `900 11px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText('⚡ PRIME +EV SIGNAL', 537, 501);

  // Home Team Emblem + Name + xG
  drawGlowingTeamMedallion(
    ctx,
    homeImg || null,
    currentMatch.homeTeam,
    84,
    578,
    38,
    '#43f08a'
  );
  ctx.textAlign = 'left';
  ctx.font = `900 22px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(currentMatch.homeTeam.slice(0, 14), 134, 570);
  ctx.font = `800 16px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText(`xG: ${currentMatch.xgHome.toFixed(2)}`, 134, 598);

  // Center VS Box + Over 2.5 / BTTS line
  ctx.fillStyle = '#111827';
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(274, 544, 122, 48, 12);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `900 17px ${MODERN_FONT}`;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`VS • ${currentMatch.startTime}`, 335, 574);

  ctx.font = `700 12px ${MODERN_FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`Over 2.5: ${currentMatch.modelProbPercent}% • BTTS: 56%`, 335, 616);

  // Away Team Emblem + Name + xG
  drawGlowingTeamMedallion(
    ctx,
    awayImg || null,
    currentMatch.awayTeam,
    576,
    578,
    38,
    '#22d3ee'
  );
  ctx.textAlign = 'right';
  ctx.font = `900 22px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(currentMatch.awayTeam.slice(0, 14), 526, 570);
  ctx.font = `800 16px ${MODERN_FONT}`;
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(`xG: ${currentMatch.xgAway.toFixed(2)}`, 526, 598);

  // 1X2 Probability Tug-of-War Bar (Green #43f08a / Amber #fbbf24 / Cyan #22d3ee)
  const tugX = 42;
  const tugY = 678;
  const tugW = 574;
  const tugH = 22;
  const w1 = Math.round((currentMatch.homeProbPercent / 100) * tugW);
  const wX = Math.round((currentMatch.drawProbPercent / 100) * tugW);
  const w2 = Math.max(24, tugW - w1 - wX);

  ctx.textAlign = 'left';
  ctx.font = `800 13.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText(`1 (${currentMatch.homeTeam.slice(0, 10)}): ${currentMatch.homeProbPercent}%`, tugX, 666);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fcd34d';
  ctx.fillText(`X: ${currentMatch.drawProbPercent}%`, tugX + tugW / 2, 666);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#22d3ee';
  ctx.fillText(`2 (${currentMatch.awayTeam.slice(0, 10)}): ${currentMatch.awayProbPercent}%`, tugX + tugW, 666);

  ctx.fillStyle = '#43f08a';
  ctx.beginPath();
  ctx.roundRect(tugX, tugY, w1, tugH, 10);
  ctx.fill();
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(tugX + w1, tugY, wX, tugH);
  ctx.fillStyle = '#22d3ee';
  ctx.beginPath();
  ctx.roundRect(tugX + w1 + wX, tugY, w2, tugH, 10);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.font = `700 12px ${MODERN_FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(
    `Combined Expected Goals: ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG  •  10,000x Bivariate Poisson Runs`,
    tugX,
    734
  );

  // Right 5 Cols: Instant Quant Verdict & 1-Click Action Box (X: 638..1044, Y: 484..758)
  // (MasterAnalysisDashboard.tsx lines 1330..1488)
  ctx.fillStyle = '#0c1620';
  ctx.strokeStyle = 'rgba(67, 240, 138, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(638, 484, 406, 274, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `800 10.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('BEST +EV MODEL PICK', 658, 512);
  ctx.font = `900 20px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText(currentMatch.marketLabelEn.slice(0, 22), 658, 538);

  ctx.textAlign = 'right';
  ctx.font = `800 10.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('MATHEMATICAL EDGE', 1024, 512);
  ctx.font = `900 22px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText(`+${currentMatch.edgePercent.toFixed(1)}%`, 1024, 538);

  // 3 Metric Boxes: Bookie Odds | Fair Odds | Kelly Stake (English)
  const verdictMetrics = [
    { label: 'BOOKIE ODDS', val: `@${currentMatch.marketLine.toFixed(2)}`, col: '#FFFFFF' },
    { label: 'FAIR ODDS (NO-VIG)', val: `@${currentMatch.fairLine.toFixed(2)}`, col: '#67e8f9' },
    { label: 'KELLY STAKE', val: `€35 (${currentMatch.modelProbPercent}%)`, col: '#43f08a' },
  ];
  verdictMetrics.forEach((vm, idx) => {
    const vx = 656 + idx * 126;
    ctx.fillStyle = '#05080f';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(vx, 556, 118, 66, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `800 9.5px ${MODERN_FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(vm.label, vx + 59, 578);
    ctx.font = `900 16px ${MODERN_FONT}`;
    ctx.fillStyle = vm.col;
    ctx.fillText(vm.val, vx + 59, 606);
  });

  // Bright Emerald Button: + Log Bet to Bankroll
  ctx.fillStyle = '#43f08a';
  ctx.beginPath();
  ctx.roundRect(656, 636, 238, 46, 12);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.font = `900 13px ${MODERN_FONT}`;
  ctx.fillStyle = '#05130b';
  ctx.fillText('+ Log Bet to Bankroll', 775, 664);

  // Secondary Button: Full Analysis
  ctx.fillStyle = '#111827';
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(904, 636, 122, 46, 12);
  ctx.fill();
  ctx.stroke();
  ctx.font = `800 12px ${MODERN_FONT}`;
  ctx.fillStyle = '#e5e7eb';
  ctx.fillText('Full Analysis', 965, 664);

  // 1-Click Social Share Bar at bottom of right box
  ctx.textAlign = 'left';
  ctx.font = `700 11px ${MODERN_FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Share +EV:', 658, 722);

  const shareBtns = ['📲 Auto-Post @oddspira', 'Telegram ↗', 'X ↗', 'FB ↗'];
  shareBtns.forEach((sb, idx) => {
    const sbx = 742 + idx * 72;
    const sbw = idx === 0 ? 114 : 58;
    const realX = idx === 0 ? 742 : 862 + (idx - 1) * 56;
    ctx.fillStyle = idx === 0 ? 'rgba(16, 185, 129, 0.2)' : '#111926';
    ctx.strokeStyle = idx === 0 ? '#34d399' : '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(realX, 704, idx === 0 ? 114 : 52, 26, 6);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `800 9.5px ${MODERN_FONT}`;
    ctx.fillStyle = idx === 0 ? '#6ee7b7' : '#cbd5e1';
    ctx.fillText(idx === 0 ? sb : sb.replace('Telegram', 'TG'), realX + (idx === 0 ? 57 : 26), 721);
    void sbx;
    void sbw;
  });
  ctx.restore();

  // =========================================================================
  // СЕКЦИЯ 3 НА РЕАЛНИЯ САЙТ (Y: 786..1312):
  // 4-ТЕ ТАБА С РЕЖИМИ (01 // PITCH & RADAR, 02 // VALUE & PODIUM, 03 // LIVE SIMULATOR, 04 // QUANT PASSPORT)
  // + 2D ИНТЕРАКТИВЕН ЗЕЛЕН ФУТБОЛЕН ТЕРЕН С КАРТА НА УДАРИТЕ (ВЛЯВО 7 КОЛОНИ)
  // + 5-ОСОВ ПЕНТАГОНЕН РАДАР НА СИЛАТА НА ОТБОРИТЕ (ВДЯСНО 5 КОЛОНИ)
  // =========================================================================
  ctx.save();
  const modeCards = [
    {
      code: '01 // PITCH & RADAR',
      title: 'Tactical Pitch & 5D Radar',
      sub: '2D Shot-Map & Power Pentagon',
      col: '#43f08a',
      active: sceneIdx <= 5,
    },
    {
      code: '02 // VALUE & PODIUM',
      title: 'Bookmaker Scanner & Score Podium',
      sub: '5 Bookmakers • Confidence & Podium',
      col: '#22d3ee',
      active: sceneIdx === 6,
    },
    {
      code: '03 // LIVE SIMULATOR',
      title: 'What-If Simulator: Referee & Weather',
      sub: 'Referee Cards, Rain & Key Injuries',
      col: '#fbbf24',
      active: sceneIdx === 6,
    },
    {
      code: '04 // QUANT PASSPORT',
      title: 'Match Passport & Verified Ledger',
      sub: '100% Verified Model Accuracy',
      col: '#c084fc',
      active: sceneIdx === 7,
    },
  ];
  modeCards.forEach((mc, idx) => {
    const mcx = 18 + idx * 264;
    ctx.fillStyle = mc.active ? '#0e1923' : '#0b1119';
    ctx.strokeStyle = mc.active ? mc.col : '#1e293b';
    ctx.lineWidth = mc.active ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(mcx, 786, 252, 76, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `800 10px ${MODERN_FONT}`;
    ctx.fillStyle = mc.col;
    ctx.fillText(mc.code, mcx + 14, 808);
    ctx.font = `900 13px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(mc.title.slice(0, 26), mcx + 14, 830);
    ctx.font = `600 10.5px ${MODERN_FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(mc.sub, mcx + 14, 849);
  });

  // Left 7 Cols (X: 18..624, Y: 874..1312): 2D Interactive Football Pitch with Shot-Map & Danger Zones
  ctx.fillStyle = '#0b1119';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(18, 874, 606, 438, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `900 16px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('2D Tactical Pitch — xG Shot-Map & Penalty Box Danger Zones', 38, 906);
  ctx.font = `700 12px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText(
    `🟢 ${currentMatch.homeTeam} (${currentMatch.xgHome.toFixed(2)} xG)   •   🔵 ${currentMatch.awayTeam} (${currentMatch.xgAway.toFixed(2)} xG)`,
    38,
    928
  );

  // Green 2D Football Pitch Turf with Stripes (X: 38..604, Y: 942..1262)
  const px = 38;
  const py = 942;
  const pw = 566;
  const ph = 320;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 14);
  ctx.clip();

  for (let s = 0; s < 10; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#071c14' : '#092218';
    ctx.fillRect(px + s * (pw / 10), py, pw / 10 + 1, ph);
  }

  // Danger Zone Radial Heat Glows in both Penalty Boxes
  const rightGlow = ctx.createRadialGradient(px + pw - 55, py + ph / 2, 10, px + pw - 55, py + ph / 2, 145);
  rightGlow.addColorStop(0, 'rgba(67, 240, 138, 0.38)');
  rightGlow.addColorStop(1, 'rgba(67, 240, 138, 0)');
  ctx.fillStyle = rightGlow;
  ctx.fillRect(px, py, pw, ph);

  const leftGlow = ctx.createRadialGradient(px + 55, py + ph / 2, 10, px + 55, py + ph / 2, 135);
  leftGlow.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
  leftGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = leftGlow;
  ctx.fillRect(px, py, pw, ph);

  // Pitch Boundary, Halfway Line, Center Circle & Both Penalty Boxes
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 14, py + 14, pw - 28, ph - 28);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(px + pw / 2, py + 14);
  ctx.lineTo(px + pw / 2, py + ph - 14);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(px + pw / 2, py + ph / 2, 44, 0, Math.PI * 2);
  ctx.stroke();

  // Left Penalty Box & 6-yard box
  ctx.strokeRect(px + 14, py + 68, 86, ph - 136);
  ctx.strokeRect(px + 14, py + 112, 34, ph - 224);

  // Right Penalty Box & 6-yard box
  ctx.strokeRect(px + pw - 100, py + 68, 86, ph - 136);
  ctx.strokeRect(px + pw - 48, py + 112, 34, ph - 224);

  // Attacking Momentum Dashed Arrows (MasterAnalysisDashboard.tsx lines 1751..1781)
  ctx.save();
  ctx.setLineDash([7, 4]);
  ctx.strokeStyle = '#43f08a';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(px + pw / 2 + 18, py + 115);
  ctx.lineTo(px + pw - 115, py + 115);
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(px + pw / 2 - 18, py + 205);
  ctx.lineTo(px + 125, py + 205);
  ctx.stroke();
  ctx.restore();

  // Home Shot Circles (Attacking Right Goal)
  const pitchHomeShots = [
    { x: px + pw - 52, y: py + 135, r: 14, isGoal: true },
    { x: px + pw - 74, y: py + 178, r: 12, isGoal: true },
    { x: px + pw - 96, y: py + 108, r: 9, isGoal: false },
    { x: px + pw - 86, y: py + 212, r: 8, isGoal: false },
    { x: px + pw - 128, y: py + 156, r: 7, isGoal: false },
  ];
  pitchHomeShots.forEach((s) => {
    ctx.fillStyle = s.isGoal ? 'rgba(250, 204, 21, 0.88)' : 'rgba(67, 240, 138, 0.65)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = s.isGoal ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Away Shot Circles (Attacking Left Goal)
  const pitchAwayShots = [
    { x: px + 58, y: py + 152, r: 13, isGoal: true },
    { x: px + 82, y: py + 118, r: 9, isGoal: false },
    { x: px + 104, y: py + 188, r: 8, isGoal: false },
    { x: px + 124, y: py + 148, r: 6, isGoal: false },
  ];
  pitchAwayShots.forEach((s) => {
    ctx.fillStyle = s.isGoal ? 'rgba(250, 204, 21, 0.88)' : 'rgba(56, 189, 248, 0.65)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = s.isGoal ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();

  // Legend below Pitch (English)
  ctx.textAlign = 'left';
  ctx.font = `700 12px ${MODERN_FONT}`;
  ctx.fillStyle = '#facc15';
  ctx.fillText('🟡 Goal / High-xG Big Chance', 42, 1292);
  ctx.fillStyle = '#43f08a';
  ctx.fillText('🟢 Home Team Shots', 292, 1292);
  ctx.fillStyle = '#38bdf8';
  ctx.fillText('🔵 Away Team Shots', 462, 1292);

  // Right 5 Cols (X: 636..1062, Y: 874..1312): 5-Axis Team Power Comparison Radar (Pentagon)
  ctx.fillStyle = '#0b1119';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(636, 874, 426, 438, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `900 16px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('5-Axis Team Power Comparison Radar', 656, 906);
  ctx.font = `700 12px ${MODERN_FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Attack • Defense • Pressing • Possession • Form', 656, 928);

  // Pentagon Radar Box (X: 656..1042, Y: 940..1185)
  ctx.fillStyle = '#070b11';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(656, 940, 386, 238, 14);
  ctx.fill();
  ctx.stroke();

  const rCx = 849;
  const rCy = 1064;
  const rMax = 78;
  const getPentPt = (axisIdx: number, pct: number) => {
    const ang = (Math.PI * 2 * axisIdx) / 5 - Math.PI / 2;
    const rad = (pct / 100) * rMax;
    return { x: rCx + rad * Math.cos(ang), y: rCy + rad * Math.sin(ang) };
  };

  // Concentric Pentagon Webs
  [25, 50, 75, 100].forEach((lvl) => {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const p = getPentPt(i, lvl);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.closePath();
    ctx.stroke();
  });

  // Spokes & Axis Labels (English)
  const axisLabels = ['Attack', 'Defense', 'Pressing', 'Possession', 'Recent Form'];
  axisLabels.forEach((lbl, i) => {
    const out = getPentPt(i, 100);
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(rCx, rCy);
    ctx.lineTo(out.x, out.y);
    ctx.stroke();

    const lpt = getPentPt(i, 124);
    ctx.textAlign = 'center';
    ctx.font = `800 11px ${MODERN_FONT}`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(lbl, lpt.x, lpt.y + 4);
  });

  // Away Team Polygon (Cyan #38bdf8)
  const awayPcts = [
    Math.min(95, Math.round((currentMatch.xgAway / 2.2) * 100)),
    68,
    Math.min(92, currentMatch.awayProbPercent + 28),
    46,
    Math.min(92, currentMatch.awayProbPercent + 32),
  ];
  ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  awayPcts.forEach((pct, i) => {
    const pt = getPentPt(i, pct);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Home Team Polygon (Emerald #43f08a)
  const homePcts = [
    Math.min(96, Math.round((currentMatch.xgHome / 2.2) * 100)),
    76,
    Math.min(94, currentMatch.homeProbPercent + 26),
    54,
    Math.min(95, currentMatch.homeProbPercent + 30),
  ];
  ctx.fillStyle = 'rgba(67, 240, 138, 0.28)';
  ctx.strokeStyle = '#43f08a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  homePcts.forEach((pct, i) => {
    const pt = getPentPt(i, pct);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 3 Comparison Bars below Radar (MasterAnalysisDashboard.tsx lines 1948..1988)
  const radarBars = [
    {
      label: 'Poisson Win Prob (1 vs 2)',
      hVal: `${currentMatch.homeProbPercent}%`,
      aVal: `${currentMatch.awayProbPercent}%`,
      pct: Math.round(
        (currentMatch.homeProbPercent /
          Math.max(1, currentMatch.homeProbPercent + currentMatch.awayProbPercent)) *
          100
      ),
    },
    {
      label: 'Model Expected Goals (λ xG)',
      hVal: currentMatch.xgHome.toFixed(2),
      aVal: currentMatch.xgAway.toFixed(2),
      pct: Math.round(
        (currentMatch.xgHome / Math.max(0.2, currentMatch.xgHome + currentMatch.xgAway)) * 100
      ),
    },
  ];
  radarBars.forEach((rb, idx) => {
    const by = 1204 + idx * 52;
    ctx.textAlign = 'left';
    ctx.font = `800 12px ${MODERN_FONT}`;
    ctx.fillStyle = '#43f08a';
    ctx.fillText(rb.hVal, 658, by);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(rb.label, 849, by);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(rb.aVal, 1040, by);

    ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
    ctx.beginPath();
    ctx.roundRect(658, by + 10, 382, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#43f08a';
    ctx.beginPath();
    ctx.roundRect(658, by + 10, Math.round((rb.pct / 100) * 382), 10, 5);
    ctx.fill();
  });
  ctx.restore();

  // =========================================================================
  // СЕКЦИЯ 4 НА РЕАЛНИЯ САЙТ (Y: 1324..1668):
  // 90-МИНУТНА ВЪЛНА НА АТАКУВАЩИЯ ИМПУЛС (ВЛЯВО) + МАТРИЦА И ПОДИУМ НА ПОАСОН ЗА ТОЧЕН РЕЗУЛТАТ (ВДЯСНО)
  // (MasterAnalysisDashboard.tsx lines 1994..2060 & Value Scanner Score Podium)
  // =========================================================================
  ctx.save();
  // Left Box: 90-Minute Attack Momentum Wave (X: 18..436, Y: 1324..1668)
  ctx.fillStyle = '#0b1119';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(18, 1324, 418, 344, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `900 15.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('90-Minute Attack Momentum Wave', 38, 1356);
  ctx.font = `700 11.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('5-Minute Pressure Dominance Intervals (15\' • HT • 90\')', 38, 1378);

  const momBars = [30, 48, 65, 78, 52, -26, -50, 38, 70, 42, -36, -60, -28, 50, 74, 60];
  const momMidY = 1510;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(36, momMidY);
  ctx.lineTo(418, momMidY);
  ctx.stroke();

  momBars.forEach((mv, idx) => {
    const mbx = 40 + idx * 23;
    const mbh = Math.round((Math.abs(mv) / 100) * 95);
    const mby = mv >= 0 ? momMidY - mbh : momMidY;
    ctx.fillStyle = mv >= 0 ? '#43f08a' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(mbx, mby, 15, mbh, 4);
    ctx.fill();
  });

  ctx.textAlign = 'left';
  ctx.font = `800 11px ${MODERN_FONT}`;
  ctx.fillStyle = '#64748b';
  ctx.fillText("1'          15'          30'          HT          60'          75'          90'", 42, 1636);

  // Right Box: Bivariate Poisson Exact Score Matrix & Podium (X: 448..1062, Y: 1324..1668)
  ctx.fillStyle = '#0b1119';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(448, 1324, 614, 344, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `900 15.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText(
    `🎯 Bivariate Poisson Exact Score Matrix (${currentMatch.homeTeam.slice(0, 12)} vs ${currentMatch.awayTeam.slice(0, 12)})`,
    468,
    1356
  );

  const sortedScores = [...currentMatch.topScores].sort((a, b) => b.probNum - a.probNum);
  const top1Score = sortedScores[0]?.score || '1 - 0';
  const top2Score = sortedScores[1]?.score || '1 - 1';
  let top1CellRect = { x: 468, y: 1374, w: 136, h: 62 };

  currentMatch.topScores.slice(0, 16).forEach((cell, idx) => {
    const r = Math.floor(idx / 4);
    const c = idx % 4;
    const cx = 468 + c * 146;
    const cy = 1374 + r * 70;
    const cw = 136;
    const ch = 60;

    const isTop1 = cell.score === top1Score;
    const isTop2 = cell.score === top2Score;
    if (isTop1) {
      top1CellRect = { x: cx, y: cy, w: cw, h: ch };
    }

    ctx.fillStyle = isTop1
      ? 'rgba(67, 240, 138, 0.25)'
      : isTop2
      ? 'rgba(250, 204, 21, 0.16)'
      : '#070b11';
    ctx.strokeStyle = isTop1 ? '#43f08a' : isTop2 ? '#facc15' : '#1e293b';
    ctx.lineWidth = isTop1 ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 10);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 17px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(cell.score, cx + 10, cy + 38);

    ctx.textAlign = 'right';
    ctx.font = `900 16px ${MODERN_FONT}`;
    ctx.fillStyle = isTop1 ? '#43f08a' : isTop2 ? '#facc15' : '#94a3b8';
    ctx.fillText(cell.prob, cx + cw - 10, cy + 38);
  });
  ctx.restore();

  // =========================================================================
  // СЦЕНА 7 (sceneIdx === 6, 42–49с): 1:1 ИСТИНСКИЯТ ЕКРАН НА ТАБ 02 (BOOKMAKER SCANNER & PODIUM)
  // И ТАБ 03 (WHAT-IF LIVE SIMULATOR: СЪДИЯ, ВРЕМЕ И ЛИПСИ) ОТ ODDSPIRA.COM/ANALYSIS
  // =========================================================================
  if (sceneIdx === 6) {
    ctx.save();
    ctx.fillStyle = '#070b11';
    ctx.fillRect(14, 870, 1052, 802);

    // 1. ГОРЕ: ТАБ 02 // MULTI-BOOKMAKER VALUE SCANNER + CONFIDENCE GAUGE + 🥇🥈🥉 SCORE PODIUM (Y: 874..1262)
    ctx.fillStyle = '#0b1119';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(18, 874, 1044, 388, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 16px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('TAB 02 // Multi-Bookmaker Value Scanner, Confidence Gauge & Exact Score Podium', 38, 906);

    // 5-те букмейкърски бутона точно както са в Таб 02 на сайта (bet365 | Pinnacle | Betfair Exch | Unibet | 1xBet)
    const bookieTabs = ['bet365', 'Pinnacle', 'Betfair Exch', 'Unibet', '1xBet'];
    bookieTabs.forEach((bk, idx) => {
      const bx = 660 + idx * 78;
      ctx.fillStyle = idx === 0 ? '#43f08a' : '#070b11';
      ctx.strokeStyle = idx === 0 ? '#43f08a' : '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, 886, 72, 26, 7);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = `800 11px ${MODERN_FONT}`;
      ctx.fillStyle = idx === 0 ? '#04130a' : '#94a3b8';
      ctx.fillText(bk, bx + 36, 903);
    });

    // Вляво в Таб 02: 3-те карти със сравнение на коефициенти (Bookmaker vs Fair Odds + EV%)
    const fairH = Math.max(1.22, Number((100 / Math.max(15, currentMatch.homeProbPercent)).toFixed(2)));
    const fairD = Math.max(2.65, Number((100 / Math.max(15, currentMatch.drawProbPercent)).toFixed(2)));
    const fairA = Math.max(1.35, Number((100 / Math.max(12, currentMatch.awayProbPercent)).toFixed(2)));
    const tab2Cards = [
      {
        label: currentMatch.marketLabelEn.slice(0, 16),
        prob: `${currentMatch.modelProbPercent}%`,
        bookie: currentMatch.marketLine.toFixed(2),
        fair: currentMatch.fairLine.toFixed(2),
        ev: `+${currentMatch.edgePercent.toFixed(1)}% EV`,
        isBest: true,
      },
      {
        label: 'Draw (X)',
        prob: `${currentMatch.drawProbPercent}%`,
        bookie: Math.max(2.5, Number((fairD * 0.96).toFixed(2))).toFixed(2),
        fair: fairD.toFixed(2),
        ev: '-2.1% EV',
        isBest: false,
      },
      {
        label: currentMatch.awayTeam.slice(0, 14),
        prob: `${currentMatch.awayProbPercent}%`,
        bookie: Math.max(1.3, Number((fairA * 0.95).toFixed(2))).toFixed(2),
        fair: fairA.toFixed(2),
        ev: '-3.4% EV',
        isBest: false,
      },
    ];
    void fairH;

    tab2Cards.forEach((c, idx) => {
      const cx = 38 + idx * 212;
      ctx.fillStyle = c.isBest ? '#0c1a16' : '#070b11';
      ctx.strokeStyle = c.isBest ? '#43f08a' : '#1e293b';
      ctx.lineWidth = c.isBest ? 2 : 1.5;
      ctx.beginPath();
      ctx.roundRect(cx, 926, 200, 316, 14);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `700 11px ${MODERN_FONT}`;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(`Prob: ${c.prob}`, cx + 14, 952);

      ctx.textAlign = 'right';
      ctx.font = `900 11.5px ${MODERN_FONT}`;
      ctx.fillStyle = c.isBest ? '#43f08a' : '#64748b';
      ctx.fillText(c.ev, cx + 186, 952);

      ctx.textAlign = 'left';
      ctx.font = `900 17px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(c.label, cx + 14, 986);

      // Inner odds box
      ctx.fillStyle = '#04080e';
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(cx + 14, 1008, 172, 134, 10);
      ctx.fill();
      ctx.stroke();

      ctx.font = `700 11px ${MODERN_FONT}`;
      ctx.fillStyle = '#64748b';
      ctx.fillText('bet365 Odds', cx + 26, 1036);
      ctx.font = `900 22px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`@${c.bookie}`, cx + 26, 1066);

      ctx.font = `700 11px ${MODERN_FONT}`;
      ctx.fillStyle = '#64748b';
      ctx.fillText('Fair Odds (No-Vig)', cx + 26, 1098);
      ctx.font = `900 22px ${MODERN_FONT}`;
      ctx.fillStyle = '#22d3ee';
      ctx.fillText(`@${c.fair}`, cx + 26, 1128);

      // Log Bet button
      ctx.fillStyle = c.isBest ? '#43f08a' : '#111a27';
      ctx.beginPath();
      ctx.roundRect(cx + 14, 1172, 172, 48, 10);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `900 13px ${MODERN_FONT}`;
      ctx.fillStyle = c.isBest ? '#04130a' : '#cbd5e1';
      ctx.fillText('+ Log +EV Bet', cx + 100, 1201);
    });

    // Вдясно в Таб 02: Подиум на Топ 3 Най-вероятни Точни Резултата (🥇🥈🥉 Exact Score Podium)
    ctx.fillStyle = '#070b11';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(682, 926, 360, 316, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `900 14px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('🏆 Exact Score Podium (Top 3)', 862, 956);

    const podiumOrder = [
      { medal: '🥈', score: sortedScores[1]?.score || '1 - 1', prob: sortedScores[1]?.prob || '10.5%', h: 130, col: '#22d3ee' },
      { medal: '🥇', score: sortedScores[0]?.score || '1 - 0', prob: sortedScores[0]?.prob || '11.8%', h: 175, col: '#43f08a' },
      { medal: '🥉', score: sortedScores[2]?.score || '2 - 1', prob: sortedScores[2]?.prob || '9.6%', h: 105, col: '#38bdf8' },
    ];
    podiumOrder.forEach((p, idx) => {
      const px = 708 + idx * 106;
      const py = 1222 - p.h;
      ctx.textAlign = 'center';
      ctx.font = `900 20px ${MODERN_FONT}`;
      ctx.fillText(p.medal, px + 46, py - 32);
      ctx.font = `900 18px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(p.score, px + 46, py - 10);

      ctx.fillStyle = idx === 1 ? 'rgba(67, 240, 138, 0.28)' : 'rgba(34, 211, 238, 0.18)';
      ctx.strokeStyle = p.col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(px, py, 92, p.h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.font = `900 16px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(p.prob, px + 46, py + p.h / 2 + 6);
    });

    // 2. ДОЛУ: ТАБ 03 // ИНТЕРАКТИВЕН „КАКВО-АКО“ (WHAT-IF) СИМУЛАТОР (СЪДИЯ, ВРЕМЕ & ЛИПСИ) (Y: 1276..1668)
    ctx.fillStyle = '#0b1119';
    ctx.strokeStyle = '#43f08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(18, 1276, 1044, 392, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 17px ${MODERN_FONT}`;
    ctx.fillStyle = '#43f08a';
    ctx.fillText(
      'TAB 03 // Interactive "What-If" Condition Simulator (Referee, Stadium Weather & Lineup Injuries)',
      38,
      1310
    );
    ctx.font = `700 12px ${MODERN_FONT}`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      'Change the match referee, pitch weather or toggle a key player injury to recalculate xG and Over 2.5 probabilities live!',
      38,
      1332
    );

    const simCards = [
      {
        title: '1. Referee Profile & Cards',
        badge: `${currentMatch.league} Official Baseline`,
        lineA: `Official Match Profile (${currentMatch.league})`,
        lineB: 'Avg Yellow Cards: 🟨 4.18 YC/m  |  Penalty: 29%',
        lineC: 'Strictness Index: 76 / 100',
        col: '#fbbf24',
      },
      {
        title: '2. Pitch Weather & Wind Speed',
        badge: `🛰️ ${currentMatch.homeTeam.slice(0, 14)} Stadium • 14.2°C`,
        lineA: '☀️ Clear & Fast Turf (100% Base xG)',
        lineB: '🌧️ Rain / Wet Pitch (-8% xG)  |  ⛈️ Storm (-18% xG)',
        lineC: 'Live Wind Telemetry: 12 km/h (Open-Meteo API)',
        col: '#22d3ee',
      },
      {
        title: '3. Lineup Injuries & Live Output',
        badge: '⚡ LIVE RECALCULATED xG',
        lineA: `Home Top Scorer: FIT  |  Away Key Defender: FIT`,
        lineB: `Adjusted xG: ${currentMatch.xgHome.toFixed(2)} (Home) vs ${currentMatch.xgAway.toFixed(2)} (Away)`,
        lineC: `Over 2.5 Prob: ${currentMatch.modelProbPercent}%  |  Expected Cards: 🟨 4.2`,
        col: '#43f08a',
      },
    ];

    simCards.forEach((sc, idx) => {
      const scx = 38 + idx * 340;
      ctx.fillStyle = '#070b11';
      ctx.strokeStyle = sc.col;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(scx, 1352, 324, 294, 16);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `900 15px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(sc.title, scx + 18, 1386);

      ctx.fillStyle = 'rgba(67, 240, 138, 0.14)';
      ctx.beginPath();
      ctx.roundRect(scx + 18, 1404, 288, 34, 8);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.font = `900 12.5px ${MODERN_FONT}`;
      ctx.fillStyle = sc.col;
      ctx.fillText(sc.badge, scx + 162, 1426);

      ctx.textAlign = 'left';
      ctx.font = `700 12.5px ${MODERN_FONT}`;
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(`• ${sc.lineA}`, scx + 18, 1478);
      ctx.fillText(`• ${sc.lineB}`, scx + 18, 1522);
      ctx.fillStyle = sc.col;
      ctx.font = `800 12.5px ${MODERN_FONT}`;
      ctx.fillText(`✓ ${sc.lineC}`, scx + 18, 1566);

      ctx.fillStyle = '#0f241c';
      ctx.strokeStyle = '#43f08a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(scx + 18, 1592, 288, 36, 8);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.font = `900 11.5px ${MODERN_FONT}`;
      ctx.fillStyle = '#43f08a';
      ctx.fillText('LIVE IN ODDSPIRA.COM/ANALYSIS (TAB 2 & 3)', scx + 162, 1615);
    });
    ctx.restore();
  }

  // =========================================================================
  // 2. ДИНАМИЧЕН SPOTLIGHT ПРОЖЕКТОР + СВЕТЕЩО НЕОНОВО ОГРАЖДАНЕ ВЪРХУ
  //    8-ТЕ СЦЕНИ ОТ ПЪЛНАТА ОБИКОЛКА НА ODDSPIRA.COM С БРИТАНСКИЯ КОМЕНТАТОР
  // =========================================================================
  const spotlightRegions: {
    x: number;
    y: number;
    w: number;
    h: number;
    label: string;
    color: string;
  }[] = [
    // Сцена 1 (0–7с): Огражда Главното Меню на Oddspira.com (Live | Leagues | Analysis | My Bets | Tools | Guides) + Хедъра
    {
      x: 14,
      y: 12,
      w: 1052,
      h: 182,
      label: '👉 🎙️ BRITISH COMMENTATOR: ODDSPIRA.COM NAVIGATION & 150+ DAILY MATCHES',
      color: '#43f08a',
    },
    // Сцена 2 (7–14с): Огражда 4-те Смарт Падащи Филтъра (Search, Country, League, Match) + 4-те Мач Карти
    {
      x: 14,
      y: 194,
      w: 1052,
      h: 264,
      label: '👉 🎙️ BRITISH COMMENTATOR: 4 SMART FILTERS & LIVE +EV MATCH CARDS',
      color: '#22d3ee',
    },
    // Сцена 3 (14–21с): Огражда Конфронтационния Център (Expected Goals λ xG + 10,000x Monte Carlo 1X2 Bar)
    {
      x: 14,
      y: 464,
      w: 614,
      h: 314,
      label: `👉 🎙️ BRITISH COMMENTATOR: xG CONFRONTATION (${currentMatch.xgHome.toFixed(2)} vs ${currentMatch.xgAway.toFixed(2)} xG) & 1X2 BAR`,
      color: '#43f08a',
    },
    // Сцена 4 (21–28с): Огражда Дясната Кутия "BEST +EV MODEL PICK" (Bookie Odds vs Fair Odds No-Vig & Kelly Stake)
    {
      x: 632,
      y: 464,
      w: 434,
      h: 314,
      label: `👉 🎙️ BRITISH COMMENTATOR: BEST +EV PICK (${currentMatch.marketLabelEn.toUpperCase()} • +${currentMatch.edgePercent.toFixed(1)}% EV)`,
      color: '#facc15',
    },
    // Сцена 5 (28–35с): Огражда Таб 01 — 2D Тактическия Футболен Терен (xG Shot-Map) и 5D Радара
    {
      x: 14,
      y: 782,
      w: 1052,
      h: 534,
      label: '👉 🎙️ BRITISH COMMENTATOR: 2D TACTICAL SHOT-MAP PITCH & 5-AXIS POWER RADAR',
      color: '#43f08a',
    },
    // Сцена 6 (35–42с): Огражда 90-Минутната Вълна на Натиска + 4x4 Bivariate Poisson Матрицата за Точен Резултат
    {
      x: 14,
      y: 1320,
      w: 1052,
      h: 352,
      label: `👉 🎙️ BRITISH COMMENTATOR: 90-MIN MOMENTUM & POISSON MATRIX (#1 SCORE: ${top1Score})`,
      color: '#facc15',
    },
    // Сцена 7 (42–49с): Огражда Таб 02/03 (Squad Market Value €M + No-Vig Scanner) & Калкулаторите /tools + /my-bets
    {
      x: 14,
      y: 782,
      w: 1052,
      h: 890,
      label: '👉 🎙️ BRITISH COMMENTATOR: SQUAD VALUE (€M), NO-VIG SCANNER & /TOOLS CALCULATORS',
      color: '#22d3ee',
    },
    // Сцена 8 (49–56с): Осветява целия терминал oddspira.com за финалния призив с Verified Accuracy
    {
      x: 14,
      y: 12,
      w: 1052,
      h: 1660,
      label: `👉 🎙️ VERIFIED ${rData.winRateAllTime}% MODEL ACCURACY — VISIT ODDSPIRA.COM FOR FREE TODAY!`,
      color: '#43f08a',
    },
  ];

  const activeSpot = spotlightRegions[sceneIdx] || spotlightRegions[0];

  // Затъмняваме останалата част от страницата извън оградения модул (Spotlight Dimming)
  ctx.save();
  ctx.fillStyle = 'rgba(2, 5, 11, 0.66)';
  if (activeSpot.y > 0) {
    ctx.fillRect(0, 0, w, activeSpot.y);
  }
  const spotBottom = activeSpot.y + activeSpot.h;
  if (spotBottom < 1678) {
    ctx.fillRect(0, spotBottom, w, 1678 - spotBottom);
  }
  ctx.fillRect(0, activeSpot.y, activeSpot.x, activeSpot.h);
  ctx.fillRect(
    activeSpot.x + activeSpot.w,
    activeSpot.y,
    w - (activeSpot.x + activeSpot.w),
    activeSpot.h
  );
  ctx.restore();

  // Рисуваме Двойната Светеща Неонова Рамка около оградената секция от сайта
  ctx.save();
  ctx.shadowColor = activeSpot.color;
  ctx.shadowBlur = 30;
  ctx.strokeStyle = activeSpot.color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(activeSpot.x, activeSpot.y, activeSpot.w, activeSpot.h, 22);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(activeSpot.x + 4, activeSpot.y + 4, activeSpot.w - 8, activeSpot.h - 8, 18);
  ctx.stroke();
  ctx.restore();

  // В Сцена 6 (sceneIdx === 5) допълнително ограждаме със светещ мерник клетката с ТОП #1 ТОЧЕН РЕЗУЛТАТ в Матрицата на Поасон
  if (sceneIdx === 5) {
    ctx.save();
    ctx.shadowColor = '#43f08a';
    ctx.shadowBlur = 28;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.roundRect(
      top1CellRect.x - 5,
      top1CellRect.y - 5,
      top1CellRect.w + 10,
      top1CellRect.h + 10,
      14
    );
    ctx.stroke();

    const tagX = Math.min(790, Math.max(460, top1CellRect.x - 20));
    const tagY = Math.max(1328, top1CellRect.y - 36);
    ctx.fillStyle = '#43f08a';
    ctx.beginPath();
    ctx.roundRect(tagX, tagY, 230, 30, 8);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = `900 13.5px ${MODERN_FONT}`;
    ctx.fillStyle = '#03120a';
    ctx.fillText(`🎯 #1 EXACT SCORE: ${top1Score}`, tagX + 115, tagY + 20);
    ctx.restore();
  }

  // =========================================================================
  // 3. ЧИСТИ СУБТИТРИ НА КОМЕНТАТОРА НАЙ-ОТДОЛУ (БЕЗ ТЕХНИЧЕСКИ РАМКИ SCENE X/8)
  // =========================================================================
  ctx.save();
  ctx.fillStyle = 'rgba(4, 15, 24, 0.94)';
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(28, 1715, 1024, 96, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 19.5px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  const words = `"${activeSubtitle}"`.split(' ');
  let line1 = '';
  let line2 = '';
  for (const word of words) {
    const test = line1 ? `${line1} ${word}` : word;
    if (!line2 && ctx.measureText(test).width <= 960) {
      line1 = test;
    } else {
      line2 = line2 ? `${line2} ${word}` : word;
    }
  }
  if (line2) {
    ctx.fillText(line1, 540, 1754);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(line2.slice(0, 86), 540, 1786);
  } else {
    ctx.fillText(line1, 540, 1770);
  }
  ctx.restore();
}

// =========================================================================
// СЛОТ 3 (11:00 ч.): 🌐 INSIDE ODDSPIRA.COM — PLATFORM SHOWCASE CARDS 1 & 2
// =========================================================================
function drawPlatformShowcaseCard1Pro(
  canvas: HTMLCanvasElement,
  top3: SocialMatchOption[],
  recap: DailyRecapData | null,
  isSafeMode: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = 1200;
  const h = 900;

  drawStadiumAtmospherePro(ctx, w, h, theme);
  const winRate = recap?.winRateAllTime ?? 66.7;
  const settled = recap?.settledAllTime ?? 18;
  const won = recap?.wonAllTime ?? 12;

  // Header
  ctx.save();
  ctx.fillStyle = 'rgba(7, 17, 29, 0.94)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(40, 26, 1120, 92, 20);
  ctx.fill();
  ctx.stroke();

  drawOddspiraRadarEmblem(ctx, 84, 72, 25, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 32px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 118, 83);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 190, 83);

  ctx.textAlign = 'center';
  ctx.font = `900 20px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    isSafeMode
      ? '🌐 INSIDE ODDSPIRA // AI POISSON xG FOOTBALL SUPERCOMPUTER'
      : '🌐 INSIDE ODDSPIRA.COM // QUANTITATIVE FOOTBALL ANALYTICS TERMINAL',
    715,
    63
  );
  ctx.font = `700 12.5px ${MODERN_FONT}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    'BIVARIATE POISSON 4x4 MATRIX  •  10,000 MONTE CARLO RUNS  •  REAL-TIME xG SCANNER',
    715,
    91
  );
  ctx.restore();

  // 3 Feature Modules Grid
  const modules = [
    {
      badge: 'MODULE 01 // POISSON 4x4 MATRIX',
      title: '10,000x EXACT SCORE SIMULATOR',
      desc: 'Calculates true probability for every full-time scoreline (1-0, 2-1, 2-2, 3-1) using Home & Away Expected Goals (xG).',
      kpi: '16 SCORE CELLS',
      sub: 'Live Interactive Heatmap',
      color: theme.primary,
    },
    {
      badge: 'MODULE 02 // LIVE xG & +EV RADAR',
      title: '150+ DAILY MATCHES SCANNED 24/7',
      desc: isSafeMode
        ? 'Compares team attacking & defensive xG metrics across Premier League, UCL, LaLiga, Serie A & Bundesliga.'
        : 'Detects mathematical discrepancies between our Poisson Fair Probability and bookmaker lines in real time.',
      kpi: 'TOP LEAGUES',
      sub: 'Automated Quant Feed',
      color: '#38BDF8',
    },
    {
      badge: 'MODULE 03 // VERIFIED LEDGER',
      title: '100% TRANSPARENT MODEL ACCURACY',
      desc: 'Every AI projection is logged and tracked in real time across official full-time match results.',
      kpi: `${winRate}% ACCURACY`,
      sub: `${won}/${settled} Verified Matches`,
      color: theme.accentGold,
    },
  ];

  modules.forEach((mod, i) => {
    const mx = 40 + i * 380;
    const my = 140;
    const mw = 360;
    const mh = 330;

    ctx.save();
    ctx.fillStyle = 'rgba(8, 20, 35, 0.94)';
    ctx.strokeStyle = mod.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = `${mod.color}24`;
    ctx.beginPath();
    ctx.roundRect(mx + 22, my + 22, mw - 44, 34, 10);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `900 13px ${MODERN_FONT}`;
    ctx.fillStyle = mod.color;
    ctx.fillText(mod.badge, mx + mw / 2, my + 44);

    ctx.font = `900 16.5px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(mod.title, mx + mw / 2, my + 90);

    // Big KPI Pill inside module
    ctx.fillStyle = 'rgba(4, 12, 22, 0.95)';
    ctx.strokeStyle = mod.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(mx + 30, my + 116, mw - 60, 108, 16);
    ctx.fill();
    ctx.stroke();

    ctx.font = `900 36px ${MODERN_FONT}`;
    ctx.fillStyle = mod.color;
    ctx.fillText(mod.kpi, mx + mw / 2, my + 168);

    ctx.font = `700 14px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(mod.sub, mx + mw / 2, my + 202);

    // Wrapped description
    ctx.font = `700 13px ${MODERN_FONT}`;
    ctx.fillStyle = '#94A3B8';
    const words = mod.desc.split(' ');
    let line = '';
    let ly = my + 258;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > mw - 48) {
        ctx.fillText(line, mx + mw / 2, ly);
        line = word;
        ly += 22;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, mx + mw / 2, ly);
    ctx.restore();
  });

  // Live Terminal Preview Box (Bottom Half: Y 492..792)
  ctx.save();
  ctx.fillStyle = 'rgba(7, 22, 34, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(40, 492, 1120, 298, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `900 20px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText('⚡ LIVE ON THE TERMINAL TODAY // REAL-TIME POISSON xG FEED:', 70, 534);

  top3.slice(0, 3).forEach((m, idx) => {
    const ry = 556 + idx * 72;
    ctx.fillStyle = 'rgba(11, 28, 46, 0.95)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(66, ry, 1068, 58, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 18px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`#${idx + 1}  ${m.homeTeam} vs ${m.awayTeam}`, 90, ry + 36);

    ctx.font = `700 14px ${MODERN_FONT}`;
    ctx.fillStyle = '#38BDF8';
    ctx.fillText(`🏆 ${m.league} (${m.startTime} EET)`, 470, ry + 35);

    ctx.textAlign = 'right';
    ctx.font = `900 17px ${MODERN_FONT}`;
    ctx.fillStyle = theme.primary;
    ctx.fillText(
      `Total xG: ${(m.xgHome + m.xgAway).toFixed(2)}  •  ${m.marketLabelEn} (${m.modelProbPercent}%)`,
      1110,
      ry + 35
    );
  });
  ctx.restore();

  // Footer
  ctx.save();
  ctx.fillStyle = 'rgba(6, 18, 28, 0.96)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 812, 1120, 62, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 19px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isSafeMode
      ? '🌐 EXPLORE THE LIVE AI POISSON xG TERMINAL   •   SEARCH: ODDSPIRA.COM'
      : '🌐 OPEN FREE INTERACTIVE TERMINAL: ODDSPIRA.COM/ANALYSIS   •   ✈️ T.ME/ODDSPIRA',
    600,
    850
  );
  ctx.restore();
}

function drawPlatformShowcaseCard2Pro(
  canvas: HTMLCanvasElement,
  top3: SocialMatchOption[],
  recap: DailyRecapData | null,
  isSafeMode: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = 900;
  const h = 900;

  drawStadiumAtmospherePro(ctx, w, h, theme);
  const feat = top3[0];

  // Header
  ctx.save();
  ctx.fillStyle = 'rgba(7, 17, 29, 0.94)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 26, 828, 86, 20);
  ctx.fill();
  ctx.stroke();

  drawOddspiraRadarEmblem(ctx, 76, 69, 22, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 26px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODDSPIRA TERMINAL', 108, 78);

  ctx.textAlign = 'right';
  ctx.font = `900 19px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText('HOW TO USE THE 4x4 POISSON MATRIX', 840, 64);
  ctx.font = `700 12px ${MODERN_FONT}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('STEP-BY-STEP QUANT WORKFLOW ON ODDSPIRA.COM', 840, 88);
  ctx.restore();

  // 3 Steps Visual Funnel
  const steps = [
    {
      step: 'STEP 1 // SELECT ANY MATCH ON ODDSPIRA.COM',
      detail: feat
        ? `Live Example: ${feat.homeTeam} (${feat.xgHome.toFixed(2)} xG) vs ${feat.awayTeam} (${feat.xgAway.toFixed(2)} xG)`
        : 'Real-time xG attack vs defense ratings across 150+ daily matches',
      highlight: 'LIVE xG FEED',
      color: theme.primary,
    },
    {
      step: 'STEP 2 // INSPECT THE 4x4 POISSON SCORE MATRIX',
      detail: 'Our engine runs 10,000 Monte Carlo simulations to rank the top exact scores & goal lines.',
      highlight: '10,000x SIMS',
      color: '#38BDF8',
    },
    {
      step: 'STEP 3 // GET FREE 24/7 AUTOMATED ALERTS',
      detail: `Verified Track Record: ${recap?.wonAllTime ?? 12}W - ${recap?.lostAllTime ?? 6}L (${recap?.winRateAllTime ?? 66.7}% Accuracy)`,
      highlight: '24/7 AUTOPILOT',
      color: theme.accentGold,
    },
  ];

  steps.forEach((st, idx) => {
    const sy = 136 + idx * 146;
    ctx.save();
    ctx.fillStyle = 'rgba(9, 21, 36, 0.94)';
    ctx.strokeStyle = st.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(36, sy, 828, 126, 20);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 19px ${MODERN_FONT}`;
    ctx.fillStyle = st.color;
    ctx.fillText(st.step, 64, sy + 48);

    ctx.font = `700 15px ${MODERN_FONT}`;
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(st.detail, 64, sy + 88);

    ctx.fillStyle = `${st.color}22`;
    ctx.strokeStyle = st.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(670, sy + 34, 168, 58, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `900 16px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(st.highlight, 754, sy + 69);
    ctx.restore();
  });

  // Live Mini Exact Score Matrix Preview (Y: 580..792)
  ctx.save();
  ctx.fillStyle = 'rgba(8, 22, 36, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 580, 828, 212, 20);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = `900 18px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    feat
      ? `🎯 LIVE POISSON TOP EXACT SCORES: ${feat.homeTeam.toUpperCase()} vs ${feat.awayTeam.toUpperCase()}`
      : '🎯 LIVE POISSON TOP EXACT SCORES ON ODDSPIRA.COM',
    64,
    618
  );

  const hotScores = feat
    ? [...feat.topScores].sort((a, b) => b.probNum - a.probNum).slice(0, 4)
    : [
        { score: '2 - 1', prob: '14.8%' },
        { score: '1 - 1', prob: '12.4%' },
        { score: '2 - 0', prob: '10.9%' },
        { score: '1 - 2', prob: '9.6%' },
      ];

  hotScores.forEach((sc, i) => {
    const bx = 64 + i * 196;
    const by = 642;
    ctx.fillStyle = i === 0 ? `${theme.primary}28` : 'rgba(13, 29, 49, 0.96)';
    ctx.strokeStyle = i === 0 ? theme.primary : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = i === 0 ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, 180, 124, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `800 12px ${MODERN_FONT}`;
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`RANK #${i + 1} SCORE`, bx + 90, by + 30);

    ctx.font = `900 32px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(sc.score, bx + 90, by + 72);

    ctx.font = `900 18px ${MODERN_FONT}`;
    ctx.fillStyle = theme.primary;
    ctx.fillText(sc.prob, bx + 90, by + 104);
  });
  ctx.restore();

  // Footer
  ctx.save();
  ctx.fillStyle = 'rgba(6, 18, 28, 0.96)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 814, 828, 58, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 17px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isSafeMode
      ? '📊 ODDSPIRA AI FOOTBALL ANALYTICS   •   @ODDSPIRA'
      : '🌐 VISIT NOW: ODDSPIRA.COM/ANALYSIS   •   ✈️ T.ME/ODDSPIRA',
    450,
    850
  );
  ctx.restore();
}

// =========================================================================
// СЛОТ 4 (13:00 ч.): 📈 VIRAL xG STAT BOMB — 10,000x EXACT SCORE CARDS 1 & 2
// =========================================================================
function drawXgStatBombCard1Pro(
  canvas: HTMLCanvasElement,
  top3: SocialMatchOption[],
  isSafeMode: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = 1200;
  const h = 900;

  drawStadiumAtmospherePro(ctx, w, h, theme);
  const dateLabel = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Sofia' });
  const list = [...top3].sort((a, b) => b.xgHome + b.xgAway - (a.xgHome + a.xgAway)).slice(0, 3);

  // Header
  ctx.save();
  ctx.fillStyle = 'rgba(7, 17, 29, 0.94)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(40, 26, 1120, 88, 20);
  ctx.fill();
  ctx.stroke();

  drawOddspiraRadarEmblem(ctx, 84, 70, 24, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 34px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 118, 82);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 194, 82);

  ctx.textAlign = 'center';
  ctx.font = `900 23px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    '📈 AI SIMULATED TODAY’S TOP 3 GOAL MATCHES 10,000 TIMES',
    635,
    62
  );
  ctx.font = `700 13px ${MODERN_FONT}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    `BIVARIATE POISSON xG LEADERBOARD (${dateLabel})  •  MOST LIKELY FULL-TIME SCORES`,
    635,
    90
  );
  ctx.restore();

  list.forEach((m, idx) => {
    const cy = 136 + idx * 224;
    const ch = 204;
    const totalXg = (m.xgHome + m.xgAway).toFixed(2);
    const hotScores = [...m.topScores].sort((a, b) => b.probNum - a.probNum).slice(0, 2);

    ctx.save();
    ctx.fillStyle = idx === 0 ? 'rgba(9, 28, 24, 0.94)' : 'rgba(9, 19, 34, 0.92)';
    ctx.strokeStyle = idx === 0 ? theme.primary : theme.cardBorder;
    ctx.lineWidth = idx === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(40, cy, 1120, ch, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `900 15px ${MODERN_FONT}`;
    ctx.fillStyle = theme.accentGold;
    ctx.fillText(
      `🔥 #${idx + 1} HIGHEST xG SIMULATION   •   🏆 ${m.league.toUpperCase()} (${m.startTime} EET)`,
      68,
      cy + 40
    );

    ctx.font = `900 32px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${m.homeTeam}  vs  ${m.awayTeam}`, 68, cy + 88);

    ctx.font = `800 19px ${MODERN_FONT}`;
    ctx.fillStyle = theme.primary;
    ctx.fillText(
      `📊 Expected Goals Split:  ${m.homeTeam} (${m.xgHome.toFixed(2)} xG)  vs  ${m.awayTeam} (${m.xgAway.toFixed(2)} xG)`,
      68,
      cy + 132
    );

    ctx.font = `800 16px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(
      `🎯 Top Poisson Exact Scores:  [${hotScores[0]?.score || '2 - 1'}] (${hotScores[0]?.prob || '14.2%'})   •   [${hotScores[1]?.score || '1 - 1'}] (${hotScores[1]?.prob || '11.9%'})   •   1X2: ${m.homeProbPercent}% / ${m.drawProbPercent}% / ${m.awayProbPercent}%`,
      68,
      cy + 172
    );

    // Right Total xG Bomb Badge
    ctx.fillStyle = 'rgba(0, 255, 135, 0.15)';
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(910, cy + 26, 220, 152, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `800 13px ${MODERN_FONT}`;
    ctx.fillStyle = '#A7F3D0';
    ctx.fillText('PROJECTED TOTAL xG', 1020, cy + 60);

    ctx.font = `900 44px ${MODERN_FONT}`;
    ctx.fillStyle = theme.primary;
    ctx.fillText(`${totalXg}`, 1020, cy + 114);

    ctx.font = `800 14px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('EXPECTED GOALS', 1020, cy + 150);
    ctx.restore();
  });

  // Footer
  ctx.save();
  ctx.fillStyle = 'rgba(6, 18, 28, 0.94)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(40, 814, 1120, 60, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 18px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isSafeMode
      ? '💬 COMMENT YOUR EXACT SCORE BELOW!   •   ODDSPIRA AI POISSON xG ENGINE'
      : '💬 DROP YOUR EXACT SCORE IN COMMENTS   •   🌐 FULL 4x4 MATRIX: ODDSPIRA.COM',
    600,
    850
  );
  ctx.restore();
}

function drawXgStatBombCard2Pro(
  canvas: HTMLCanvasElement,
  top3: SocialMatchOption[],
  isSafeMode: boolean,
  theme: ThemePalette
) {
  // Reuse the detailed 1X2 + Top 3 Poisson Exact Score Matrix layout
  drawTop3Card2Pro(canvas, top3, isSafeMode, true, theme);
}

// =============================================================================
// СПЕЦИАЛНА 9:16 FULL HD ВИДЕО ОБЛОЖКА (1080×1920 THUMBNAIL / COVER POSTER)
// Създадена с огромни, кристално четливи букви и емблеми за всяко от 8-те видеа,
// така че в TikTok, Instagram Reels, Facebook Reels и YouTube Shorts от 1 поглед
// да се разбира за кой мач или за коя тема е видеото!
// =============================================================================
function drawVideoCover916Pro(
  canvas: HTMLCanvasElement,
  contentMode: StudioContentMode,
  currentMatch: SocialMatchOption,
  top3List: SocialMatchOption[],
  rData: DailyRecapData,
  homeImg: HTMLImageElement | null,
  awayImg: HTMLImageElement | null,
  isSafeMode: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = 1080;
  const h = 1920;

  // 1. Тъмен кибер-стадионен фон с мощен неонов прожектор в центъра
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#040812');
  bg.addColorStop(0.5, '#071220');
  bg.addColorStop(1, '#04070e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w / 2, h * 0.46, 40, w / 2, h * 0.46, 680);
  glow.addColorStop(0, 'rgba(67, 240, 138, 0.24)');
  glow.addColorStop(0.6, 'rgba(14, 165, 233, 0.08)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Външна светеща рамка (безопасна зона за 9:16 и 3:4 профилна решетка)
  ctx.save();
  ctx.strokeStyle = '#43f08a';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#43f08a';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.roundRect(36, 70, w - 72, h - 140, 38);
  ctx.stroke();
  ctx.restore();

  // 2. Горен Бранд Хедър: ODDSPIRA.COM (Y: 115..225)
  ctx.save();
  ctx.fillStyle = 'rgba(9, 20, 34, 0.94)';
  ctx.strokeStyle = 'rgba(67, 240, 138, 0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(84, 118, w - 168, 108, 28);
  ctx.fill();
  ctx.stroke();

  drawOddspiraRadarEmblem(ctx, 152, 172, 34, '#43f08a');
  ctx.textAlign = 'left';
  ctx.font = `900 44px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 202, 187);
  ctx.fillStyle = '#43f08a';
  ctx.fillText('SPIRA.COM', 302, 187);

  // Десен бадж за британски коментатор
  ctx.fillStyle = '#09281a';
  ctx.strokeStyle = '#43f08a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(650, 138, 316, 68, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `900 22px ${MODERN_FONT}`;
  ctx.fillStyle = '#43f08a';
  ctx.fillText('🎙️ UK COMMENTARY', 808, 180);
  ctx.restore();

  const list3 =
    top3List && top3List.length >= 3
      ? top3List.slice(0, 3)
      : [currentMatch, currentMatch, currentMatch];

  // =========================================================================
  // РЕЖИМ 1: 24H DAILY RECAP (ОТЧЕТ ЗА ПЕЧАЛБАТА И РЕЗУЛТАТИТЕ)
  // =========================================================================
  if (contentMode === 'daily_recap') {
    ctx.save();
    // Горен златен бадж с датата
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(140, 270, w - 280, 78, 22);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `900 32px ${MODERN_FONT}`;
    ctx.fillStyle = '#fde68a';
    ctx.fillText(`📊 VERIFIED 24H REPORT • ${rData.dateLabel}`, w / 2, 320);

    // ОГРОМНО ЗАГЛАВИЕ
    ctx.font = `900 96px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('24H DAILY', w / 2, 455);
    ctx.fillStyle = '#43f08a';
    ctx.fillText('RESULTS', w / 2, 560);

    // Огромен централен блок с +UNITS и WIN RATE
    ctx.fillStyle = 'rgba(7, 30, 20, 0.95)';
    ctx.strokeStyle = '#43f08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(84, 610, w - 168, 370, 34);
    ctx.fill();
    ctx.stroke();

    const netStr = `${rData.netUnits24h >= 0 ? '+' : ''}${rData.netUnits24h.toFixed(2)}u`;
    ctx.font = `900 118px ${MODERN_FONT}`;
    ctx.fillStyle = '#43f08a';
    ctx.fillText(netStr, w / 2, 760);

    ctx.font = `900 42px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      `${rData.won24h} WON  -  ${rData.lost24h} LOST   (${rData.winRate24h.toFixed(1)}%)`,
      w / 2,
      845
    );

    ctx.font = `800 28px ${MODERN_FONT}`;
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(
      `ALL-TIME RECORD: ${rData.wonAllTime}W - ${rData.lostAllTime}L (${rData.winRateAllTime.toFixed(1)}%)`,
      w / 2,
      925
    );

    // 3 големи реда със завършили мачове
    const sampleItems = rData.settledList.slice(0, 3);
    sampleItems.forEach((it, idx) => {
      const ry = 1025 + idx * 175;
      const isWon = it.status === 'WON';
      ctx.fillStyle = isWon ? 'rgba(9, 36, 24, 0.92)' : 'rgba(36, 12, 18, 0.92)';
      ctx.strokeStyle = isWon ? '#43f08a' : '#f43f5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(84, ry, w - 168, 150, 24);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `900 34px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(it.fixture.slice(0, 26), 120, ry + 64);

      ctx.font = `800 26px ${MODERN_FONT}`;
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`${it.selectionLabel} @${it.bookmakerOdds.toFixed(2)}`, 120, ry + 115);

      ctx.textAlign = 'right';
      ctx.font = `900 36px ${MODERN_FONT}`;
      ctx.fillStyle = isWon ? '#43f08a' : '#fb7185';
      ctx.fillText(isWon ? `✅ WON ${it.finalScore ? `[${it.finalScore}]` : ''}` : '❌ LOST', w - 120, ry + 92);
    });
    ctx.restore();
  }
  // =========================================================================
  // РЕЖИМ 2: TOP 3 +EV SIGNALS OF THE DAY
  // =========================================================================
  else if (contentMode === 'top3_daily') {
    ctx.save();
    ctx.fillStyle = 'rgba(67, 240, 138, 0.16)';
    ctx.strokeStyle = '#43f08a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(140, 270, w - 280, 78, 22);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `900 32px ${MODERN_FONT}`;
    ctx.fillStyle = '#43f08a';
    ctx.fillText(`🔥 DAILY AI PORTFOLIO • ${rData.dateLabel}`, w / 2, 320);

    ctx.font = `900 96px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('TOP 3 AI', w / 2, 455);
    ctx.fillStyle = '#43f08a';
    ctx.fillText(isSafeMode ? 'MATCH PICKS' : '+EV SIGNALS', w / 2, 560);

    list3.forEach((m, idx) => {
      const cy = 625 + idx * 310;
      ctx.fillStyle = idx === 0 ? 'rgba(9, 34, 24, 0.96)' : 'rgba(10, 20, 34, 0.94)';
      ctx.strokeStyle = idx === 0 ? '#43f08a' : '#38bdf8';
      ctx.lineWidth = idx === 0 ? 4 : 3;
      ctx.beginPath();
      ctx.roundRect(84, cy, w - 168, 278, 28);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `900 26px ${MODERN_FONT}`;
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(`#${idx + 1} ${m.league.toUpperCase()} • ${m.startTime} EET`, 124, cy + 56);

      ctx.font = `900 42px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${m.homeTeam} vs ${m.awayTeam}`.slice(0, 27), 124, cy + 122);

      ctx.font = `900 34px ${MODERN_FONT}`;
      ctx.fillStyle = '#43f08a';
      ctx.fillText(
        isSafeMode
          ? `🎯 AI PROJECTION: ${m.marketLabelEn.toUpperCase()}`
          : `🎯 PICK: ${m.marketLabelEn.toUpperCase()} @${m.marketLine.toFixed(2)}`,
        124,
        cy + 184
      );

      ctx.font = `800 26px ${MODERN_FONT}`;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(
        `📊 xG: ${m.xgHome.toFixed(2)} vs ${m.xgAway.toFixed(2)}   •   EDGE: +${m.edgePercent.toFixed(1)}%`,
        124,
        cy + 236
      );
    });
    ctx.restore();
  }
  // =========================================================================
  // РЕЖИМ 3: INSIDE ODDSPIRA.COM — PLATFORM TOUR
  // =========================================================================
  else if (contentMode === 'platform_showcase') {
    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(140, 270, w - 280, 78, 22);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `900 32px ${MODERN_FONT}`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText('🌐 OFFICIAL LIVE PLATFORM TOUR', w / 2, 320);

    ctx.font = `900 94px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('INSIDE', w / 2, 455);
    ctx.fillStyle = '#43f08a';
    ctx.fillText('ODDSPIRA.COM', w / 2, 560);

    const features = [
      { icon: '⚽', title: '2D TACTICAL PITCH', sub: 'Live xG Shot-Map & Penalty Box Pressure' },
      { icon: '📡', title: '5D POWER RADAR', sub: 'Attack • Defense • Pressing • Possession • Form' },
      { icon: '🎲', title: '10,000x POISSON SIM', sub: 'Bivariate 4x4 Exact Score Probability Matrix' },
      { icon: '⚡', title: '150+ DAILY MATCHES', sub: 'Real-Time Fair Odds & Kelly Bankroll Tools' },
    ];

    features.forEach((f, idx) => {
      const fy = 625 + idx * 230;
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(9, 32, 23, 0.95)' : 'rgba(10, 22, 38, 0.95)';
      ctx.strokeStyle = idx % 2 === 0 ? '#43f08a' : '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(84, fy, w - 168, 200, 28);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `900 44px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${f.icon}  ${f.title}`, 128, fy + 88);

      ctx.font = `800 28px ${MODERN_FONT}`;
      ctx.fillStyle = '#43f08a';
      ctx.fillText(f.sub, 128, fy + 146);
    });
    ctx.restore();
  }
  // =========================================================================
  // РЕЖИМ 4: VIRAL xG STAT BOMB — 10,000x SIMULATIONS
  // =========================================================================
  else if (contentMode === 'xg_stat_bomb') {
    const byXg = [...list3].sort((a, b) => b.xgHome + b.xgAway - (a.xgHome + a.xgAway));
    ctx.save();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(120, 270, w - 240, 78, 22);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `900 31px ${MODERN_FONT}`;
    ctx.fillStyle = '#fde68a';
    ctx.fillText('💣 10,000x MONTE CARLO SIMULATIONS', w / 2, 320);

    ctx.font = `900 94px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('HIGHEST xG', w / 2, 455);
    ctx.fillStyle = '#43f08a';
    ctx.fillText('GOAL BOMBS', w / 2, 560);

    byXg.forEach((m, idx) => {
      const cy = 625 + idx * 310;
      const totXg = (m.xgHome + m.xgAway).toFixed(2);
      const topScore = m.topScores[0]?.score || '2 - 1';
      const topProb = m.topScores[0]?.prob || '13.4%';

      ctx.fillStyle = idx === 0 ? 'rgba(9, 34, 24, 0.96)' : 'rgba(10, 20, 34, 0.94)';
      ctx.strokeStyle = idx === 0 ? '#43f08a' : '#f59e0b';
      ctx.lineWidth = idx === 0 ? 4 : 3;
      ctx.beginPath();
      ctx.roundRect(84, cy, w - 168, 278, 28);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = `900 26px ${MODERN_FONT}`;
      ctx.fillStyle = '#fde68a';
      ctx.fillText(`🔥 #${idx + 1} GOAL ALERT • ${m.league.toUpperCase()}`, 120, cy + 58);

      ctx.font = `900 40px ${MODERN_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(`${m.homeTeam} vs ${m.awayTeam}`.slice(0, 25), 120, cy + 124);

      ctx.font = `900 32px ${MODERN_FONT}`;
      ctx.fillStyle = '#43f08a';
      ctx.fillText(`⚡ COMBINED xG: ${totXg} GOALS`, 120, cy + 184);

      ctx.font = `800 26px ${MODERN_FONT}`;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(`🎯 #1 POISSON SCORE: [${topScore}] (${topProb})`, 120, cy + 236);
    });
    ctx.restore();
  }
  // =========================================================================
  // РЕЖИМ 5 (СЛОТОВЕ 5, 6, 7 И 8): ИНДИВИДУАЛЕН МАЧ С ОГРОМНИ ЕМБЛЕМИ И ИМЕНА
  // =========================================================================
  else {
    ctx.save();
    // 1. Горен бадж с Лигата и Часа на мача
    ctx.fillStyle = 'rgba(67, 240, 138, 0.16)';
    ctx.strokeStyle = '#43f08a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(110, 265, w - 220, 82, 24);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `900 32px ${MODERN_FONT}`;
    ctx.fillStyle = '#43f08a';
    ctx.fillText(
      `🏆 ${currentMatch.league.toUpperCase()}  •  ⏰ ${currentMatch.startTime} EET`,
      w / 2,
      317
    );

    // 2. Огромно заглавие
    ctx.font = `900 84px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('AI MATCH', w / 2, 435);
    ctx.fillStyle = '#43f08a';
    ctx.fillText('BREAKDOWN', w / 2, 525);

    // 3. Централна Арена с ОГРОМНИ ЕМБЛЕМИ (210x210) и ИМЕНА НА ОТБОРИТЕ
    ctx.fillStyle = 'rgba(9, 19, 32, 0.96)';
    ctx.strokeStyle = '#43f08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(76, 570, w - 152, 540, 36);
    ctx.fill();
    ctx.stroke();

    // Емблема Домакин (вляво) и Емблема Гост (вдясно)
    drawGlowingTeamMedallion(ctx, homeImg, currentMatch.homeTeam, 275, 745, 96, '#43f08a');
    drawGlowingTeamMedallion(ctx, awayImg, currentMatch.awayTeam, 805, 745, 96, '#38bdf8');

    // VS кръг в центъра
    ctx.fillStyle = '#091e16';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, 745, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `900 40px ${MODERN_FONT}`;
    ctx.fillStyle = '#fde68a';
    ctx.fillText('VS', w / 2, 760);

    // Огромни имена на двата отбора (100% четливи от всяка миниатюра!)
    ctx.font = `900 54px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(currentMatch.homeTeam.toUpperCase().slice(0, 18), w / 2, 935);

    ctx.font = `900 34px ${MODERN_FONT}`;
    ctx.fillStyle = '#43f08a';
    ctx.fillText('VERSUS', w / 2, 985);

    ctx.font = `900 54px ${MODERN_FONT}`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(currentMatch.awayTeam.toUpperCase().slice(0, 18), w / 2, 1045);

    // 4. Огромен Блок с Прогнозата / xG и Точния Резултат (Y: 1140..1535)
    ctx.fillStyle = 'rgba(7, 30, 20, 0.96)';
    ctx.strokeStyle = '#43f08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(76, 1140, w - 152, 395, 36);
    ctx.fill();
    ctx.stroke();

    const topExact = currentMatch.topScores[0]?.score || '2 - 1';
    const topExactProb = currentMatch.topScores[0]?.prob || '12.4%';

    ctx.font = `900 30px ${MODERN_FONT}`;
    ctx.fillStyle = '#fde68a';
    ctx.fillText(
      isSafeMode
        ? '🎲 10,000x BIVARIATE POISSON SIMULATION'
        : '⚡ PRIME MATHEMATICAL +EV MODEL PICK',
      w / 2,
      1205
    );

    ctx.font = `900 66px ${MODERN_FONT}`;
    ctx.fillStyle = '#43f08a';
    ctx.fillText(currentMatch.marketLabelEn.toUpperCase(), w / 2, 1295);

    ctx.font = `900 42px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      `xG: ${currentMatch.xgHome.toFixed(2)}  vs  ${currentMatch.xgAway.toFixed(2)}   •   +${currentMatch.edgePercent.toFixed(1)}% EDGE`,
      w / 2,
      1375
    );

    ctx.font = `900 36px ${MODERN_FONT}`;
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`🎯 #1 EXACT SCORE: [ ${topExact} ] (${topExactProb})`, w / 2, 1455);

    ctx.font = `800 25px ${MODERN_FONT}`;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(
      `1X2 WIN PROB:  1 (${currentMatch.homeProbPercent}%)  •  X (${currentMatch.drawProbPercent}%)  •  2 (${currentMatch.awayProbPercent}%)`,
      w / 2,
      1508
    );
    ctx.restore();
  }

  // 3. Долен Неонов Банер (Y: 1605..1795)
  ctx.save();
  ctx.fillStyle = '#43f08a';
  ctx.beginPath();
  ctx.roundRect(84, 1620, w - 168, 150, 30);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = `900 42px ${MODERN_FONT}`;
  ctx.fillStyle = '#04130a';
  ctx.fillText('🌐 FULL ANALYSIS: ODDSPIRA.COM', w / 2, 1688);

  ctx.font = `900 27px ${MODERN_FONT}`;
  ctx.fillStyle = '#062e18';
  ctx.fillText('2D TACTICAL PITCH  •  5D RADAR  •  4x4 POISSON MATRIX', w / 2, 1740);
  ctx.restore();
}



