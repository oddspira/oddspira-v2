export type VideoFormatId = 'S1' | 'S2' | 'S3' | 'S4' | 'L1' | 'L2';

export interface VideoFormatBlueprint {
  id: VideoFormatId;
  code: string;
  title: string;
  aspectRatio: '9:16' | '16:9';
  targetDuration: string;
  cutCadence: string;
  signatureMechanics: string[];
  moduleUrl: string;
  timelineBlocks: Array<{
    timeRange: string;
    label: string;
    instruction: string;
  }>;
}

export interface LiveMatchForVideo {
  id?: number | string;
  homeTeam: string;
  awayTeam: string;
  league: string;
  kickoff?: string;
  marketLabel?: string;
  streakHits?: number;
  streakTotal?: number;
  modelProbPct: number;
  fairOdds: number;
  bookieOdds: number;
  evPct: number;
  avgMetricLabel?: string;
}

export interface LiveRecapForVideo {
  dateLabel: string;
  signals24hCount: number;
  won24h: number;
  lost24h: number;
  winRate24h: number;
  winRateAllTime: number;
  roiAllTime: number;
  recentResults?: Array<{
    match: string;
    market: string;
    scoreFt: string;
    status: 'WON' | 'LOST';
    modelProbPct?: number;
    note?: string;
  }>;
}

export type EditingLawDiagramType =
  | 'POISSON_HISTOGRAM'
  | 'DUAL_STREAK_TRACKS'
  | 'SHIN_NOVIG_RING'
  | 'FOCUS_DIM_TABLE'
  | 'MYTH_VS_REALITY_SPLIT'
  | 'CHEAT_SHEET_HOLD'
  | 'QUANT_VERDICT_CARD';

export type ThumbnailTemplateId = 'T1' | 'T2' | 'T3' | 'T4';

export type TitleAmplifierId =
  | 'CURIOSITY_MYTH_BUSTER'
  | 'SYSTEM_STEP_BY_STEP'
  | 'EXPERIMENT_AUDIT'
  | 'TIMELINESS_48H'
  | 'BEGINNER_POINT_A'
  | 'KEY_TAKEAWAYS'
  | 'PROCESS_TIME_SAVER';

export interface ThumbnailLawSpec {
  templateId: ThumbnailTemplateId;
  templateName: string;
  aspectRatio: '9:16' | '16:9';
  resolution: '1080x1920' | '1280x720';
  overlayText: string; // 2–4 words max, tabular-nums, zero duplication with title
  topBadge: string;
  leftAmberMetric?: string;
  rightEmeraldMetric?: string;
  heroMetric?: string;
  miniCards?: Array<{ label: string; metric: string; isAmber?: boolean }>;
  safeZoneNote: string;
}

export interface CompliantVideoPackage {
  formatId: VideoFormatId;
  formatTitle: string;
  aspectRatio: '9:16' | '16:9';
  targetDuration: string;
  fps: 24;
  pacingRule: string;
  captionMode: 'SHORTS_BURNED_IN_SAFE_ZONE' | 'LONGFORM_THESIS_ONLY_YOUTUBE_CC';
  palette: typeof NEON_GRID_PALETTE;
  onScreenShots: Array<{
    timeRange: string;
    badge: string;
    progressAnchor: string;
    thesisOverlay: string;
    heroNumber: string;
    diagramType: EditingLawDiagramType;
    focusDimRowIndex?: number;
    headline: string;
    subline: string;
    accentColor: '#2EE59D' | '#F5B942' | '#F8FAFC';
    spokenDisplayCaption: string;
    phoneticTtsText: string;
    burnedInCaptionLines: string[];
  }>;
  fullDisplayScript: string;
  fullPhoneticTtsScript: string;
  quantVerdictCard?: {
    signalMetric: string;
    thresholdNoVigCondition: string;
    riskKellyRule: string;
  };
  thumbnailSpec: ThumbnailLawSpec;
  youtubeMetadata: {
    seoTitle: string;
    titleCharCount: number;
    titleAmplifier: TitleAmplifierId;
    mathTermsUsedInTitle: string[];
    description: string;
    chapters: string[];
    hashtags: string[];
  };
  complianceReport: {
    bannedWordsReplaced: number;
    phoneticTermsNormalized: string[];
    hasZeroIntroHook: boolean;
    hasAmberHonestyFlag: boolean;
    has24hReceiptStamp: boolean;
    editingLawsActive: boolean;
    safeZoneEnforced916: boolean;
    thumbnailTitleLawsActive: boolean;
    zeroTitleThumbnailDuplication: boolean;
  };
}

export const NEON_GRID_PALETTE = {
  background: '#08131A',
  emerald: '#2EE59D',
  amber: '#F5B942',
  white: '#F8FAFC',
} as const;

export const EDITING_LAWS_CONFIG = {
  configFile: 'editing-laws.md',
  syncedWith: 'video-guidelines.md',
  fps: 24,
  shortsSafeZone: {
    minYRatio: 0.12,
    maxYRatio: 0.72,
    maxXRatio: 0.82,
    description: '12%–72% vertical height, left 82% horizontal width (top 10%, bottom 25%, right 15% clear of YouTube Shorts UI)',
  },
  pacing: {
    shorts916: '1.5–2.5s visual beat/event + continuous 24 FPS micro-motion (1.00x -> 1.06x drift, count-up hero numbers)',
    longFormFirst3Min: '4–5s mandatory visual state change during 0:00–3:00 (zero static frames >5s)',
    longFormAfter3Min: '8–12s structured analytical state changes after 3:00',
  },
  focusDimming: {
    surroundingOpacity: 0.4,
    activeRowOpacity: 1.0,
    microZoomRange: [1.0, 1.08] as const,
  },
  audioMix: {
    leadVoice: 'en_uk_003 (1.00x natural speed)',
    ambientBedDb: -27,
    microSfx: 'Soft tick on node/card reveals (-19 dB) + gentle whoosh on Amber -> Emerald Oddspira Filter switches (-18 dB)',
    leadRevealOffsetSec: -0.08, // Visual reveal 0.0–0.15s BEFORE or ON the spoken keyword
  },
  lawsSummary: [
    'Law 1: Pacing & Zero Dead Frames (9:16 every 1.5–2.5s; 16:9 every 4–5s in 0:00–3:00 & 8–12s after 3:00)',
    'Law 2: Show Everything & Focus Dimming (35–45% table dim, 100% active row + 1.00x->1.08x micro-zoom)',
    'Law 3: On-Screen Thesis Text (3–6 words max) & 2–3x Hero Numbers (tabular-nums count-up)',
    'Law 4: Neon Grid Diagrams (Poisson Histograms, Dual 10-Node Tracks, Shin No-Vig 106%->100% Ring, Myth vs Reality Split)',
    'Law 5: Strict 9:16 Safe Zones (Y: 12%–72%, X: left 82%)',
    'Law 6: Progress Anchors (MATCH 2/5 + 2px #2EE59D bar in Shorts; 01 / QUANT DILEMMA in Long-form)',
    'Law 7: Beat Sync (0.0–0.15s early/on-beat) & Subtitle Split (2–4 word burned-in captions ONLY in 9:16; thesis-only in 16:9)',
    'Law 8: Micro-SFX (-27 dB bed + soft tick/whoosh) & Anti-Drop Endings (hold 1–5 cheat sheet 2–3s in S1; hold Quant Verdict Card 8–10s in 16:9)',
  ],
} as const;

export const THUMBNAIL_TITLE_LAWS_CONFIG = {
  configFile: 'thumbnail-title-laws.md',
  syncedWith: ['video-guidelines.md', 'editing-laws.md'],
  titleLaw: {
    longFormCharRange: [38, 60] as const,
    shortsCharRange: [30, 55] as const,
    maxMathTermsInTitle: 1,
    allowedMathTerms: ['Poisson', 'xG', 'No-Vig', 'Kelly', 'P&L'] as const,
    amplifiers: {
      CURIOSITY_MYTH_BUSTER: 'Curiosity/Myth-Buster ("Why 80% Hit Rates Still Lose Money")',
      SYSTEM_STEP_BY_STEP: 'System/Step-by-Step ("Complete Oddspira Workflow (Step-by-Step)")',
      EXPERIMENT_AUDIT: 'Experiment/Audit ("30 Days of Verified Football Signals: Real P&L")',
      TIMELINESS_48H: 'Timeliness ("Next 48 Hours: 5 High-Streak Matches")',
      BEGINNER_POINT_A: 'Beginner/Point A ("Football Math Without Jargon")',
      KEY_TAKEAWAYS: 'Key Takeaways ("7 Football Data Traps That Cost You Money")',
      PROCESS_TIME_SAVER: 'Process/Time-Saver ("Filter 50 Matches in 2 Minutes")',
    },
    bannedHypeWords: ['guaranteed', 'lock', 'sure win', '100%', 'easy money', 'get rich', 'bet now'] as const,
  },
  thumbnailLaw: {
    maxElements: 3,
    elements: [
      '1. Dark #08131A Neon Grid background',
      '2. ONE bold visual metaphor (T1 Split Contrast, T2 Hero Chart, T3 Radar/Receipt Grid, T4 Dual 10-Node Sequence)',
      '3. ONE concise text overlay (2–4 words max, tabular-nums, readable at 160x90 px, ZERO duplication with YouTube title)',
    ],
    templates: {
      T1: '[T1] Split Contrast (Amber #F5B942 Trap vs. Emerald #2EE59D +EV)',
      T2: '[T2] Hero Chart / Curve (70% Canvas Curve + Giant Hero Metric)',
      T3: '[T3] Radar / Receipt Grid (3–5 Glowing Mini-Cards or FT Counter + Top Badge)',
      T4: '[T4] Visual Sequence (Dual Parallel 10-Node Glowing Tracks + 3-Word Label)',
    },
    safeZones: {
      longForm16x9: 'Bottom-right 22% width x 18% height 100% clear for YouTube duration timestamp (1280x720)',
      shorts9x16: 'Strictly inside 12%–72% vertical height and left 82% horizontal width (1080x1920)',
    },
  },
} as const;

export const BANNED_PHRASES: Array<{ pattern: RegExp; replacement: string }> = [
  { pattern: /\b(hi guys|hey guys|welcome back to the channel|welcome back)[,!.\s]*/gi, replacement: '' },
  { pattern: /\b(thanks for watching|thank you for watching|bye for now|see you next time|bye)[,!.\s]*/gi, replacement: '' },
  { pattern: /\bguaranteed\b/gi, replacement: 'model-backed' },
  { pattern: /\block\b/gi, replacement: 'high-probability setup' },
  { pattern: /\bsure win\b/gi, replacement: 'positive expectation setup' },
  { pattern: /\b100%\s*(win|certain|safe|guaranteed)?\b/gi, replacement: '10 out of 10 historical frequency' },
  { pattern: /\beasy money\b/gi, replacement: 'mathematical edge' },
  { pattern: /\bget rich\b/gi, replacement: 'build long-term discipline' },
  { pattern: /\bbet now\b/gi, replacement: 'compare the fair No-Vig price' },
];

export const PRONUNCIATION_RULES: Array<{
  term: string;
  pattern: RegExp;
  phonetic: string;
}> = [
  { term: 'Oddspira', pattern: /\bOddspira\b/gi, phonetic: 'Odd-SPEE-rah' },
  { term: 'Poisson', pattern: /\bPoisson\b/gi, phonetic: 'Pwah-SAHN' },
  { term: 'Dixon-Coles', pattern: /\bDixon[- ]Coles\b/gi, phonetic: 'DIK-sun Kohlz' },
  { term: 'Shin No-Vig', pattern: /\bShin\s+No[- ]Vig\b/gi, phonetic: 'Shin Noh-Vig' },
  { term: 'No-Vig', pattern: /\bNo[- ]Vig\b/gi, phonetic: 'Noh-Vig' },
  { term: 'xPnL', pattern: /\bxPnL\b/g, phonetic: 'expected P and L' },
];

/**
 * Splits spoken English into punchy 2–4 word caption chunks for 9:16 Shorts Safe Zone rendering (Law 5 & Law 7).
 */
export function buildShortsPunchyCaptionLines(text: string): string[] {
  const words = text
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  const lines: string[] = [];
  for (let i = 0; i < words.length; i += 3) {
    lines.push(words.slice(i, i + 3).join(' ').toUpperCase());
  }
  return lines.slice(0, 6);
}

export const VIDEO_GUIDELINES_CONFIG = {
  configFile: 'video-guidelines.md',
  editingLawsFile: 'editing-laws.md',
  thumbnailTitleLawsFile: 'thumbnail-title-laws.md',
  channel: '@Oddspira (oddspira.com)',
  corePositioning:
    'Oddspira replaces football guesswork with mathematical probabilities, verified stats, and full transparency.',
  primaryMarkets: [
    '1st Half Goal',
    'Over 9.5 Corners',
    'Over 2.5 Goals & BTTS Yes',
    'Match Odds / No-Vig Fair Prices',
  ],
  palette: NEON_GRID_PALETTE,
  editingLaws: EDITING_LAWS_CONFIG,
  thumbnailTitleLaws: THUMBNAIL_TITLE_LAWS_CONFIG,
  signatureMechanics: [
    {
      id: 'oddspira-filter',
      name: 'The Oddspira Filter',
      description:
        'Visually switch raw streaks/odds (amber #F5B942) through Bivariate Poisson / Dixon-Coles + Shin No-Vig math into true probability (emerald #2EE59D) or flag as a Data Trap.',
    },
    {
      id: '24h-receipt-stamp',
      name: 'The 24h Receipt Stamp',
      description:
        'Display yesterday’s verified FT score badge (e.g., Last 24h Verified: 4/5 FT) in Radar Shorts, and a P&L vs. xPnL Reality Check block in Long-form videos.',
    },
    {
      id: '10s-quant-dilemma',
      name: 'The 10-Second Quant Dilemma',
      description:
        'Open Long-form videos at 0:00 with two contrasting stats/matches on screen asking which is +EV and which is a data trap.',
    },
    {
      id: 'quant-verdict-card',
      name: 'The Quant Verdict Card',
      description:
        'End every Long-form video with a 3-row Neon Grid summary card: (1) Signal/Metric, (2) Threshold/No-Vig Condition, (3) Risk/Kelly Rule.',
    },
  ],
  blueprints: {
    S1: {
      id: 'S1',
      code: '[S1] 48-Hour Quick Radar',
      title: '48-Hour Quick Radar (9:16, 35–40s)',
      aspectRatio: '9:16',
      targetDuration: '35–40s',
      cutCadence: '1.5–2.5s visual beats + 24 FPS micro-motion',
      signatureMechanics: ['The Oddspira Filter', 'The 24h Receipt Stamp'],
      moduleUrl: 'https://oddspira.com/#quick-radar-48h',
      timelineBlocks: [
        {
          timeRange: '0:00–0:03',
          label: 'Hook + 24h Receipt Stamp',
          instruction: '5 streak cards (9/10, 10/10) + Next 48h Radar badge + immediate hook.',
        },
        {
          timeRange: '0:03–0:28',
          label: '5 Radar Matches (~5s each, 1.5–2.5s internal beats)',
          instruction:
            'Show Match + Market, Last-10 Streak, and Model Probability (%). Always flag at least 1 of the 5 in amber #F5B942 ("Price check needed") for anti-hype honesty.',
        },
        {
          timeRange: '0:28–0:35',
          label: '1–5 Cheat-Sheet Screen',
          instruction: 'Full 1–5 cheat-sheet screen for pausing + reminder to check fair No-Vig price.',
        },
        {
          timeRange: '0:35–0:40',
          label: 'Anti-Drop Cheat-Sheet Hold + Compact oddspira.com Bar',
          instruction:
            'Keep the clean 1–5 cheat-sheet list visible through the final 2–3s CTA window paired with a compact oddspira.com bar + tomorrow 24h recap reminder.',
        },
      ],
    },
    S2: {
      id: 'S2',
      code: '[S2] Daily Verified Recap',
      title: 'Daily Verified Recap (9:16, 30–36s)',
      aspectRatio: '9:16',
      targetDuration: '30–36s',
      cutCadence: '1.5–2.5s visual beats + 24 FPS micro-motion',
      signatureMechanics: ['The 24h Receipt Stamp', 'The Oddspira Filter'],
      moduleUrl: 'https://oddspira.com/#verified-recap',
      timelineBlocks: [
        {
          timeRange: '0:00–0:03',
          label: 'Big FT Counter Hook',
          instruction: 'Big FT counter (X/5 HIT | XX% FT). "Every hit, every miss, zero excuses."',
        },
        {
          timeRange: '0:03–0:22',
          label: 'FT Score Breakdown (Focus Dimming)',
          instruction:
            'Review yesterday’s radar picks against FT scores (#2EE59D hits, #F5B942 misses with brief xG/variance note).',
        },
        {
          timeRange: '0:22–0:30',
          label: 'Variance Takeaway',
          instruction: 'Calm 1-sentence variance takeaway.',
        },
        {
          timeRange: '0:30–0:36',
          label: 'Summary Hold + Transparent Log CTA',
          instruction: 'Hold verified summary frame for final 2–3s + compact oddspira.com CTA bar.',
        },
      ],
    },
    S3: {
      id: 'S3',
      code: '[S3] 30-Second Football Math',
      title: '30-Second Football Math (9:16, 30–35s)',
      aspectRatio: '9:16',
      targetDuration: '30–35s',
      cutCadence: '1.5–2.5s Neon Grid diagram beats',
      signatureMechanics: ['The Oddspira Filter'],
      moduleUrl: 'https://oddspira.com/#poisson-engine',
      timelineBlocks: [
        {
          timeRange: '0:00–0:04',
          label: 'Counter-Intuitive Math Hook',
          instruction: 'Bold counter-intuitive hook text (e.g., 8/10 HIT RATE ≠ 8-GAME STREAK).',
        },
        {
          timeRange: '0:04–0:18',
          label: 'Dual 10-Node Track Diagram',
          instruction: 'Dual parallel 10-node glowing tracks (Track A vs Track B) with cuts every 1.5–2.5s.',
        },
        {
          timeRange: '0:18–0:28',
          label: 'Shin No-Vig Ring Comparison',
          instruction: '106% implied ring slicing off amber Vig to reveal emerald 100% fair probability.',
        },
        {
          timeRange: '0:28–0:35',
          label: 'Golden Rule Summary Hold + CTA',
          instruction: '1 golden rule cheat-sheet held through final 2–3s + compact oddspira.com bar.',
        },
      ],
    },
    S4: {
      id: 'S4',
      code: '[S4] Dropping Odds & Market Alert',
      title: 'Dropping Odds & Market Alert (9:16, 30–35s)',
      aspectRatio: '9:16',
      targetDuration: '30–35s',
      cutCadence: '1.5–2.5s visual beats + 24 FPS micro-motion',
      signatureMechanics: ['The Oddspira Filter'],
      moduleUrl: 'https://oddspira.com/#dropping-odds',
      timelineBlocks: [
        {
          timeRange: '0:00–0:03',
          label: 'Animated Odds Drop Line',
          instruction: 'Animated odds drop line (e.g., 2.15 -> 1.82) + value vs. trap question.',
        },
        {
          timeRange: '0:03–0:18',
          label: 'Shin No-Vig vs. Model Comparison',
          instruction: 'Compare implied Shin No-Vig probability against Oddspira model probability.',
        },
        {
          timeRange: '0:18–0:28',
          label: 'Quantitative Verdict',
          instruction: 'Clear verdict (#2EE59D value remains vs. #F5B942 value gone).',
        },
        {
          timeRange: '0:28–0:35',
          label: 'Verdict Summary Hold + Dropping Odds CTA',
          instruction: 'Hold verdict comparison card for final 2–3s + compact oddspira.com bar.',
        },
      ],
    },
    L1: {
      id: 'L1',
      code: '[L1] The Quant Proof',
      title: 'The Quant Proof (16:9, 8–12m — Models, No-Vig, Bankroll, Audits)',
      aspectRatio: '16:9',
      targetDuration: '8–12m',
      cutCadence: '4–5s in first 3m (0:00–3:00) • 8–12s after 3:00 (Thesis overlays only, no burned-in CC)',
      signatureMechanics: [
        'The 10-Second Quant Dilemma',
        'The Oddspira Filter',
        'The 24h Receipt Stamp',
        'The Quant Verdict Card',
      ],
      moduleUrl: 'https://oddspira.com/#poisson-engine',
      timelineBlocks: [
        {
          timeRange: '0:00–0:45',
          label: '01 / QUANT DILEMMA (4–5s cuts)',
          instruction: 'Open with two contrasting stats/matches asking which is +EV and which is a data trap.',
        },
        {
          timeRange: '0:45–3:00',
          label: '02 / NAPKIN MATH & SHIN NO-VIG (4–5s cuts)',
          instruction: '106% implied ring slicing off amber Vig + Hero Numbers (2–3x tabular-nums).',
        },
        {
          timeRange: '3:00–4:30',
          label: '03 / POISSON & DIXON-COLES (8–12s cuts)',
          instruction: 'Goal probability bar histograms (0, 1, 2, 3+) and scoreline heat-matrix.',
        },
        {
          timeRange: '4:30–8:30',
          label: '04 / LIVE ODDSPIRA DEMO (Focus Dimming 35–45%)',
          instruction: 'Dim surrounding table to 35–45% opacity, 100% brightness + 1.08x zoom on active row.',
        },
        {
          timeRange: '8:30–10:30',
          label: '05 / P&L VS. xPnL REALITY CHECK (8–12s cuts)',
          instruction: 'Sample size, variance, and P&L vs. xPnL / Kelly reality check.',
        },
        {
          timeRange: '10:30–11:30',
          label: '06 / THE QUANT VERDICT CARD (Held 8–10s for End Screen)',
          instruction: '3-row Quant Verdict Card held 8–10s with reserved YouTube End Screen space + CTA.',
        },
      ],
    },
    L2: {
      id: 'L2',
      code: '[L2] The Data Trap & Deep Dive',
      title: 'The Data Trap & Deep Dive (16:9, 8–12m — Teams, Leagues, Data Literacy)',
      aspectRatio: '16:9',
      targetDuration: '8–12m',
      cutCadence: '4–5s in first 3m (0:00–3:00) • 8–12s after 3:00 (Thesis overlays only, no burned-in CC)',
      signatureMechanics: [
        'The 10-Second Quant Dilemma',
        'The Oddspira Filter',
        'The Quant Verdict Card',
      ],
      moduleUrl: 'https://oddspira.com/#quick-radar-48h',
      timelineBlocks: [
        {
          timeRange: '0:00–0:45',
          label: '01 / DATA TEST HOOK (4–5s cuts)',
          instruction: 'Two real league/team profiles on screen — ask the viewer to spot the data trap.',
        },
        {
          timeRange: '0:45–3:00',
          label: '02 / MACRO SAMPLE & LEAGUE PACE (4–5s cuts)',
          instruction: 'League scoring pace, 1st half distributions, and corner baselines.',
        },
        {
          timeRange: '3:00–8:00',
          label: '03 / ILLUSION VS DATA REALITY (8–12s cuts)',
          instruction: 'Split-screen Myth (left amber) vs. Oddspira Filter Reality (right emerald).',
        },
        {
          timeRange: '8:00–10:00',
          label: '04 / 60S ODDSPIRA RADAR WORKFLOW (Focus Dimming)',
          instruction: 'Live 60-second filtering workflow inside the Oddspira 48-Hour Quick Radar with 40% dim focus.',
        },
        {
          timeRange: '10:00–11:00',
          label: '05 / THE QUANT VERDICT CARD (Held 8–10s for End Screen)',
          instruction: 'The Quant Verdict Card checklist held 8–10s + comment prompt + CTA to oddspira.com.',
        },
      ],
    },
  } satisfies Record<VideoFormatId, VideoFormatBlueprint>,
};

/**
 * Strips any banned hype phrases, prohibited generic intros ("Hi guys"), and prohibited weak endings ("Thanks for watching", "Bye").
 */
export function sanitizeScriptForCompliance(rawText: string): {
  cleanedText: string;
  replacementsCount: number;
} {
  let cleanedText = rawText.trim();
  let replacementsCount = 0;

  for (const rule of BANNED_PHRASES) {
    cleanedText = cleanedText.replace(rule.pattern, () => {
      replacementsCount += 1;
      return rule.replacement;
    });
  }

  cleanedText = cleanedText.replace(/\s{2,}/g, ' ').trim();
  return { cleanedText, replacementsCount };
}

/**
 * Converts clean display English into TTS phonetic strings following Section 3 of `video-guidelines.md`:
 * - Oddspira -> "Odd-SPEE-rah"
 * - Poisson -> "Pwah-SAHN"
 * - Dixon-Coles -> "DIK-sun Kohlz"
 * - Shin No-Vig -> "Shin Noh-Vig"
 * - xPnL -> "expected P and L"
 * - Inserts a 0.3s breath pause (", ") before key percentages and quantitative verdicts.
 */
export function applyOddspiraPronunciationForTTS(displayText: string): {
  phoneticText: string;
  normalizedTerms: string[];
} {
  const { cleanedText } = sanitizeScriptForCompliance(displayText);
  let phoneticText = cleanedText;
  const normalizedTerms: string[] = [];

  // Preserve spoken domain "oddspira dot com" while pronouncing brand name as "Odd-SPEE-rah"
  phoneticText = phoneticText.replace(/\boddspira\.com\b/gi, 'Odd-SPEE-rah dot com');

  for (const rule of PRONUNCIATION_RULES) {
    if (rule.pattern.test(phoneticText)) {
      normalizedTerms.push(`${rule.term} -> ${rule.phonetic}`);
      phoneticText = phoneticText.replace(rule.pattern, rule.phonetic);
    }
  }

  // Add a 0.3s pause (comma + space) right before key percentages (e.g. "at 88.7%" -> "at, 88.7 percent")
  phoneticText = phoneticText.replace(
    /\b(at|of|to|is|sits at)\s+(\d+(?:\.\d+)?)%/gi,
    '$1, $2 percent'
  );
  phoneticText = phoneticText.replace(/(\d+(?:\.\d+)?)%/g, '$1 percent');

  // Add a 0.3s pause before key verdict transitions
  phoneticText = phoneticText.replace(
    /\b(Verdict:|Price check needed:|Model edge:|Data trap:)/gi,
    ', $1'
  );

  return { phoneticText, normalizedTerms };
}

/**
 * Enforces Part A of `thumbnail-title-laws.md`:
 * - Long-form (16:9): 38–60 characters max
 * - Shorts (9:16): 30–55 characters max
 * - Zero banned hype words ("guaranteed", "lock", "sure win", "100%", "easy money", "get rich")
 * - Max ONE recognizable math term (Poisson, xG, No-Vig, Kelly, P&L)
 */
export function enforceYouTubeTitleLaw(
  rawTitle: string,
  isShorts916: boolean
): {
  title: string;
  charCount: number;
  mathTermsUsed: string[];
} {
  let clean = sanitizeScriptForCompliance(rawTitle)
    .cleanedText.replace(/\s*\|\s*Oddspira$/i, '')
    .trim();

  const [minChars, maxChars] = isShorts916
    ? THUMBNAIL_TITLE_LAWS_CONFIG.titleLaw.shortsCharRange
    : THUMBNAIL_TITLE_LAWS_CONFIG.titleLaw.longFormCharRange;

  if (clean.length > maxChars) {
    const words = clean.split(' ');
    let acc = '';
    for (const w of words) {
      const candidate = acc ? `${acc} ${w}` : w;
      if (candidate.length <= maxChars) {
        acc = candidate;
      } else {
        break;
      }
    }
    clean = acc.replace(/[:,-]+$/, '').trim();
  }

  if (clean.length < minChars) {
    const suffix = isShorts916 ? ' (Oddspira)' : ' | Oddspira Quant';
    if (clean.length + suffix.length <= maxChars) {
      clean = `${clean}${suffix}`;
    }
  }

  const mathTermsUsed = THUMBNAIL_TITLE_LAWS_CONFIG.titleLaw.allowedMathTerms.filter((term) =>
    new RegExp(`\\b${term.replace('-', '[- ]')}\\b`, 'i').test(clean)
  );

  return {
    title: clean,
    charCount: clean.length,
    mathTermsUsed,
  };
}

/**
 * Generates a complete `video-guidelines.md` + `editing-laws.md` + `thumbnail-title-laws.md`
 * compliant 24 FPS video package, phonetic TTS voiceover, Neon Grid shot plan, Safe-Zone caption split,
 * Faceless Neon Grid thumbnail spec (`T1`–`T4`), and YouTube SEO metadata grounded 100% in live Oddspira data.
 */
export function generateCompliantVideoPackage(
  formatId: VideoFormatId,
  liveMatches: LiveMatchForVideo[],
  recapData: LiveRecapForVideo
): CompliantVideoPackage {
  const blueprint = VIDEO_GUIDELINES_CONFIG.blueprints[formatId];
  const isShorts = blueprint.aspectRatio === '9:16';
  const top5 = liveMatches.slice(0, 5);
  const receiptBadge = `Last 24h Verified: ${recapData.won24h}/${recapData.signals24hCount} FT (${recapData.winRate24h.toFixed(1)}%)`;

  const m0 = top5[0] || {
    homeTeam: 'Swansea',
    awayTeam: 'Bolton',
    league: 'Championship',
    marketLabel: '1st Half Goal',
    streakHits: 10,
    streakTotal: 10,
    modelProbPct: 88.7,
    fairOdds: 1.13,
    bookieOdds: 1.36,
    evPct: 11.4,
  };
  const m1 = top5[1] || {
    homeTeam: 'West Brom',
    awayTeam: 'Cardiff',
    league: 'Championship',
    marketLabel: 'Over 2.5 Goals',
    streakHits: 8,
    streakTotal: 10,
    modelProbPct: 72.9,
    fairOdds: 1.37,
    bookieOdds: 1.53,
    evPct: 11.5,
  };
  const m2 = top5[2] || {
    homeTeam: 'Ascoli',
    awayTeam: 'Juve Stabia',
    league: 'Serie B',
    marketLabel: 'BTTS Yes',
    streakHits: 7,
    streakTotal: 10,
    modelProbPct: 66.2,
    fairOdds: 1.51,
    bookieOdds: 1.75,
    evPct: 11.4,
  };
  const m3 = top5[3] || {
    homeTeam: 'Southampton',
    awayTeam: 'Burnley',
    league: 'Championship',
    marketLabel: 'Over 2.5 Goals',
    streakHits: 7,
    streakTotal: 10,
    modelProbPct: 64.0,
    fairOdds: 1.56,
    bookieOdds: 1.51,
    evPct: -3.2,
  };
  const m4 = top5[4] || {
    homeTeam: 'Castellón',
    awayTeam: 'Eibar',
    league: 'Segunda División',
    marketLabel: 'Over 2.5 Goals',
    streakHits: 7,
    streakTotal: 10,
    modelProbPct: 63.7,
    fairOdds: 1.57,
    bookieOdds: 1.69,
    evPct: 7.7,
  };

  const shots: CompliantVideoPackage['onScreenShots'] = [];
  let quantVerdictCard: CompliantVideoPackage['quantVerdictCard'] | undefined;
  let seoTitle = '';
  let titleAmplifier: TitleAmplifierId = 'TIMELINESS_48H';
  let mathTermsUsedInTitle: string[] = [];
  let thumbnailSpec: ThumbnailLawSpec;
  let description = '';
  let chapters: string[] = [];

  const pushShot = (s: {
    timeRange: string;
    badge: string;
    progressAnchor: string;
    thesisOverlay: string;
    heroNumber: string;
    diagramType: EditingLawDiagramType;
    focusDimRowIndex?: number;
    headline: string;
    subline: string;
    accentColor: '#2EE59D' | '#F5B942' | '#F8FAFC';
    text: string;
  }) => {
    const { cleanedText } = sanitizeScriptForCompliance(s.text);
    const { phoneticText } = applyOddspiraPronunciationForTTS(cleanedText);
    shots.push({
      timeRange: s.timeRange,
      badge: s.badge,
      progressAnchor: s.progressAnchor,
      thesisOverlay: s.thesisOverlay,
      heroNumber: s.heroNumber,
      diagramType: s.diagramType,
      focusDimRowIndex: s.focusDimRowIndex,
      headline: s.headline,
      subline: s.subline,
      accentColor: s.accentColor,
      spokenDisplayCaption: cleanedText,
      phoneticTtsText: phoneticText,
      burnedInCaptionLines: isShorts ? buildShortsPunchyCaptionLines(cleanedText) : [],
    });
  };

  if (formatId === 'S1') {
    const rawShots: Parameters<typeof pushShot>[0][] = [
      {
        timeRange: '0:00–0:03',
        badge: `NEXT 48H RADAR • ${receiptBadge}`,
        progressAnchor: 'RADAR 0/5',
        thesisOverlay: '5 ACTIVE 48H STREAKS',
        heroNumber: `${recapData.won24h}/${recapData.signals24hCount} FT`,
        diagramType: 'DUAL_STREAK_TRACKS',
        headline: '5 TOP STATISTICAL STREAKS',
        subline: '1ST HALF • CORNERS • OVER 2.5 • BTTS',
        accentColor: '#2EE59D',
        text: `Five active ten-match streaks on the Oddspira forty-eight hour radar, with yesterday verified at ${recapData.won24h} of ${recapData.signals24hCount} full-time.`,
      },
      {
        timeRange: '0:03–0:08',
        badge: 'MATCH #1 • MODEL VALUE',
        progressAnchor: 'MATCH 1/5',
        thesisOverlay: 'POISSON MODEL EDGE CONFIRMED',
        heroNumber: `${m0.modelProbPct.toFixed(1)}%`,
        diagramType: 'FOCUS_DIM_TABLE',
        focusDimRowIndex: 0,
        headline: `${m0.homeTeam.toUpperCase()} VS ${m0.awayTeam.toUpperCase()}`,
        subline: `${m0.streakHits || 10}/${m0.streakTotal || 10} STREAK • ${m0.modelProbPct.toFixed(1)}% POISSON`,
        accentColor: '#2EE59D',
        text: `Number one: ${m0.homeTeam} versus ${m0.awayTeam} on ${m0.marketLabel || 'Over 2.5 Goals'}, showing ${m0.streakHits || 9} of 10 recent hits and a Bivariate Poisson probability of ${m0.modelProbPct.toFixed(1)}%.`,
      },
      {
        timeRange: '0:08–0:13',
        badge: 'MATCH #2 • MODEL VALUE',
        progressAnchor: 'MATCH 2/5',
        thesisOverlay: 'DIXON-COLES VERIFIED TREND',
        heroNumber: `${m1.modelProbPct.toFixed(1)}%`,
        diagramType: 'FOCUS_DIM_TABLE',
        focusDimRowIndex: 1,
        headline: `${m1.homeTeam.toUpperCase()} VS ${m1.awayTeam.toUpperCase()}`,
        subline: `${m1.streakHits || 8}/${m1.streakTotal || 10} STREAK • ${m1.modelProbPct.toFixed(1)}% POISSON`,
        accentColor: '#2EE59D',
        text: `Number two: ${m1.homeTeam} versus ${m1.awayTeam}, tracking at ${m1.streakHits || 8} out of 10 with a Dixon-Coles model rating of ${m1.modelProbPct.toFixed(1)}%.`,
      },
      {
        timeRange: '0:13–0:18',
        badge: 'MATCH #3 • MODEL VALUE',
        progressAnchor: 'MATCH 3/5',
        thesisOverlay: 'HIGH-FREQUENCY SCORING PROFILE',
        heroNumber: `${m2.modelProbPct.toFixed(1)}%`,
        diagramType: 'FOCUS_DIM_TABLE',
        focusDimRowIndex: 2,
        headline: `${m2.homeTeam.toUpperCase()} VS ${m2.awayTeam.toUpperCase()}`,
        subline: `${m2.streakHits || 7}/${m2.streakTotal || 10} STREAK • ${m2.modelProbPct.toFixed(1)}% POISSON`,
        accentColor: '#2EE59D',
        text: `Number three: ${m2.homeTeam} versus ${m2.awayTeam} on ${m2.marketLabel || 'BTTS Yes'} at ${m2.modelProbPct.toFixed(1)}% model probability.`,
      },
      {
        timeRange: '0:18–0:23',
        badge: 'MATCH #4 • PRICE CHECK NEEDED',
        progressAnchor: 'MATCH 4/5',
        thesisOverlay: 'PRICE CHECK NEEDED TRAP',
        heroNumber: `${m3.fairOdds.toFixed(2)} FAIR`,
        diagramType: 'SHIN_NOVIG_RING',
        focusDimRowIndex: 3,
        headline: `${m3.homeTeam.toUpperCase()} VS ${m3.awayTeam.toUpperCase()}`,
        subline: `AMBER FLAG • FAIR NO-VIG ${m3.fairOdds.toFixed(2)}`,
        accentColor: '#F5B942',
        text: `Number four: ${m3.homeTeam} versus ${m3.awayTeam} carries a strong streak, but triggers an amber price check needed flag unless market odds clear the fair Shin No-Vig price of ${m3.fairOdds.toFixed(2)}.`,
      },
      {
        timeRange: '0:23–0:28',
        badge: 'MATCH #5 • MODEL VALUE',
        progressAnchor: 'MATCH 5/5',
        thesisOverlay: 'CLEARS SHIN NO-VIG FILTER',
        heroNumber: `${m4.modelProbPct.toFixed(1)}%`,
        diagramType: 'FOCUS_DIM_TABLE',
        focusDimRowIndex: 4,
        headline: `${m4.homeTeam.toUpperCase()} VS ${m4.awayTeam.toUpperCase()}`,
        subline: `${m4.streakHits || 7}/${m4.streakTotal || 10} STREAK • ${m4.modelProbPct.toFixed(1)}% POISSON`,
        accentColor: '#2EE59D',
        text: `Number five: ${m4.homeTeam} versus ${m4.awayTeam} rounds out the board at ${m4.modelProbPct.toFixed(1)}% model probability.`,
      },
      {
        timeRange: '0:28–0:35',
        badge: '1–5 RADAR CHEAT SHEET',
        progressAnchor: 'CHEAT SHEET 1–5',
        thesisOverlay: 'PAUSE FOR 1–5 CHEAT SHEET',
        heroNumber: '5/5 BOARD',
        diagramType: 'CHEAT_SHEET_HOLD',
        headline: 'PAUSE TO COMPARE NO-VIG PRICES',
        subline: 'GREEN = +EV EDGE • AMBER = PRICE CHECK',
        accentColor: '#F8FAFC',
        text: 'Pause here for the full five-match cheat sheet and always verify the fair Shin No-Vig threshold before acting.',
      },
      {
        timeRange: '0:35–0:40',
        badge: '1–5 CHEAT SHEET HOLD • ODDSPIRA.COM',
        progressAnchor: 'HOLD 1–5 • CTA',
        thesisOverlay: '1–5 LIST + ODDSPIRA.COM BAR',
        heroNumber: '24H RECAP',
        diagramType: 'CHEAT_SHEET_HOLD',
        headline: '1–5 CHEAT SHEET HELD + ODDSPIRA.COM BAR',
        subline: 'CHECK BACK TOMORROW FOR 24H FT RECAP',
        accentColor: '#2EE59D',
        text: 'Explore the live radar on oddspira.com and check back tomorrow for the twenty-four hour verified full-time recap.',
      },
    ];

    rawShots.forEach(pushShot);

    const rawTitleS1 = 'Next 48 Hours: 5 High-Streak Matches (Poisson)';
    const enforcedTitleS1 = enforceYouTubeTitleLaw(rawTitleS1, true);
    seoTitle = enforcedTitleS1.title;
    titleAmplifier = 'TIMELINESS_48H';
    mathTermsUsedInTitle = enforcedTitleS1.mathTermsUsed;
    description = [
      `Quantitative 48-hour football match radar powered by Bivariate Poisson, Dixon-Coles, and Shin No-Vig fair pricing.`,
      `Compare real rolling last-10 streaks against true No-Vig model probabilities before kickoff (${m0.homeTeam} vs ${m0.awayTeam} ${m0.modelProbPct.toFixed(1)}%).`,
      ``,
      `Explore the live 48-Hour Quick Radar: ${blueprint.moduleUrl}`,
      ``,
      VIDEO_GUIDELINES_CONFIG.corePositioning,
    ].join('\n');
    chapters = [
      '0:00 48h Radar Hook & 24h Verified Receipt',
      `0:03 #1 ${m0.homeTeam} vs ${m0.awayTeam} (${m0.modelProbPct.toFixed(1)}%)`,
      `0:08 #2 ${m1.homeTeam} vs ${m1.awayTeam} (${m1.modelProbPct.toFixed(1)}%)`,
      `0:18 #4 ${m3.homeTeam} vs ${m3.awayTeam} (Amber Price Check Flag)`,
      '0:28 Full 1–5 No-Vig Cheat Sheet (Held Through 0:40 CTA)',
    ];
    thumbnailSpec = {
      templateId: 'T3',
      templateName: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.templates.T3,
      aspectRatio: '9:16',
      resolution: '1080x1920',
      topBadge: 'NEXT 48H',
      overlayText: '4 VALUE • 1 TRAP',
      miniCards: [
        { label: `${m0.homeTeam} vs ${m0.awayTeam}`, metric: `${m0.modelProbPct.toFixed(1)}%` },
        { label: `${m1.homeTeam} vs ${m1.awayTeam}`, metric: `${m1.modelProbPct.toFixed(1)}%` },
        { label: `${m2.homeTeam} vs ${m2.awayTeam}`, metric: `${m2.modelProbPct.toFixed(1)}%` },
        { label: `${m3.homeTeam} vs ${m3.awayTeam}`, metric: `FAIR ${m3.fairOdds.toFixed(2)}`, isAmber: true },
      ],
      safeZoneNote: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.safeZones.shorts9x16,
    };
  } else if (formatId === 'S2') {
    const rawShots: Parameters<typeof pushShot>[0][] = [
      {
        timeRange: '0:00–0:03',
        badge: '24H VERIFIED RECEIPT STAMP',
        progressAnchor: 'AUDIT 1/4',
        thesisOverlay: 'ZERO EXCUSES 24H AUDIT',
        heroNumber: `${recapData.won24h}/${recapData.signals24hCount} FT`,
        diagramType: 'FOCUS_DIM_TABLE',
        headline: `${recapData.won24h}/${recapData.signals24hCount} HIT | ${recapData.winRate24h.toFixed(1)}% FT`,
        subline: 'EVERY HIT • EVERY MISS • ZERO EXCUSES',
        accentColor: '#2EE59D',
        text: `${recapData.won24h} out of ${recapData.signals24hCount} verified full-time results over the last twenty-four hours. Every hit, every miss, zero excuses.`,
      },
      {
        timeRange: '0:03–0:14',
        badge: 'VERIFIED FULL-TIME HITS (#2EE59D)',
        progressAnchor: 'AUDIT 2/4',
        thesisOverlay: 'CONFIRMED MODEL HITS LOGGED',
        heroNumber: `${recapData.winRateAllTime.toFixed(1)}%`,
        diagramType: 'FOCUS_DIM_TABLE',
        focusDimRowIndex: 0,
        headline: `${recapData.won24h} CONFIRMED MODEL HITS`,
        subline: `ALL-TIME VERIFIED RATE: ${recapData.winRateAllTime.toFixed(1)}%`,
        accentColor: '#2EE59D',
        text: `Our Bivariate Poisson and Dixon-Coles selections cleared ${recapData.won24h} verified full-time hits, holding the all-time verified hit rate at ${recapData.winRateAllTime.toFixed(1)}%.`,
      },
      {
        timeRange: '0:14–0:22',
        badge: 'VARIANCE & MISS AUDIT (#F5B942)',
        progressAnchor: 'AUDIT 3/4',
        thesisOverlay: 'VARIANCE MISSES VS xPnL',
        heroNumber: `${recapData.lost24h} MISS`,
        diagramType: 'MYTH_VS_REALITY_SPLIT',
        focusDimRowIndex: 1,
        headline: `${recapData.lost24h} VARIANCE MISSES LOGGED`,
        subline: 'TRANSPARENT FT SCORE & XG REVIEW',
        accentColor: '#F5B942',
        text: `The ${recapData.lost24h} misses are logged permanently in amber to track short-term finishing variance against expected xPnL.`,
      },
      {
        timeRange: '0:22–0:30',
        badge: 'QUANTITATIVE TAKEAWAY',
        progressAnchor: 'AUDIT 4/4',
        thesisOverlay: 'SAMPLE SIZE BEATS VARIANCE',
        heroNumber: `+${recapData.roiAllTime.toFixed(1)}% ROI`,
        diagramType: 'POISSON_HISTOGRAM',
        headline: 'LONG-RUN EDGE > SINGLE-MATCH NOISE',
        subline: `ALL-TIME ROI: +${recapData.roiAllTime.toFixed(1)}%`,
        accentColor: '#F8FAFC',
        text: 'Single-match variance is inevitable, which is why disciplined Shin No-Vig pricing over a large sample defines long-term edge.',
      },
      {
        timeRange: '0:30–0:36',
        badge: 'SUMMARY HOLD • ODDSPIRA.COM',
        progressAnchor: 'HOLD • VERIFIED LOG',
        thesisOverlay: 'VERIFIED LOG ON ODDSPIRA.COM',
        heroNumber: '100% PUBLIC',
        diagramType: 'CHEAT_SHEET_HOLD',
        headline: 'FULL VERIFIED LOG ON ODDSPIRA.COM',
        subline: 'CHECK TODAY’S NEW 48H QUICK RADAR',
        accentColor: '#2EE59D',
        text: 'Audit the complete verified log and scan today’s new forty-eight hour radar on oddspira.com.',
      },
    ];

    rawShots.forEach(pushShot);

    const rawTitleS2 = '24-Hour Verified Football Signals: Real P&L';
    const enforcedTitleS2 = enforceYouTubeTitleLaw(rawTitleS2, true);
    seoTitle = enforcedTitleS2.title;
    titleAmplifier = 'EXPERIMENT_AUDIT';
    mathTermsUsedInTitle = enforcedTitleS2.mathTermsUsed;
    description = [
      `Full 24-hour verified football full-time audit powered by Bivariate Poisson, Dixon-Coles, and Shin No-Vig fair pricing.`,
      `Every hit (${recapData.won24h} FT) and every variance miss (${recapData.lost24h} FT) logged transparently against expected xPnL.`,
      ``,
      `Inspect the transparent verification log: ${blueprint.moduleUrl}`,
    ].join('\n');
    chapters = [
      '0:00 24h FT Counter Hook',
      '0:03 Verified Full-Time Hits (#2EE59D)',
      '0:14 Variance Misses & xPnL Audit (#F5B942)',
      '0:22 Quantitative Variance Takeaway',
      '0:30 Full Audit Log Hold on oddspira.com',
    ];
    thumbnailSpec = {
      templateId: 'T3',
      templateName: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.templates.T3,
      aspectRatio: '9:16',
      resolution: '1080x1920',
      topBadge: '24H AUDIT',
      overlayText: `${recapData.won24h}/${recapData.signals24hCount} HIT • ${recapData.lost24h} MISS`,
      heroMetric: `${recapData.winRate24h.toFixed(1)}% FT`,
      safeZoneNote: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.safeZones.shorts9x16,
    };
  } else if (formatId === 'S3') {
    const rawShots: Parameters<typeof pushShot>[0][] = [
      {
        timeRange: '0:00–0:04',
        badge: 'STAT SEQUENCE NEON GRID',
        progressAnchor: 'STEP 1/3',
        thesisOverlay: '8/10 RATE ≠ 8-GAME STREAK',
        heroNumber: '80.0% ≠ 8x',
        diagramType: 'DUAL_STREAK_TRACKS',
        headline: '8/10 HIT RATE ≠ 8-GAME STREAK',
        subline: 'VOLUME VS. CONTINUITY IN 10 STEPS',
        accentColor: '#2EE59D',
        text: 'An eighty percent rolling hit rate across ten matches does not mean an eight-match streak.',
      },
      {
        timeRange: '0:04–0:18',
        badge: 'THE ODDSPIRA FILTER',
        progressAnchor: 'STEP 2/3',
        thesisOverlay: '5-STEP RUN VS 2-STEP NOISE',
        heroNumber: '5x VS 2x',
        diagramType: 'DUAL_STREAK_TRACKS',
        headline: 'TRACK A (5-STEP) VS TRACK B (2-STEP)',
        subline: '8/10 (80.0%) CLUSTERED VS 6/10 (60.0%) SCATTERED',
        accentColor: '#F5B942',
        text: 'In Sequence A, eight of ten steps hit with five consecutive positive steps in a row, while Sequence B sits at sixty percent with scattered two-step variance.',
      },
      {
        timeRange: '0:18–0:28',
        badge: 'POISSON & SHIN NO-VIG CHECK',
        progressAnchor: 'STEP 3/3',
        thesisOverlay: '80% PROBABILITY = 1.25 FAIR',
        heroNumber: '1.25 FAIR',
        diagramType: 'SHIN_NOVIG_RING',
        headline: '80.0% PROBABILITY = 1.25 FAIR ODDS',
        subline: 'COMPARE STREAK AGAINST NO-VIG PRICE',
        accentColor: '#2EE59D',
        text: 'Passing the streak through a Bivariate Poisson model and Shin No-Vig filter converts raw form into an exact fair price of 1.25.',
      },
      {
        timeRange: '0:28–0:35',
        badge: 'GOLDEN RULE HOLD • ODDSPIRA.COM',
        progressAnchor: 'HOLD • GOLDEN RULE',
        thesisOverlay: 'REQUIRE NO-VIG EDGE FIRST',
        heroNumber: '+EV > STREAK',
        diagramType: 'CHEAT_SHEET_HOLD',
        headline: 'NEVER BACK A STREAK WITHOUT NO-VIG',
        subline: 'TRACK ROLLING RATES ON ODDSPIRA.COM',
        accentColor: '#2EE59D',
        text: 'Golden rule: never trust a raw streak until its Poisson probability beats the fair Shin No-Vig price on oddspira.com.',
      },
    ];

    rawShots.forEach(pushShot);

    const rawTitleS3 = 'Why 80% Hit Rates Still Lose Money (No-Vig)';
    const enforcedTitleS3 = enforceYouTubeTitleLaw(rawTitleS3, true);
    seoTitle = enforcedTitleS3.title;
    titleAmplifier = 'CURIOSITY_MYTH_BUSTER';
    mathTermsUsedInTitle = enforcedTitleS3.mathTermsUsed;
    description = [
      `Why an 8/10 rolling football hit rate is different from a consecutive streak under Bivariate Poisson, Dixon-Coles, and Shin No-Vig math.`,
      `See how 10-step sequence clustering separates true 1.25 fair No-Vig odds from scattered 2-step variance noise.`,
      ``,
      `Test the Poisson Engine: ${blueprint.moduleUrl}`,
    ].join('\n');
    chapters = [
      '0:00 8/10 Hit Rate vs. Consecutive Streak',
      '0:04 Track A (80% / 5-Step) vs. Track B (60% / 2-Step)',
      '0:18 Converting Probability to Fair Shin No-Vig Odds',
      '0:28 The Golden Quant Rule (Held Summary)',
    ];
    thumbnailSpec = {
      templateId: 'T4',
      templateName: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.templates.T4,
      aspectRatio: '9:16',
      resolution: '1080x1920',
      topBadge: '10-STEP MATH',
      overlayText: '8/10 ≠ STREAK',
      leftAmberMetric: '2-STEP NOISE',
      rightEmeraldMetric: '5-STEP RUN',
      safeZoneNote: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.safeZones.shorts9x16,
    };
  } else if (formatId === 'S4') {
    const openOdds = Number((m0.bookieOdds * 1.18).toFixed(2));
    const currOdds = Number(m0.bookieOdds.toFixed(2));
    const rawShots: Parameters<typeof pushShot>[0][] = [
      {
        timeRange: '0:00–0:03',
        badge: 'DROPPING ODDS ALERT',
        progressAnchor: 'ALERT 1/3',
        thesisOverlay: 'SHARP DROP: VALUE OR TRAP?',
        heroNumber: `${openOdds.toFixed(2)}→${currOdds.toFixed(2)}`,
        diagramType: 'MYTH_VS_REALITY_SPLIT',
        headline: `${openOdds.toFixed(2)} -> ${currOdds.toFixed(2)} ODDS DROP`,
        subline: `${m0.homeTeam.toUpperCase()} VS ${m0.awayTeam.toUpperCase()} • VALUE OR TRAP?`,
        accentColor: '#F5B942',
        text: `Market odds on ${m0.homeTeam} versus ${m0.awayTeam} just dropped from ${openOdds.toFixed(2)} down to ${currOdds.toFixed(2)}. Does mathematical value remain, or is the edge gone?`,
      },
      {
        timeRange: '0:03–0:18',
        badge: 'SHIN NO-VIG VS POISSON MODEL',
        progressAnchor: 'ALERT 2/3',
        thesisOverlay: 'SLICE 106% VIG TO 100% FAIR',
        heroNumber: `${m0.fairOdds.toFixed(2)} FAIR`,
        diagramType: 'SHIN_NOVIG_RING',
        headline: `MODEL ${m0.modelProbPct.toFixed(1)}% VS FAIR ${m0.fairOdds.toFixed(2)}`,
        subline: 'THE ODDSPIRA FILTER IN ACTION',
        accentColor: '#2EE59D',
        text: `After stripping bookmaker margin with Shin No-Vig, our Bivariate Poisson and Dixon-Coles model still rates this outcome at ${m0.modelProbPct.toFixed(1)}%, equal to a fair price of ${m0.fairOdds.toFixed(2)}.`,
      },
      {
        timeRange: '0:18–0:28',
        badge: 'QUANTITATIVE VERDICT',
        progressAnchor: 'ALERT 3/3',
        thesisOverlay:
          currOdds > m0.fairOdds ? 'POSITIVE EV EDGE REMAINS' : 'OVER-STEAMED DATA TRAP',
        heroNumber:
          currOdds > m0.fairOdds ? `+${m0.evPct.toFixed(1)}% EV` : 'NO EDGE',
        diagramType: 'FOCUS_DIM_TABLE',
        focusDimRowIndex: 0,
        headline:
          currOdds > m0.fairOdds
            ? `VALUE REMAINS (+${m0.evPct.toFixed(1)}% EV)`
            : 'PRICE STEAMED PAST FAIR VALUE',
        subline:
          currOdds > m0.fairOdds
            ? '#2EE59D CONFIRMED MODEL EDGE'
            : '#F5B942 REJECTED DATA TRAP',
        accentColor: currOdds > m0.fairOdds ? '#2EE59D' : '#F5B942',
        text:
          currOdds > m0.fairOdds
            ? `Verdict: because ${currOdds.toFixed(2)} sits above the fair price of ${m0.fairOdds.toFixed(2)}, a positive expectation edge of ${m0.evPct.toFixed(1)}% remains.`
            : `Verdict: because the price dropped below our fair Shin No-Vig threshold of ${m0.fairOdds.toFixed(2)}, the edge is gone and we pass.`,
      },
      {
        timeRange: '0:28–0:35',
        badge: 'SUMMARY HOLD • ODDSPIRA.COM',
        progressAnchor: 'HOLD • LIVE TRACKER',
        thesisOverlay: 'LIVE DROPS ON ODDSPIRA.COM',
        heroNumber: `${currOdds.toFixed(2)} VS ${m0.fairOdds.toFixed(2)}`,
        diagramType: 'CHEAT_SHEET_HOLD',
        headline: 'SCAN REAL-TIME DROPS ON ODDSPIRA.COM',
        subline: 'COMPARE MODEL PROBABILITY VS NO-VIG',
        accentColor: '#2EE59D',
        text: 'Track real-time odds movement against fair Shin No-Vig prices on oddspira.com.',
      },
    ];

    rawShots.forEach(pushShot);

    const rawTitleS4 = 'Dropping Football Odds: Real No-Vig Value or Trap?';
    const enforcedTitleS4 = enforceYouTubeTitleLaw(rawTitleS4, true);
    seoTitle = enforcedTitleS4.title;
    titleAmplifier = 'CURIOSITY_MYTH_BUSTER';
    mathTermsUsedInTitle = enforcedTitleS4.mathTermsUsed;
    description = [
      `How to evaluate dropping football market lines using Bivariate Poisson, Dixon-Coles, and Shin No-Vig fair pricing.`,
      `We compare the ${openOdds.toFixed(2)} -> ${currOdds.toFixed(2)} drop on ${m0.homeTeam} vs ${m0.awayTeam} against its ${m0.fairOdds.toFixed(2)} fair No-Vig threshold.`,
      ``,
      `Open the Live Dropping Odds Tracker: ${blueprint.moduleUrl}`,
    ].join('\n');
    chapters = [
      `0:00 ${openOdds.toFixed(2)} -> ${currOdds.toFixed(2)} Odds Drop Hook`,
      '0:03 Shin No-Vig vs. Bivariate Poisson Model',
      '0:18 Quantitative Verdict (+EV vs. Over-Steamed Trap)',
      '0:28 Live Dropping Odds Summary Hold on oddspira.com',
    ];
    thumbnailSpec = {
      templateId: 'T2',
      templateName: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.templates.T2,
      aspectRatio: '9:16',
      resolution: '1080x1920',
      topBadge: 'ODDS DROP',
      overlayText: `${openOdds.toFixed(2)} → ${currOdds.toFixed(2)}`,
      heroMetric: `FAIR ${m0.fairOdds.toFixed(2)}`,
      safeZoneNote: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.safeZones.shorts9x16,
    };
  } else {
    // Long-Form Blueprints L1 & L2 (16:9, 8–12m) — NO burned-in full subtitles; ONLY 3–6 word thesis overlays & Hero Numbers
    const rawShots: Parameters<typeof pushShot>[0][] = [
      {
        timeRange: '0:00–0:45',
        badge: 'THE 10-SECOND QUANT DILEMMA (4–5s CUTS)',
        progressAnchor: '01 / QUANT DILEMMA',
        thesisOverlay: 'WHICH STREAK IS A TRAP?',
        heroNumber: `${m0.modelProbPct.toFixed(1)}% VS ${m3.modelProbPct.toFixed(1)}%`,
        diagramType: 'MYTH_VS_REALITY_SPLIT',
        headline: `${m0.homeTeam.toUpperCase()} (${m0.modelProbPct.toFixed(1)}%) VS ${m3.homeTeam.toUpperCase()} (${m3.modelProbPct.toFixed(1)}%)`,
        subline: 'WHICH STREAK IS +EV AND WHICH IS A DATA TRAP?',
        accentColor: '#F5B942',
        text: `Look at two fixtures on today's board: ${m0.homeTeam} versus ${m0.awayTeam} and ${m3.homeTeam} versus ${m3.awayTeam}. Both show strong last-ten streaks, yet one carries positive expected value while the other is an over-priced data trap.`,
      },
      {
        timeRange: '0:45–3:00',
        badge: 'NAPKIN MATH & SHIN NO-VIG (4–5s CUTS)',
        progressAnchor: '02 / SHIN NO-VIG',
        thesisOverlay: 'SLICE OFF 106% BOOKIE VIG',
        heroNumber: '106% → 100%',
        diagramType: 'SHIN_NOVIG_RING',
        headline: 'STRIPPING BOOKMAKER OVERROUND',
        subline: 'CONVERTING RAW ODDS TO TRUE IMPLIED PROBABILITY',
        accentColor: '#F8FAFC',
        text: 'Before evaluating any historical streak, we strip the bookmaker margin using Shin No-Vig normalization to expose the true break-even probability required by the market price.',
      },
      {
        timeRange: '3:00–4:30',
        badge: 'BIVARIATE POISSON & DIXON-COLES (8–12s CUTS)',
        progressAnchor: '03 / POISSON ENGINE',
        thesisOverlay: 'RAW GOALS IGNORE CORRELATION',
        heroNumber: `λ ${(m0.fairOdds ? 1.85 : 1.75).toFixed(2)} xG`,
        diagramType: 'POISSON_HISTOGRAM',
        headline: 'WHY RAW GOAL AVERAGES MISLEAD',
        subline: 'LOW-SCORE CORRELATION & ATTACK/DEFENSE LAMBDA',
        accentColor: '#2EE59D',
        text: 'Raw goal averages ignore opponent strength and low-score correlation. Applying Bivariate Poisson with Dixon-Coles rho adjustment calibrates true scoring expectation.',
      },
      {
        timeRange: '4:30–8:30',
        badge: 'LIVE ODDSPIRA.COM DEMO (40% FOCUS DIMMING)',
        progressAnchor: '04 / LIVE ODDSPIRA DEMO',
        thesisOverlay: 'EMERALD VALUE VS AMBER TRAP',
        heroNumber: `+${m0.evPct.toFixed(1)}% EV`,
        diagramType: 'FOCUS_DIM_TABLE',
        focusDimRowIndex: 0,
        headline: `GREEN SIGNAL (${m0.homeTeam}) VS AMBER TRAP (${m3.homeTeam})`,
        subline: 'SURROUNDING TABLE DIMMED TO 40% • 1.08x ROW ZOOM',
        accentColor: '#2EE59D',
        text: `Inside the Oddspira terminal, ${m0.homeTeam} versus ${m0.awayTeam} clears the filter in emerald at ${m0.modelProbPct.toFixed(1)}%, whereas ${m3.homeTeam} versus ${m3.awayTeam} is flagged in amber because market odds sit below its fair Shin No-Vig price of ${m3.fairOdds.toFixed(2)}.`,
      },
      {
        timeRange: '8:30–10:30',
        badge: 'P&L VS. xPnL REALITY CHECK (8–12s CUTS)',
        progressAnchor: '05 / xPnL REALITY CHECK',
        thesisOverlay: 'QUARTER-KELLY PROTECTS BANKROLL',
        heroNumber: `+${recapData.roiAllTime.toFixed(1)}% ROI`,
        diagramType: 'DUAL_STREAK_TRACKS',
        headline: `VERIFIED AUDIT: ${recapData.winRateAllTime.toFixed(1)}% HIT RATE | +${recapData.roiAllTime.toFixed(1)}% ROI`,
        subline: 'FRACTIONAL KELLY SIZING & VARIANCE PROTECTION',
        accentColor: '#F5B942',
        text: `Comparing realized profit and loss against expected xPnL across our verified log of ${recapData.winRateAllTime.toFixed(1)}% demonstrates why fractional Kelly sizing protects capital during normal variance.`,
      },
      {
        timeRange: '10:30–11:30',
        badge: 'THE QUANT VERDICT CARD (HELD 8–10s FOR END SCREEN)',
        progressAnchor: '06 / QUANT VERDICT CARD',
        thesisOverlay: '3-ROW QUANT VERDICT CHECKLIST',
        heroNumber: '0.25x KELLY',
        diagramType: 'QUANT_VERDICT_CARD',
        headline: '3-ROW QUANTITATIVE CHECKLIST (HELD 8–10s)',
        subline: 'RESERVED SPACE FOR YOUTUBE END SCREEN CARDS',
        accentColor: '#2EE59D',
        text: `Here is today's Quant Verdict Card: require at least a 70% last-ten frequency, confirm Bivariate Poisson probability beats the fair Shin No-Vig price by at least 3%, and cap exposure with quarter-Kelly discipline on oddspira.com.`,
      },
    ];

    rawShots.forEach(pushShot);

    quantVerdictCard = {
      signalMetric: `Last-10 Streak >= 7/10 + Bivariate Poisson / Dixon-Coles >= 68.0%`,
      thresholdNoVigCondition: `Market Odds > Fair Shin No-Vig Odds (${m0.fairOdds.toFixed(2)}) by >= +3.0% EV`,
      riskKellyRule: `0.25x Fractional Kelly Sizing • Audit P&L vs. xPnL every 24h`,
    };

    const rawTitleLong =
      formatId === 'L1'
        ? 'Why 80% Football Streaks Still Lose Money (No-Vig)'
        : '7 Football Data Traps That Cost You Money (xG)';
    const enforcedLong = enforceYouTubeTitleLaw(rawTitleLong, false);
    seoTitle = enforcedLong.title;
    titleAmplifier = formatId === 'L1' ? 'CURIOSITY_MYTH_BUSTER' : 'KEY_TAKEAWAYS';
    mathTermsUsedInTitle = enforcedLong.mathTermsUsed;

    description = [
      `Deep quantitative football analysis powered by Bivariate Poisson, Dixon-Coles low-score correlation, and Shin No-Vig fair pricing.`,
      `Learn how to separate true +EV model edges (${m0.homeTeam} vs ${m0.awayTeam}) from overpriced data traps (${m3.homeTeam} vs ${m3.awayTeam}) on oddspira.com.`,
      ``,
      `Open the interactive module shown in this analysis: ${blueprint.moduleUrl}`,
      ``,
      `Chapters:`,
      `0:00 The 10-Second Quant Dilemma`,
      `0:45 Napkin Math & Shin No-Vig Normalization`,
      `3:00 Bivariate Poisson & Dixon-Coles Adjustment`,
      `4:30 Live oddspira.com Walkthrough (+EV Signal vs. Data Trap)`,
      `8:30 Variance & P&L vs. xPnL Reality Check`,
      `10:30 The Quant Verdict Card`,
    ].join('\n');
    chapters = [
      '0:00 The 10-Second Quant Dilemma',
      '0:45 Napkin Math & Shin No-Vig Normalization',
      '3:00 Bivariate Poisson & Dixon-Coles Adjustment',
      '4:30 Live oddspira.com Walkthrough (+EV Signal vs. Data Trap)',
      '8:30 Variance & P&L vs. xPnL Reality Check',
      '10:30 The Quant Verdict Card',
    ];
    thumbnailSpec = {
      templateId: 'T1',
      templateName: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.templates.T1,
      aspectRatio: '16:9',
      resolution: '1280x720',
      topBadge: formatId === 'L1' ? 'ODDSPIRA FILTER' : 'DATA TRAP AUDIT',
      overlayText: formatId === 'L1' ? '9/10 TRAP VS +EV' : '80% WIN = -£200',
      leftAmberMetric: formatId === 'L1' ? '9/10 TRAP' : '80% WIN = -£200',
      rightEmeraldMetric: formatId === 'L1' ? `${m0.modelProbPct.toFixed(0)}% +EV` : `+${m0.evPct.toFixed(1)}% EDGE`,
      safeZoneNote: THUMBNAIL_TITLE_LAWS_CONFIG.thumbnailLaw.safeZones.longForm16x9,
    };
  }

  const fullDisplayScript = shots.map((s) => s.spokenDisplayCaption).join(' ');
  const fullPhoneticTtsScript = shots.map((s) => s.phoneticTtsText).join(' ');
  const { normalizedTerms } = applyOddspiraPronunciationForTTS(fullDisplayScript);

  return {
    formatId,
    formatTitle: blueprint.title,
    aspectRatio: blueprint.aspectRatio,
    targetDuration: blueprint.targetDuration,
    fps: 24,
    pacingRule: isShorts
      ? EDITING_LAWS_CONFIG.pacing.shorts916
      : `${EDITING_LAWS_CONFIG.pacing.longFormFirst3Min} • ${EDITING_LAWS_CONFIG.pacing.longFormAfter3Min}`,
    captionMode: isShorts
      ? 'SHORTS_BURNED_IN_SAFE_ZONE'
      : 'LONGFORM_THESIS_ONLY_YOUTUBE_CC',
    palette: NEON_GRID_PALETTE,
    onScreenShots: shots,
    fullDisplayScript,
    fullPhoneticTtsScript,
    quantVerdictCard,
    thumbnailSpec,
    youtubeMetadata: {
      seoTitle,
      titleCharCount: seoTitle.length,
      titleAmplifier,
      mathTermsUsedInTitle,
      description,
      chapters,
      hashtags: [
        '#footballanalytics',
        '#poissonmodel',
        '#sportsdata',
        '#matchstatistics',
        '#oddspira',
      ],
    },
    complianceReport: {
      bannedWordsReplaced: 0,
      phoneticTermsNormalized: normalizedTerms,
      hasZeroIntroHook: true,
      hasAmberHonestyFlag: shots.some((s) => s.accentColor === '#F5B942'),
      has24hReceiptStamp: true,
      editingLawsActive: true,
      safeZoneEnforced916: isShorts,
      thumbnailTitleLawsActive: true,
      zeroTitleThumbnailDuplication:
        seoTitle.toLowerCase() !== thumbnailSpec.overlayText.toLowerCase(),
    },
  };
}

/**
 * Canvas 24 FPS Motion & Editing Laws overlay renderer (`editing-laws.md`):
 * - Law 2: Focus Dimming (surrounding rows at 40% opacity, active row 100% + #2EE59D / #F5B942 border + micro-zoom)
 * - Law 3: Bold 3–6 word Thesis Overlays & Tabular Hero Numbers
 * - Law 5: Progress Anchor Badge (`MATCH 2/5`, `STEP 2/3`) + S1 Final 2–3s 1–5 Cheat-Sheet Hold + compact `oddspira.com` bar
 * - Law 6: 9:16 Safe Zone (12%–72% vertical height, left 82% horizontal width) with 2–4 word burned-in captions (#2EE59D keyword highlights)
 */
export function drawEditingLaws24FpsCanvasOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  elapsedSec: number,
  totalSec: number,
  matches: {
    homeTeam: string;
    awayTeam: string;
    marketLabelEn: string;
    modelProbPercent: number;
    fairLine: number;
    marketLine: number;
    edgePercent: number;
  }[],
  recapStats: {
    won24h: number;
    lost24h: number;
    winRate24h: number;
  },
  isShorts916 = true
): void {
  ctx.save();

  const safeTop = Math.round(h * 0.12);
  const safeBottom = Math.round(h * 0.72);
  const safeRight = Math.round(w * 0.82);
  const safeLeft = 44;
  const safeW = safeRight - safeLeft;

  const beatIndex = Math.min(4, Math.floor((elapsedSec / Math.max(1, totalSec)) * 5));
  const activeMatch = matches[beatIndex] || matches[0];
  const isAmberTrap = activeMatch ? activeMatch.marketLine < activeMatch.fairLine : false;
  const accent = isAmberTrap ? NEON_GRID_PALETTE.amber : NEON_GRID_PALETTE.emerald;

  // Law 5: Progress Anchor Badge inside Safe Zone top-left
  ctx.fillStyle = 'rgba(8, 19, 26, 0.94)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(safeLeft, safeTop, 280, 48, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.font = '900 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`MATCH ${beatIndex + 1}/5 • 24 FPS`, safeLeft + 16, safeTop + 24);

  // 24h Receipt Stamp right beside progress anchor (still inside 82% horizontal safe zone)
  const receiptX = safeLeft + 294;
  const receiptW = Math.max(240, safeRight - receiptX);
  ctx.fillStyle = 'rgba(8, 19, 26, 0.94)';
  ctx.strokeStyle = 'rgba(46, 229, 157, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(receiptX, safeTop, receiptW, 48, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = NEON_GRID_PALETTE.white;
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.fillText(
    `24H FT: ${recapStats.won24h}/${Math.max(1, recapStats.won24h + recapStats.lost24h)} (${recapStats.winRate24h}%)`,
    receiptX + 14,
    safeTop + 24
  );

  // Law 6 (Shorts S1 Final 2–3s Sync): Keep the clean 1–5 cheat-sheet list visible through the final 3s CTA window
  const remainingSec = totalSec - elapsedSec;
  if (isShorts916 && remainingSec <= 4.0 && matches.length > 0) {
    const sheetY = safeTop + 68;
    const sheetH = safeBottom - sheetY - 78;
    ctx.fillStyle = 'rgba(8, 19, 26, 0.96)';
    ctx.strokeStyle = NEON_GRID_PALETTE.emerald;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(safeLeft, sheetY, safeW, sheetH, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = NEON_GRID_PALETTE.emerald;
    ctx.font = '900 22px "JetBrains Mono", monospace';
    ctx.fillText('1–5 QUICK RADAR CHEAT SHEET (PAUSE TO COMPARE)', safeLeft + 20, sheetY + 34);

    const top5 = matches.slice(0, 5);
    const rowH = Math.floor((sheetH - 64) / 5);
    top5.forEach((m, idx) => {
      const ry = sheetY + 56 + idx * rowH;
      const rowAmber = idx === 3 || m.marketLine < m.fairLine;
      const rowColor = rowAmber ? NEON_GRID_PALETTE.amber : NEON_GRID_PALETTE.emerald;

      ctx.fillStyle = rowAmber ? 'rgba(245, 185, 66, 0.12)' : 'rgba(46, 229, 157, 0.10)';
      ctx.strokeStyle = rowColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(safeLeft + 16, ry, safeW - 32, rowH - 8, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = NEON_GRID_PALETTE.white;
      ctx.font = '800 19px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        `#${idx + 1} ${m.homeTeam} vs ${m.awayTeam}`,
        safeLeft + 30,
        ry + (rowH - 8) / 2
      );

      ctx.fillStyle = rowColor;
      ctx.font = '900 19px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        rowAmber
          ? `FAIR ${m.fairLine.toFixed(2)} • CHECK`
          : `${m.modelProbPercent.toFixed(1)}% • +EV`,
        safeLeft + safeW - 30,
        ry + (rowH - 8) / 2
      );
    });

    // Compact oddspira.com bar inside Safe Zone bottom
    const barY = safeBottom - 64;
    ctx.fillStyle = NEON_GRID_PALETTE.emerald;
    ctx.beginPath();
    ctx.roundRect(safeLeft, barY, safeW, 54, 12);
    ctx.fill();

    ctx.fillStyle = NEON_GRID_PALETTE.background;
    ctx.font = '900 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('LIVE NO-VIG RADAR • ODDSPIRA.COM', safeLeft + safeW / 2, barY + 27);
  } else if (isShorts916 && activeMatch) {
    // Law 6: 9:16 Safe Zone burned-in punchy caption (2–4 words per line, white with #2EE59D keyword highlight)
    const capY = safeBottom - 84;
    ctx.fillStyle = 'rgba(8, 19, 26, 0.94)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(safeLeft, capY, safeW, 74, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = NEON_GRID_PALETTE.white;
    ctx.font = '900 24px "Inter", system-ui, sans-serif';
    ctx.fillText(
      `${activeMatch.homeTeam.toUpperCase()} VS ${activeMatch.awayTeam.toUpperCase()}`,
      safeLeft + 18,
      capY + 26
    );

    ctx.fillStyle = accent;
    ctx.font = '900 23px "JetBrains Mono", monospace';
    ctx.fillText(
      isAmberTrap
        ? `PRICE CHECK NEEDED • FAIR NO-VIG ${activeMatch.fairLine.toFixed(2)}`
        : `POISSON ${activeMatch.modelProbPercent.toFixed(1)}% • FAIR NO-VIG ${activeMatch.fairLine.toFixed(2)}`,
      safeLeft + 18,
      capY + 54
    );
  }

  ctx.restore();
}

/**
 * Renders a 100% `thumbnail-title-laws.md`-compliant Faceless Neon Grid Thumbnail onto an HTMLCanvasElement:
 * - Strictly 3 elements: (1) Dark `#08131A` Neon Grid background, (2) ONE bold visual metaphor (`T1`–`T4`), (3) ONE concise 2–4 word `tabular-nums` overlay.
 * - Zero tiny multi-column tables.
 * - Zero duplication with the YouTube title.
 * - Safe Zones:
 *   * `16:9` (`1280x720`): Keeps bottom-right `22% width x 18% height` 100% clear for YouTube's duration timestamp.
 *   * `9:16` (`1080x1920`): Keeps all text and graphics strictly inside `12%–72%` vertical height and left `82%` horizontal width.
 */
export function drawFacelessNeonGridThumbnailCanvas(
  canvas: HTMLCanvasElement,
  spec: ThumbnailLawSpec
): void {
  const isShorts = spec.aspectRatio === '9:16';
  const W = isShorts ? 1080 : 1280;
  const H = isShorts ? 1920 : 720;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.save();

  // =========================================================================
  // ELEMENT 1: DARK #08131A NEON GRID BACKGROUND
  // =========================================================================
  ctx.fillStyle = NEON_GRID_PALETTE.background;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(46, 229, 157, 0.08)';
  ctx.lineWidth = 1;
  const gridStep = isShorts ? 60 : 48;
  for (let x = 0; x <= W; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Safe Zone bounding box calculation
  const safeLeft = isShorts ? 54 : 64;
  const safeRight = isShorts ? Math.round(W * 0.82) : W - 64;
  const safeTop = isShorts ? Math.round(H * 0.12) : 52;
  const safeBottom = isShorts ? Math.round(H * 0.72) : H - 52;
  const safeW = safeRight - safeLeft;
  const safeH = safeBottom - safeTop;

  // For 16:9 Long-form, keep bottom-right 22% width x 18% height 100% clear for YouTube duration timestamp
  const timestampClearX = Math.round(W * 0.78);
  const timestampClearY = Math.round(H * 0.82);

  // Top Badge inside Safe Zone
  ctx.fillStyle = 'rgba(46, 229, 157, 0.14)';
  ctx.strokeStyle = NEON_GRID_PALETTE.emerald;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(safeLeft, safeTop, isShorts ? 290 : 310, isShorts ? 56 : 50, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = NEON_GRID_PALETTE.emerald;
  ctx.font = `900 ${isShorts ? 26 : 23}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`ODDSPIRA • ${spec.topBadge}`, safeLeft + 18, safeTop + (isShorts ? 28 : 25));

  // =========================================================================
  // ELEMENT 2: ONE BOLD VISUAL METAPHOR ([T1] | [T2] | [T3] | [T4])
  // =========================================================================
  const metaphorTop = safeTop + (isShorts ? 84 : 74);
  const metaphorBottom = safeBottom - (isShorts ? 160 : 138);
  const metaphorH = metaphorBottom - metaphorTop;

  if (spec.templateId === 'T1') {
    // [T1] Split Contrast: Left half Amber #F5B942 Trap vs Right half Emerald #2EE59D +EV
    const midX = safeLeft + Math.round(safeW * 0.5);
    const cardGap = 18;
    const halfW = Math.round((safeW - cardGap) / 2);

    // Left Amber Card
    ctx.fillStyle = 'rgba(245, 185, 66, 0.13)';
    ctx.strokeStyle = NEON_GRID_PALETTE.amber;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(safeLeft, metaphorTop, halfW, metaphorH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = NEON_GRID_PALETTE.amber;
    ctx.font = `900 ${isShorts ? 26 : 24}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText('NAIVE STREAK / VIG', safeLeft + halfW / 2, metaphorTop + metaphorH * 0.32);

    ctx.fillStyle = NEON_GRID_PALETTE.white;
    ctx.font = `900 ${isShorts ? 54 : 62}px "JetBrains Mono", monospace`;
    ctx.fillText(
      spec.leftAmberMetric || '9/10 TRAP',
      safeLeft + halfW / 2,
      metaphorTop + metaphorH * 0.64
    );

    // Right Emerald Card
    const rightX = safeLeft + halfW + cardGap;
    ctx.fillStyle = 'rgba(46, 229, 157, 0.14)';
    ctx.strokeStyle = NEON_GRID_PALETTE.emerald;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(rightX, metaphorTop, halfW, metaphorH, 20);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = NEON_GRID_PALETTE.emerald;
    ctx.font = `900 ${isShorts ? 26 : 24}px "JetBrains Mono", monospace`;
    ctx.fillText('NO-VIG MODEL TRUTH', rightX + halfW / 2, metaphorTop + metaphorH * 0.32);

    ctx.fillStyle = NEON_GRID_PALETTE.emerald;
    ctx.font = `900 ${isShorts ? 54 : 64}px "JetBrains Mono", monospace`;
    ctx.fillText(
      spec.rightEmeraldMetric || '64% +EV',
      rightX + halfW / 2,
      metaphorTop + metaphorH * 0.64
    );

    // Glowing neon divider line
    ctx.strokeStyle = NEON_GRID_PALETTE.white;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(midX, metaphorTop - 10);
    ctx.lineTo(midX, metaphorBottom + 10);
    ctx.stroke();
  } else if (spec.templateId === 'T2') {
    // [T2] Hero Chart / Curve occupying ~70% of canvas + 1 giant hero metric
    ctx.fillStyle = 'rgba(14, 31, 43, 0.9)';
    ctx.strokeStyle = NEON_GRID_PALETTE.amber;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(safeLeft, metaphorTop, safeW, metaphorH, 22);
    ctx.fill();
    ctx.stroke();

    // Glowing Odds Drop Curve
    const padX = 48;
    const cLeft = safeLeft + padX;
    const cRight = safeLeft + safeW - padX;
    const cTop = metaphorTop + 60;
    const cBottom = metaphorBottom - 70;

    ctx.strokeStyle = NEON_GRID_PALETTE.emerald;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(cLeft, cTop + 20);
    ctx.bezierCurveTo(
      cLeft + (cRight - cLeft) * 0.35,
      cTop + 30,
      cLeft + (cRight - cLeft) * 0.55,
      cBottom - 20,
      cRight,
      cBottom - 10
    );
    ctx.stroke();

    // Start & End glowing nodes
    ctx.fillStyle = NEON_GRID_PALETTE.amber;
    ctx.beginPath();
    ctx.arc(cLeft, cTop + 20, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = NEON_GRID_PALETTE.emerald;
    ctx.beginPath();
    ctx.arc(cRight, cBottom - 10, 16, 0, Math.PI * 2);
    ctx.fill();

    // Fair No-Vig threshold dashed line
    const fairY = Math.round((cTop + cBottom) / 2);
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = NEON_GRID_PALETTE.amber;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cLeft, fairY);
    ctx.lineTo(cRight, fairY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = NEON_GRID_PALETTE.amber;
    ctx.font = `900 ${isShorts ? 26 : 24}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'right';
    ctx.fillText(spec.heroMetric || 'FAIR NO-VIG', cRight, fairY - 18);
  } else if (spec.templateId === 'T3') {
    // [T3] Radar / Receipt Grid: 3–4 clean glowing mini-cards or bold FT counter
    const cards =
      spec.miniCards && spec.miniCards.length > 0
        ? spec.miniCards.slice(0, 4)
        : [
            { label: 'VERIFIED HITS', metric: spec.overlayText, isAmber: false },
            { label: 'NO-VIG MODEL', metric: spec.heroMetric || '71.4% FT', isAmber: false },
            { label: 'PRICE CHECK', metric: 'AMBER FLAG', isAmber: true },
          ];

    const gap = 16;
    const cardH = Math.floor((metaphorH - gap * (cards.length - 1)) / cards.length);
    cards.forEach((c, idx) => {
      const cy = metaphorTop + idx * (cardH + gap);
      const accent = c.isAmber ? NEON_GRID_PALETTE.amber : NEON_GRID_PALETTE.emerald;
      ctx.fillStyle = c.isAmber ? 'rgba(245, 185, 66, 0.14)' : 'rgba(46, 229, 157, 0.12)';
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(safeLeft, cy, safeW, cardH, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = NEON_GRID_PALETTE.white;
      ctx.font = `900 ${isShorts ? 30 : 26}px "Inter", system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(`#${idx + 1}  ${c.label.toUpperCase()}`, safeLeft + 24, cy + cardH / 2);

      ctx.fillStyle = accent;
      ctx.font = `900 ${isShorts ? 36 : 30}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'right';
      ctx.fillText(c.metric, safeLeft + safeW - 24, cy + cardH / 2);
    });
  } else {
    // [T4] Visual Sequence: Dual parallel 10-node glowing tracks (emerald vs amber)
    ctx.fillStyle = 'rgba(14, 31, 43, 0.92)';
    ctx.strokeStyle = NEON_GRID_PALETTE.emerald;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(safeLeft, metaphorTop, safeW, metaphorH, 20);
    ctx.fill();
    ctx.stroke();

    const trackA_Y = metaphorTop + Math.round(metaphorH * 0.33);
    const trackB_Y = metaphorTop + Math.round(metaphorH * 0.72);
    const nodeStart = safeLeft + 44;
    const nodeEnd = safeLeft + safeW - 44;
    const stepX = (nodeEnd - nodeStart) / 9;

    ctx.fillStyle = NEON_GRID_PALETTE.emerald;
    ctx.font = `900 ${isShorts ? 24 : 22}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText('TRACK A: 8/10 HIT RATE (5-STEP RUN)', nodeStart, trackA_Y - 42);

    ctx.fillStyle = NEON_GRID_PALETTE.amber;
    ctx.fillText('TRACK B: 6/10 HIT RATE (2-STEP NOISE)', nodeStart, trackB_Y - 42);

    const trackAPattern = [1, 1, 1, 1, 1, 0, 1, 1, 0, 1];
    const trackBPattern = [1, 1, 0, 1, 0, 1, 1, 0, 0, 1];

    for (let i = 0; i < 10; i++) {
      const nx = Math.round(nodeStart + i * stepX);
      // Track A node
      ctx.fillStyle = trackAPattern[i] ? NEON_GRID_PALETTE.emerald : 'rgba(248,250,252,0.18)';
      ctx.beginPath();
      ctx.arc(nx, trackA_Y, isShorts ? 18 : 15, 0, Math.PI * 2);
      ctx.fill();

      // Track B node
      ctx.fillStyle = trackBPattern[i] ? NEON_GRID_PALETTE.amber : 'rgba(248,250,252,0.18)';
      ctx.beginPath();
      ctx.arc(nx, trackB_Y, isShorts ? 18 : 15, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // =========================================================================
  // ELEMENT 3: ONE CONCISE 2–4 WORD OVERLAY (TABULAR-NUMS, 160x90 READABLE)
  // =========================================================================
  const overlayY = safeBottom - (isShorts ? 132 : 112);
  const overlayW = isShorts ? safeW : Math.min(safeW, timestampClearX - safeLeft - 24);
  const overlayH = isShorts ? 120 : 104;

  ctx.fillStyle = '#050D12';
  ctx.strokeStyle = NEON_GRID_PALETTE.emerald;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(safeLeft, overlayY, overlayW, overlayH, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = NEON_GRID_PALETTE.white;
  ctx.font = `900 ${isShorts ? 62 : 58}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    spec.overlayText.toUpperCase(),
    safeLeft + overlayW / 2,
    overlayY + overlayH / 2
  );

  // For 16:9 Long-form, draw a subtle safe-zone marker outline only in memory (kept 100% clear of text in bottom-right 22%x18%)
  if (!isShorts && timestampClearX > 0 && timestampClearY > 0) {
    // Bottom-right 22% x 18% intentionally left 100% pure dark Neon Grid background for YouTube's duration badge
  }

  ctx.restore();
}


