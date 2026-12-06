import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = '/app/applet';
const SRC_SCREENSHOT = path.join(WORKSPACE, 'public/assets/aistudio/image_e594afc2.png');
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/oddspira_28s_build';

fs.mkdirSync(TMP_DIR, { recursive: true });

const FONT_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const FONT_MONO = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBold.ttf';
const FONT_MONO_REG = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';

function esc(text) {
  return String(text)
    .replace(/'/g, '’')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:');
}

function dt(font, text, x, y, size, color) {
  return `drawtext=fontfile='${font}':text='${esc(text)}':expansion=none:x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}`;
}

// 1. Extract the authentic Chelsea 1-0 Liverpool scoreboard & team crests from the real capture
// and remove the Bulgarian "Кръг 14" label in favor of clean English "• Round 14"
function buildAuthenticMatchHeader() {
  const headerOut = path.join(TMP_DIR, 'auth_match_header_960x212.png');
  const filters = [
    'crop=1120:248:104:288',
    'drawbox=x=606:y=18:w=110:h=34:color=#0b111a@1.0:t=fill',
    dt(FONT_BOLD, '• Round 14', 612, 28, 15, '#94a3b8'),
    'scale=960:212:flags=lanczos'
  ];
  execFileSync('ffmpeg', ['-y', '-i', SRC_SCREENSHOT, '-vf', filters.join(','), headerOut]);
  return headerOut;
}

// 2. Build Stage 1 (1032x1140 padded to 1160x1282 -> scaled 2x to 2320x2564 for 1:1 aspect-preserving zoompan)
// Focused on 3 Large High-Contrast Numbers: Market 1.61 (62.1%) vs Model 65.8% (1.52) -> +5.7% Gap
function buildStage1PricingComparison(headerPath) {
  const stageOut = path.join(TMP_DIR, 'stage1_pricing_2320x2564.png');

  const drawCommands = [
    // Subtle outer border around the authentic match header
    'drawbox=x=32:y=22:w=968:h=220:color=#1e3148@0.9:t=2',

    // Section Divider Pill
    'drawbox=x=32:y=260:w=968:h=48:color=#091523@1.0:t=fill',
    'drawbox=x=32:y=260:w=968:h=48:color=#1e3450@1.0:t=2',
    dt(FONT_MONO, 'MARKET PRICING VS. NO-VIG POISSON MODEL (1X2)', '(w-text_w)/2', 274, 19, '#38bdf8'),

    // Focused Card 1 (Left): Market Price 1.61 / 62.1% Implied
    'drawbox=x=32:y=326:w=470:h=365:color=#0a1422@1.0:t=fill',
    'drawbox=x=32:y=326:w=470:h=365:color=#38bdf8@0.85:t=3',
    'drawbox=x=32:y=326:w=470:h=54:color=#0e1e33@1.0:t=fill',
    dt(FONT_MONO, 'RAW MARKET PRICE (1)', 64, 343, 21, '#38bdf8'),
    dt(FONT_MONO, '1.61', 64, 412, 86, '#ffffff'),
    dt(FONT_BOLD, 'Implied Prob:  62.1%', 64, 534, 27, '#38bdf8'),
    'drawbox=x=64:y=584:w=406:h=2:color=#1e3148@1.0:t=fill',
    dt(FONT_MONO_REG, '1X2:  1.61  |  3.60  |  6.00', 64, 606, 19, '#94a3b8'),
    dt(FONT_MONO_REG, 'Includes 5.6% Market Margin', 64, 642, 18, '#64748b'),

    // Focused Card 2 (Right): No-Vig Fair Probability 65.8% / Fair 1.52
    'drawbox=x=530:y=326:w=470:h=365:color=#071e16@1.0:t=fill',
    'drawbox=x=530:y=326:w=470:h=365:color=#43f08a@0.95:t=3',
    'drawbox=x=530:y=326:w=470:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'NO-VIG MODEL PROB (1)', 562, 343, 21, '#43f08a'),
    dt(FONT_MONO, '65.8%', 562, 412, 86, '#43f08a'),
    dt(FONT_BOLD, 'Fair No-Vig Price:  1.52', 562, 534, 27, '#ffffff'),
    'drawbox=x=562:y=584:w=406:h=2:color=#174432@1.0:t=fill',
    dt(FONT_MONO_REG, 'Fair: 65.8% | 20.4% | 13.8%', 562, 606, 19, '#a7f3d0'),
    dt(FONT_MONO_REG, 'Margin Stripped • True Odds', 562, 642, 18, '#43f08a'),

    // Focused Card 3 (Bottom Hero Card): +5.7% Model Probability Gap & Visual Comparison Bars
    'drawbox=x=32:y=715:w=968:h=396:color=#081b15@1.0:t=fill',
    'drawbox=x=32:y=715:w=968:h=396:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=715:w=968:h=58:color=#0c2a1f@1.0:t=fill',
    dt(FONT_MONO, 'MODEL VS. MARKET PROBABILITY DIVERGENCE', 64, 734, 21, '#43f08a'),
    dt(FONT_MONO, 'CHELSEA (1)', 780, 734, 21, '#ffffff'),

    // Giant +5.7% Badge on Left of Card 3
    'drawbox=x=60:y=802:w=355:h=168:color=#05140f@1.0:t=fill',
    'drawbox=x=60:y=802:w=355:h=168:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, '+5.7%', 88, 822, 74, '#43f08a'),
    dt(FONT_BOLD, 'PROBABILITY GAP', 88, 918, 22, '#ffffff'),

    // Visual Probability Comparison Bars on Right of Card 3
    dt(FONT_BOLD, 'Market Implied (1.61)', 448, 808, 21, '#94a3b8'),
    dt(FONT_MONO, '62.1%', 865, 806, 24, '#38bdf8'),
    'drawbox=x=448:y=844:w=516:h=28:color=#0f1b2b@1.0:t=fill',
    'drawbox=x=448:y=844:w=375:h=28:color=#38bdf8@0.95:t=fill',

    dt(FONT_BOLD, 'Poisson Model (Fair 1.52)', 448, 896, 21, '#ffffff'),
    dt(FONT_MONO, '65.8%', 865, 894, 24, '#43f08a'),
    'drawbox=x=448:y=932:w=516:h=28:color=#0f1b2b@1.0:t=fill',
    'drawbox=x=448:y=932:w=448:h=28:color=#43f08a@1.0:t=fill',

    // Bottom Strip inside Card 3
    'drawbox=x=60:y=1004:w=912:h=76:color=#0a1420@1.0:t=fill',
    'drawbox=x=60:y=1004:w=912:h=76:color=#1e3148@1.0:t=1',
    dt(FONT_MONO, '62.1% IMPLIED   →   65.8% MODEL   =   +5.7% DIVERGENCE', '(w-text_w)/2', 1030, 23, '#ffffff')
  ];

  const filterComplex = [
    `color=c=#060b13:s=1032x1140:d=1[bg]`,
    `[bg][0:v]overlay=36:26[st]`,
    `[st]${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    headerPath,
    '-filter_complex',
    filterComplex,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut
  ]);
  return stageOut;
}

// 3. Build Stage 2 (1032x1140 padded -> 2320x2564): Expected Goals (λ₁ 1.99 vs λ₂ 0.71) & Lineup Impact Weights
function buildStage2ExpectedGoalsAndLineup(headerPath) {
  const stageOut = path.join(TMP_DIR, 'stage2_xg_lineup_2320x2564.png');

  const drawCommands = [
    'drawbox=x=32:y=22:w=968:h=220:color=#1e3148@0.9:t=2',

    // Section Divider Pill
    'drawbox=x=32:y=260:w=968:h=48:color=#081f17@1.0:t=fill',
    'drawbox=x=32:y=260:w=968:h=48:color=#43f08a@0.75:t=2',
    dt(FONT_MONO, 'EXPECTED GOALS (POISSON λ) & LINEUP IMPACT WEIGHTS', '(w-text_w)/2', 274, 19, '#43f08a'),

    // Focused Card 1 (Left): Chelsea Expected Goals λ₁ = 1.99
    'drawbox=x=32:y=326:w=470:h=340:color=#071e16@1.0:t=fill',
    'drawbox=x=32:y=326:w=470:h=340:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=326:w=470:h=52:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'CHELSEA EXPECTED GOALS', 60, 342, 20, '#43f08a'),
    dt(FONT_MONO, '1.99 λ₁', 60, 408, 82, '#ffffff'),
    dt(FONT_BOLD, 'Home Attack Rate (xG)', 60, 524, 25, '#43f08a'),
    'drawbox=x=60:y=572:w=412:h=22:color=#0d1a2a@1.0:t=fill',
    'drawbox=x=60:y=572:w=318:h=22:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO_REG, 'Goal Differential: +1.28 λ Advantage', 60, 612, 18, '#a7f3d0'),

    // Focused Card 2 (Right): Liverpool Expected Goals λ₂ = 0.71
    'drawbox=x=530:y=326:w=470:h=340:color=#0a1422@1.0:t=fill',
    'drawbox=x=530:y=326:w=470:h=340:color=#38bdf8@0.85:t=3',
    'drawbox=x=530:y=326:w=470:h=52:color=#0e1e33@1.0:t=fill',
    dt(FONT_MONO, 'LIVERPOOL EXPECTED GOALS', 558, 342, 20, '#38bdf8'),
    dt(FONT_MONO, '0.71 λ₂', 558, 408, 82, '#38bdf8'),
    dt(FONT_BOLD, 'Away Attack Rate (xG)', 558, 524, 25, '#cbd5e1'),
    'drawbox=x=558:y=572:w=412:h=22:color=#0d1a2a@1.0:t=fill',
    'drawbox=x=558:y=572:w=118:h=22:color=#38bdf8@0.95:t=fill',
    dt(FONT_MONO_REG, 'Clean Sheet Prob (Chelsea): 49.2%', 558, 612, 18, '#94a3b8'),

    // Focused Card 3 (Bottom): Lineup Impact & Key Squad Absence Modifiers (-0.18 λ, -0.14 λ, -0.10 λ)
    'drawbox=x=32:y=690:w=968:h=422:color=#0a121d@1.0:t=fill',
    'drawbox=x=32:y=690:w=968:h=422:color=#38bdf8@0.85:t=3',
    'drawbox=x=32:y=690:w=968:h=56:color=#0e1b2c@1.0:t=fill',
    dt(FONT_MONO, 'LINEUP IMPACT  •  DYNAMIC λ ABSENCE WEIGHTS', 60, 708, 21, '#ffffff'),
    'drawbox=x=706:y=701:w=266:h=34:color=#09281d@1.0:t=fill',
    'drawbox=x=706:y=701:w=266:h=34:color=#43f08a@0.9:t=1',
    dt(FONT_MONO, 'FULL STARTING XI', 734, 710, 17, '#43f08a'),

    // 3 Large High-Contrast Player Impact Cards (from the real capture: Anselmino -0.18λ, Hato -0.14λ, R. James -0.10λ)
    'drawbox=x=58:y=772:w=286:h=178:color=#0d1726@1.0:t=fill',
    'drawbox=x=58:y=772:w=286:h=178:color=#f59e0b@0.85:t=2',
    dt(FONT_BOLD, 'A. Anselmino', 82, 796, 23, '#ffffff'),
    dt(FONT_MONO_REG, 'Chelsea • Sidelined', 82, 830, 16, '#94a3b8'),
    'drawbox=x=82:y=868:w=238:h=58:color=#1c160c@1.0:t=fill',
    'drawbox=x=82:y=868:w=238:h=58:color=#f59e0b@0.9:t=2',
    dt(FONT_MONO, '-0.18 λ', 124, 882, 34, '#fbbf24'),

    'drawbox=x=373:y=772:w=286:h=178:color=#0d1726@1.0:t=fill',
    'drawbox=x=373:y=772:w=286:h=178:color=#f59e0b@0.85:t=2',
    dt(FONT_BOLD, 'J. Hato', 397, 796, 23, '#ffffff'),
    dt(FONT_MONO_REG, 'Chelsea • Back Injury', 397, 830, 16, '#94a3b8'),
    'drawbox=x=397:y=868:w=238:h=58:color=#1c160c@1.0:t=fill',
    'drawbox=x=397:y=868:w=238:h=58:color=#f59e0b@0.9:t=2',
    dt(FONT_MONO, '-0.14 λ', 439, 882, 34, '#fbbf24'),

    'drawbox=x=688:y=772:w=286:h=178:color=#0d1726@1.0:t=fill',
    'drawbox=x=688:y=772:w=286:h=178:color=#38bdf8@0.85:t=2',
    dt(FONT_BOLD, 'R. James', 712, 796, 23, '#ffffff'),
    dt(FONT_MONO_REG, 'Chelsea • Key Figure', 712, 830, 16, '#94a3b8'),
    'drawbox=x=712:y=868:w=238:h=58:color=#0c1d2e@1.0:t=fill',
    'drawbox=x=712:y=868:w=238:h=58:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, '-0.10 λ', 754, 882, 34, '#38bdf8'),

    // Active Adjusted λ* Summary Banner at bottom of Card 3 (clean spacing!)
    'drawbox=x=58:y=976:w=916:h=108:color=#072118@1.0:t=fill',
    'drawbox=x=58:y=976:w=916:h=108:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, 'ACTIVE LINEUP λ*:', 84, 1000, 21, '#43f08a'),
    dt(FONT_MONO, 'λ₁ 1.99 : λ₂ 0.71', 352, 995, 30, '#ffffff'),
    dt(FONT_MONO, '→ 65.8% MODEL', 718, 1000, 21, '#43f08a'),
    dt(FONT_BOLD, 'Automatic Poisson recalibration based on verified starting lineups', 84, 1046, 18, '#a7f3d0')
  ];

  const filterComplex = [
    `color=c=#060b13:s=1032x1140:d=1[bg]`,
    `[bg][0:v]overlay=36:26[st]`,
    `[st]${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    headerPath,
    '-filter_complex',
    filterComplex,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut
  ]);
  return stageOut;
}

// 4. Build Stage 3 (1032x1140 padded -> 2320x2564): Focused, Mobile-Readable 6x6 Scoreline Probability Matrix
function buildStage3FocusedMatrix(headerPath) {
  const stageOut = path.join(TMP_DIR, 'stage3_matrix_2320x2564.png');

  const lamH = 1.99;
  const lamA = 0.71;
  const rho = -0.11;
  const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
  const pmf = (k, l) => (Math.pow(l, k) * Math.exp(-l)) / fact(k);
  const tau = (x, y) => {
    if (x === 0 && y === 0) return 1 - lamH * lamA * rho;
    if (x === 0 && y === 1) return 1 + lamH * rho;
    if (x === 1 && y === 0) return 1 + lamA * rho;
    if (x === 1 && y === 1) return 1 - rho;
    return 1;
  };

  const drawCommands = [
    'drawbox=x=32:y=22:w=968:h=220:color=#1e3148@0.9:t=2',

    // Header Banner
    'drawbox=x=32:y=256:w=968:h=52:color=#081f17@1.0:t=fill',
    'drawbox=x=32:y=256:w=968:h=52:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, '6×6 BIVARIATE POISSON & DIXON-COLES MATRIX (ρ = -0.11)', '(w-text_w)/2', 272, 19, '#43f08a'),

    // Top 3 Giant Peak Scoreline Cards (2-0: 13.3%, 1-0: 12.3%, 1-1: 10.5%)
    'drawbox=x=32:y=324:w=308:h=190:color=#07241a@1.0:t=fill',
    'drawbox=x=32:y=324:w=308:h=190:color=#43f08a@1.0:t=3',
    dt(FONT_MONO, '#1 PEAK SCORELINE', 56, 344, 18, '#43f08a'),
    dt(FONT_MONO, '2 - 0', 56, 378, 56, '#ffffff'),
    dt(FONT_MONO, '13.3% Prob', 56, 458, 28, '#43f08a'),

    'drawbox=x=362:y=324:w=308:h=190:color=#07241a@1.0:t=fill',
    'drawbox=x=362:y=324:w=308:h=190:color=#43f08a@0.9:t=3',
    dt(FONT_MONO, '#2 PEAK SCORELINE', 386, 344, 18, '#43f08a'),
    dt(FONT_MONO, '1 - 0', 386, 378, 56, '#ffffff'),
    dt(FONT_MONO, '12.3% Prob', 386, 458, 28, '#43f08a'),

    'drawbox=x=692:y=324:w=308:h=190:color=#0a1728@1.0:t=fill',
    'drawbox=x=692:y=324:w=308:h=190:color=#38bdf8@0.9:t=3',
    dt(FONT_MONO, 'TOP DRAW CELL', 716, 344, 18, '#38bdf8'),
    dt(FONT_MONO, '1 - 1', 716, 378, 56, '#ffffff'),
    dt(FONT_MONO, '10.5% Prob', 716, 458, 28, '#38bdf8'),

    // Crisp 4x4 Core Matrix Container (Chelsea Goals 0..3 x Liverpool Goals 0..3)
    'drawbox=x=32:y=532:w=968:h=582:color=#08101a@1.0:t=fill',
    'drawbox=x=32:y=532:w=968:h=582:color=#1e3148@1.0:t=2',
    dt(FONT_MONO, 'EXACT SCORELINE PROBABILITY GRID  (CHELSEA λ₁ 1.99  vs  LIVERPOOL λ₂ 0.71)', 58, 552, 18, '#cbd5e1')
  ];

  // Render 4x4 High-Contrast Large Mobile Cells (w=220, h=116 each)
  for (let h = 0; h < 4; h++) {
    for (let a = 0; a < 4; a++) {
      const p = pmf(h, lamH) * pmf(a, lamA) * tau(h, a) * 100;
      const cellX = 52 + a * 234;
      const cellY = 594 + h * 124;

      const isTopPeak = (h === 2 && a === 0) || (h === 1 && a === 0);
      const isSecondTier = (h === 1 && a === 1) || (h === 2 && a === 1) || (h === 3 && a === 0);

      const bg = isTopPeak ? '#0b3022' : isSecondTier ? '#0c2032' : '#0d1624';
      const border = isTopPeak ? '#43f08a@1.0' : isSecondTier ? '#38bdf8@0.85' : '#1e2f45@0.85';
      const borderThick = isTopPeak ? 3 : isSecondTier ? 2 : 1;
      const scoreCol = isTopPeak ? '#43f08a' : isSecondTier ? '#38bdf8' : '#94a3b8';
      const probCol = isTopPeak ? '#ffffff' : isSecondTier ? '#ffffff' : '#cbd5e1';

      drawCommands.push(`drawbox=x=${cellX}:y=${cellY}:w=220:h=112:color=${bg}@1.0:t=fill`);
      drawCommands.push(`drawbox=x=${cellX}:y=${cellY}:w=220:h=112:color=${border}:t=${borderThick}`);
      drawCommands.push(dt(FONT_MONO, `${h} - ${a}`, cellX + 22, cellY + 18, 25, scoreCol));
      drawCommands.push(dt(FONT_MONO, `${p.toFixed(1)}%`, cellX + 22, cellY + 56, 34, probCol));
    }
  }

  const filterComplex = [
    `color=c=#060b13:s=1032x1140:d=1[bg]`,
    `[bg][0:v]overlay=36:26[st]`,
    `[st]${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    headerPath,
    '-filter_complex',
    filterComplex,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut
  ]);
  return stageOut;
}

// 5. Build Stage 4 (1032x1140 padded -> 2320x2564): Clean Closing Frame on Oddspira (00:24-00:28)
function buildStage4ClosingSummary(headerPath) {
  const stageOut = path.join(TMP_DIR, 'stage4_closing_2320x2564.png');

  const drawCommands = [
    'drawbox=x=32:y=22:w=968:h=220:color=#1e3148@0.9:t=2',

    // Executive Summary Row (3 Focused High-Contrast Cards)
    'drawbox=x=32:y=264:w=308:h=220:color=#0a1422@1.0:t=fill',
    'drawbox=x=32:y=264:w=308:h=220:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'MARKET VS. MODEL', 56, 288, 19, '#38bdf8'),
    dt(FONT_MONO, '65.8%', 56, 330, 62, '#ffffff'),
    dt(FONT_BOLD, 'vs 62.1% Implied (1.61)', 56, 418, 20, '#94a3b8'),

    'drawbox=x=362:y=264:w=308:h=220:color=#072118@1.0:t=fill',
    'drawbox=x=362:y=264:w=308:h=220:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, 'PROBABILITY GAP', 386, 288, 19, '#43f08a'),
    dt(FONT_MONO, '+5.7%', 386, 330, 62, '#43f08a'),
    dt(FONT_BOLD, 'λ₁ 1.99  :  λ₂ 0.71 xG', 386, 418, 20, '#ffffff'),

    'drawbox=x=692:y=264:w=308:h=220:color=#0a1422@1.0:t=fill',
    'drawbox=x=692:y=264:w=308:h=220:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'PEAK MATRIX SCORE', 716, 288, 19, '#43f08a'),
    dt(FONT_MONO, '2 - 0', 716, 330, 62, '#ffffff'),
    dt(FONT_BOLD, '13.3%  •  1-0 (12.3%)', 716, 418, 20, '#a7f3d0'),

    // Center Brand Hero Card for Closing Frame
    'drawbox=x=32:y=512:w=968:h=598:color=#07131e@1.0:t=fill',
    'drawbox=x=32:y=512:w=968:h=598:color=#43f08a@0.95:t=3',

    'drawbox=x=216:y=566:w=600:h=54:color=#0b281d@1.0:t=fill',
    'drawbox=x=216:y=566:w=600:h=54:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'QUANTITATIVE FOOTBALL ANALYTICS', '(w-text_w)/2', 582, 22, '#43f08a'),

    dt(FONT_MONO, 'ODDSPIRA.COM', '(w-text_w)/2', 666, 84, '#ffffff'),
    'drawbox=x=246:y=780:w=540:h=4:color=#43f08a@0.9:t=fill',

    dt(FONT_BOLD, 'Explore Full Match Probabilities & 6×6 Matrices', '(w-text_w)/2', 824, 30, '#cbd5e1'),

    // 3 Feature Pills at Bottom of Brand Card
    'drawbox=x=68:y=912:w=280:h=136:color=#0b1828@1.0:t=fill',
    'drawbox=x=68:y=912:w=280:h=136:color=#38bdf8@0.7:t=2',
    dt(FONT_MONO, 'NO-VIG ODDS', 114, 944, 24, '#38bdf8'),
    dt(FONT_BOLD, 'True Fair Pricing', 114, 988, 20, '#ffffff'),

    'drawbox=x=376:y=912:w=280:h=136:color=#082219@1.0:t=fill',
    'drawbox=x=376:y=912:w=280:h=136:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, '6×6 MATRIX', 432, 944, 24, '#43f08a'),
    dt(FONT_BOLD, 'Bivariate Poisson', 422, 988, 20, '#ffffff'),

    'drawbox=x=684:y=912:w=280:h=136:color=#0b1828@1.0:t=fill',
    'drawbox=x=684:y=912:w=280:h=136:color=#38bdf8@0.7:t=2',
    dt(FONT_MONO, 'LINEUP λ*', 754, 944, 24, '#38bdf8'),
    dt(FONT_BOLD, 'Dynamic xG Shifts', 724, 988, 20, '#ffffff')
  ];

  const filterComplex = [
    `color=c=#060b13:s=1032x1140:d=1[bg]`,
    `[bg][0:v]overlay=36:26[st]`,
    `[st]${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    headerPath,
    '-filter_complex',
    filterComplex,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut
  ]);
  return stageOut;
}

// 6. Build Dedicated Editorial 9:16 Cover Image (1080x1920)
// Completely free of "00:00 / 00:28" timecodes, scrubber bars, or cluttered desktop tables!
function buildEditorialCoverImage(headerPath) {
  const drawCommands = [
    // Top Editorial Brand Pill (NO timecode, NO scrubber!)
    'drawbox=x=44:y=48:w=992:h=68:color=#0a1524@1.0:t=fill',
    'drawbox=x=44:y=48:w=992:h=68:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, '● ODDSPIRA.COM', 78, 70, 26, '#43f08a'),
    dt(FONT_MONO, 'QUANTITATIVE FOOTBALL ANALYTICS', 488, 72, 22, '#cbd5e1'),

    // Bold Editorial Cover Headline
    dt(FONT_BOLD, 'THE NUMBERS', '(w-text_w)/2', 152, 64, '#ffffff'),
    dt(FONT_BOLD, 'BEHIND THE ODDS', '(w-text_w)/2', 228, 64, '#43f08a'),
    dt(FONT_MONO, 'MARKET PRICING VS. NO-VIG POISSON PROBABILITY', '(w-text_w)/2', 312, 23, '#38bdf8'),
    'drawbox=x=190:y=356:w=700:h=4:color=#43f08a@0.9:t=fill',

    // Frame around Authentic Match Header (placed at y=390..602)
    'drawbox=x=56:y=386:w=968:h=220:color=#1e3148@1.0:t=3',

    // Two Giant Side-by-Side Comparison Cards (y=634..1034)
    // Left Card: Market Price 1.61 (62.1%)
    'drawbox=x=56:y=634:w=468:h=396:color=#0a1422@1.0:t=fill',
    'drawbox=x=56:y=634:w=468:h=396:color=#38bdf8@0.9:t=3',
    'drawbox=x=56:y=634:w=468:h=58:color=#0e1e33@1.0:t=fill',
    dt(FONT_MONO, 'MARKET PRICE (1)', 88, 652, 23, '#38bdf8'),
    dt(FONT_MONO, '1.61', 88, 728, 96, '#ffffff'),
    dt(FONT_BOLD, '62.1% Implied', 88, 862, 32, '#38bdf8'),
    'drawbox=x=88:y=922:w=404:h=2:color=#1e3148@1.0:t=fill',
    dt(FONT_MONO_REG, 'Includes 5.6% Margin', 88, 952, 22, '#94a3b8'),

    // Right Card: Poisson Model 65.8% (Fair 1.52)
    'drawbox=x=556:y=634:w=468:h=396:color=#071e16@1.0:t=fill',
    'drawbox=x=556:y=634:w=468:h=396:color=#43f08a@1.0:t=3',
    'drawbox=x=556:y=634:w=468:h=58:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'POISSON MODEL (1)', 588, 652, 23, '#43f08a'),
    dt(FONT_MONO, '65.8%', 588, 728, 96, '#43f08a'),
    dt(FONT_BOLD, 'Fair Price: 1.52', 588, 862, 32, '#ffffff'),
    'drawbox=x=588:y=922:w=404:h=2:color=#174432@1.0:t=fill',
    dt(FONT_MONO_REG, 'Margin Stripped (No-Vig)', 588, 952, 22, '#a7f3d0'),

    // Center Hero Divergence Banner (y=1060..1460)
    'drawbox=x=56:y=1060:w=968:h=400:color=#071d16@1.0:t=fill',
    'drawbox=x=56:y=1060:w=968:h=400:color=#43f08a@1.0:t=4',
    'drawbox=x=56:y=1060:w=968:h=62:color=#0b2c20@1.0:t=fill',
    dt(FONT_MONO, 'MODEL VS. MARKET PROBABILITY GAP', '(w-text_w)/2', 1079, 24, '#43f08a'),

    dt(FONT_MONO, '+5.7% DIVERGENCE', '(w-text_w)/2', 1158, 74, '#ffffff'),

    // Visual Bars inside Cover Hero Card
    'drawbox=x=104:y=1272:w=872:h=34:color=#0d1826@1.0:t=fill',
    'drawbox=x=104:y=1272:w=660:h=34:color=#38bdf8@0.95:t=fill',
    dt(FONT_MONO, 'MARKET: 62.1%', 124, 1279, 20, '#050a12'),

    'drawbox=x=104:y=1324:w=872:h=34:color=#0d1826@1.0:t=fill',
    'drawbox=x=104:y=1324:w=770:h=34:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO, 'POISSON MODEL: 65.8% (+5.7%)', 124, 1331, 20, '#050a12'),

    dt(FONT_MONO_REG, 'Expected Goals:  Chelsea λ₁ 1.99  vs  Liverpool λ₂ 0.71', '(w-text_w)/2', 1394, 24, '#a7f3d0'),

    // Peak Matrix Strip (y=1490..1690)
    'drawbox=x=56:y=1490:w=968:h=196:color=#0a1320@1.0:t=fill',
    'drawbox=x=56:y=1490:w=968:h=196:color=#243954@1.0:t=2',
    dt(FONT_MONO, '6×6 BIVARIATE POISSON MATRIX  •  TOP SCORELINES', '(w-text_w)/2', 1516, 22, '#38bdf8'),

    'drawbox=x=88:y=1566:w=280:h=92:color=#08241a@1.0:t=fill',
    'drawbox=x=88:y=1566:w=280:h=92:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, '2-0  (13.3%)', 118, 1596, 30, '#43f08a'),

    'drawbox=x=400:y=1566:w=280:h=92:color=#08241a@1.0:t=fill',
    'drawbox=x=400:y=1566:w=280:h=92:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, '1-0  (12.3%)', 430, 1596, 30, '#ffffff'),

    'drawbox=x=712:y=1566:w=280:h=92:color=#0c1b2e@1.0:t=fill',
    'drawbox=x=712:y=1566:w=280:h=92:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, '1-1  (10.5%)', 742, 1596, 30, '#38bdf8'),

    // Clean Editorial Footer (y=1720..1868)
    'drawbox=x=56:y=1720:w=968:h=144:color=#071813@1.0:t=fill',
    'drawbox=x=56:y=1720:w=968:h=144:color=#43f08a@0.9:t=3',
    dt(FONT_MONO, 'ODDSPIRA.COM', '(w-text_w)/2', 1744, 46, '#ffffff'),
    dt(FONT_MONO_REG, 'EXPLORE FULL MATCH PROBABILITIES & POISSON MATRICES', '(w-text_w)/2', 1812, 21, '#43f08a')
  ];

  const filterComplex = [
    `color=c=#050a12:s=1080x1920:d=1[bg]`,
    `[bg][0:v]overlay=60:390[st]`,
    `[st]${drawCommands.join(',')}[out]`
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    headerPath,
    '-filter_complex',
    filterComplex,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    OUT_COVER
  ]);
}

// 7. Render each 9:16 vertical segment (1080x1920 @ 30fps) with smooth zoom/pan and NO "00:00 / 00:28" timecode!
function render916Segment({
  segIdx,
  inputImg,
  durationSec,
  zExpr,
  xExpr,
  yExpr,
  sectionPill,
  topHeadline,
  topSub,
  metricLeftTitle,
  metricLeftVal,
  metricRightTitle,
  metricRightVal,
  captionLine1,
  captionLine2
}) {
  const frames = Math.round(durationSec * 30);
  const segOut = path.join(TMP_DIR, `seg_${segIdx}.mp4`);

  const filterComplex = [
    `color=c=#050a12:s=1080x1920:r=30:d=${durationSec}[bg]`,
    `[0:v]zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=${frames}:s=1032x1140:fps=30[zview]`,
    `[bg][zview]overlay=24:280[comp]`,
    `[comp]` +
      [
        // Top HUD frame (y=0..265)
        'drawbox=x=0:y=0:w=1080:h=265:color=#050a12@0.98:t=fill',
        'drawbox=x=20:y=276:w=1040:h=1148:color=#43f08a@0.75:t=3',

        // Clean Editorial Brand Bar at top (NO timecodes like "00:00 / 00:28"!)
        'drawbox=x=36:y=36:w=1008:h=58:color=#0b1523@1.0:t=fill',
        'drawbox=x=36:y=36:w=1008:h=58:color=#1e3148@1.0:t=2',
        dt(FONT_MONO, '● ODDSPIRA.COM', 60, 55, 22, '#43f08a'),
        dt(FONT_MONO, sectionPill, 1020 - sectionPill.length * 12, 56, 19, '#38bdf8'),

        // Main Bold 9:16 Callout Headline & Sub-headline
        dt(FONT_BOLD, topHeadline, '(w-text_w)/2', 122, 42, '#ffffff'),
        dt(FONT_MONO, topSub, '(w-text_w)/2', 184, 23, '#43f08a'),
        'drawbox=x=190:y=232:w=700:h=4:color=#43f08a@0.85:t=fill',

        // Bottom HUD frame (y=1435..1920)
        'drawbox=x=0:y=1435:w=1080:h=485:color=#050a12@0.98:t=fill',

        // Two mobile-readable Data Callout Cards (y=1455..1615)
        'drawbox=x=36:y=1455:w=492:h=152:color=#0a1422@1.0:t=fill',
        'drawbox=x=36:y=1455:w=492:h=152:color=#38bdf8@0.75:t=2',
        dt(FONT_BOLD, metricLeftTitle, 60, 1480, 19, '#94a3b8'),
        dt(FONT_MONO, metricLeftVal, 60, 1522, 30, '#38bdf8'),

        'drawbox=x=552:y=1455:w=492:h=152:color=#081f17@1.0:t=fill',
        'drawbox=x=552:y=1455:w=492:h=152:color=#43f08a@0.85:t=2',
        dt(FONT_BOLD, metricRightTitle, 576, 1480, 19, '#94a3b8'),
        dt(FONT_MONO, metricRightVal, 576, 1522, 30, '#43f08a'),

        // Spoken Voiceover Subtitle Box (y=1635..1815)
        'drawbox=x=36:y=1635:w=1008:h=176:color=#0b1320@1.0:t=fill',
        'drawbox=x=36:y=1635:w=1008:h=176:color=#243752@1.0:t=2',
        dt(FONT_BOLD, captionLine1, '(w-text_w)/2', 1672, 29, '#ffffff'),
        dt(FONT_BOLD, captionLine2, '(w-text_w)/2', 1726, 29, '#43f08a'),

        // Footer bar (y=1832..1890)
        dt(FONT_MONO, 'CHELSEA vs LIVERPOOL  •  POISSON & NO-VIG MODEL  •  ODDSPIRA.COM', '(w-text_w)/2', 1848, 19, '#94a3b8')
      ].join(',') +
      `[vout]`
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-loop',
    '1',
    '-i',
    inputImg,
    '-filter_complex',
    filterComplex,
    '-map',
    '[vout]',
    '-t',
    durationSec.toFixed(2),
    '-r',
    '30',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    segOut
  ]);

  return segOut;
}

function getAudioDurationSec(filePath) {
  const out = execFileSync('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath
  ]).toString();
  return parseFloat(out.trim()) || 3.5;
}

// 8. Synthesize smooth, continuous English voiceover across the full 28 seconds
// with crystal-clear pronunciation of "matrix" and "oddspira dot com" (phonetically "Odds-pyra dot com")
// and ZERO dead pauses between 00:15 and 00:20!
async function synthesizeContinuousVoiceover() {
  const clauses = [
    {
      // 00:00 - 00:04 (Shot 1: Hook)
      ttsText: "A short price doesn't always tell the full story.",
      minStartSec: 0.20,
      tempo: 0.92
    },
    {
      // 00:04.2 - 00:09.0 (Shot 2A: Stripping out market margin)
      ttsText: 'Once you strip out market margin and model the probabilities,',
      minStartSec: 4.15,
      tempo: 0.90
    },
    {
      // 00:09.3 - 00:14.2 (Shot 2B -> Shot 3A: Model vs expectations)
      ttsText: 'the numbers can look very different from what most people expect.',
      minStartSec: 9.25,
      tempo: 0.90
    },
    {
      // 00:14.6 - 00:19.1 (Shot 3B: Bridges 00:15-00:19 with ZERO dead pause!)
      ttsText: 'That gap is where data-driven football analysis starts.',
      minStartSec: 14.55,
      tempo: 0.89
    },
    {
      // 00:19.4 - 00:26.4 (Shot 4 Matrix -> Shot 5 Closing frame on oddspira.com in one continuous prosodic sentence!)
      ttsText: 'Explore the full match probabilities, and matrix, on Odds-pyra dot com.',
      minStartSec: 19.35,
      tempo: 0.88
    }
  ];

  const tracks = [];
  let prevEndSec = 0;

  for (let i = 0; i < clauses.length; i++) {
    const item = clauses[i];
    let buf = null;
    for (const voiceId of ['en_uk_003', 'en_uk_001', 'en_us_006']) {
      try {
        const res = await fetch('https://tiktok-tts.weilnet.workers.dev/api/generation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: item.ttsText, voice: voiceId })
        });
        if (res.ok) {
          const j = await res.json();
          if (j?.data && j.data.length > 500) {
            buf = Buffer.from(j.data, 'base64');
            break;
          }
        }
      } catch {
        // retry next voice
      }
    }

    const rawPath = path.join(TMP_DIR, `vo_raw_${i}.mp3`);
    if (buf) {
      fs.writeFileSync(rawPath, buf);
    } else {
      execFileSync('ffmpeg', [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `flite=text='${item.ttsText.replace(/'/g, '')}':voice=rms`,
        '-t',
        '3.5',
        rawPath
      ]);
    }

    // Apply calm analytical tempo without aggressive trailing silenceremove so final consonants (/t/, /s/, /ks/) stay 100% crisp
    const pacedPath = path.join(TMP_DIR, `vo_paced_${i}.wav`);
    execFileSync('ffmpeg', [
      '-y',
      '-i',
      rawPath,
      '-af',
      `atempo=${item.tempo},aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo`,
      pacedPath
    ]);

    const dur = getAudioDurationSec(pacedPath);
    const actualStartSec = Math.max(item.minStartSec, prevEndSec + 0.35);
    prevEndSec = actualStartSec + dur;

    console.log(
      `Voiceover clause ${i}: start=${actualStartSec.toFixed(2)}s, dur=${dur.toFixed(2)}s, end=${prevEndSec.toFixed(2)}s | "${item.ttsText}"`
    );

    tracks.push({
      path: pacedPath,
      delayMs: Math.round(actualStartSec * 1000)
    });
  }

  return tracks;
}

async function main() {
  const authHeader = buildAuthenticMatchHeader();
  const stage1 = buildStage1PricingComparison(authHeader);
  const stage2 = buildStage2ExpectedGoalsAndLineup(authHeader);
  const stage3 = buildStage3FocusedMatrix(authHeader);
  const stage4 = buildStage4ClosingSummary(authHeader);

  console.log('Building dedicated 9:16 editorial cover image...');
  buildEditorialCoverImage(authHeader);

  // Each stage is 2320x2564 (with a 128px horizontal and 142px vertical dark frame around the 2064x2280 core cards).
  // At z=1.124, visible window is 2064x2280 (exact 100% full card width at x=128, y=142).
  // At z=1.22, visible window is 1901x2101 (max x=419, max y=463).
  // At z=1.28, visible window is 1812x2003 (max x=508, max y=561).
  const segments = [
    // 00:00 - 00:04 (4.0s — Shot 1: Hook): Immediate zoom on core probability/pricing comparison (1.61 vs 65.8% / +5.7%)
    {
      segIdx: 0,
      inputImg: stage1,
      durationSec: 4.0,
      zExpr: '1.08+0.12*(on/120)',
      xExpr: '92+110*(on/120)',
      yExpr: '100+160*(on/120)',
      sectionPill: 'QUANTITATIVE FOOTBALL ANALYTICS',
      topHeadline: 'THE NUMBERS BEHIND THE ODDS',
      topSub: 'MARKET PRICING VS. MODEL PROBABILITY',
      metricLeftTitle: 'MARKET PRICE (CHELSEA 1)',
      metricLeftVal: '1.61  (62.1% Implied)',
      metricRightTitle: 'MODEL PROBABILITY GAP',
      metricRightVal: 'Chelsea (1)   +5.7%',
      captionLine1: '"A short price doesn\'t always',
      captionLine2: 'tell the full story."'
    },
    // 00:04 - 00:07.5 (3.5s — Shot 2A): Zoom into Market Pricing (1.61 / 62.1%) vs No-Vig Fair Probability (65.8% / 1.52)
    {
      segIdx: 1,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.20+0.08*(on/105)',
      xExpr: '120+190*(on/105)',
      yExpr: '220+80*(on/105)',
      sectionPill: 'NO-VIG FAIR PRICING',
      topHeadline: 'STRIPPING OUT MARKET MARGIN',
      topSub: 'RAW 1X2 ODDS VS. NO-VIG FAIR PRICE',
      metricLeftTitle: 'RAW MARKET IMPLIED (1.61)',
      metricLeftVal: '62.1%  (5.6% Margin)',
      metricRightTitle: 'NO-VIG FAIR PROBABILITY',
      metricRightVal: '65.8%  (Fair 1.52)',
      captionLine1: '"Once you strip out market margin',
      captionLine2: 'and model the probabilities..."'
    },
    // 00:07.5 - 00:11 (3.5s — Shot 2B): Pan down onto the +5.7% Probability Gap & Visual Comparison Bars (62.1% vs 65.8%)
    {
      segIdx: 2,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.26-0.10*(on/105)',
      xExpr: '260-110*(on/105)',
      yExpr: '310+140*(on/105)',
      sectionPill: 'PROBABILITY DIVERGENCE',
      topHeadline: 'WHERE MODEL & MARKET DIVERGE',
      topSub: '62.1% IMPLIED  →  65.8% MODEL (+5.7%)',
      metricLeftTitle: 'IMPLIED VS. MODEL',
      metricLeftVal: '62.1%  →  65.8%',
      metricRightTitle: 'MODEL DIVERGENCE',
      metricRightVal: '+5.7% Probability Gap',
      captionLine1: '"...the numbers can look very different',
      captionLine2: 'from what most people expect."'
    },
    // 00:11 - 00:15 (4.0s — Shot 3A): Zoom into Expected Goals (Chelsea λ₁ 1.99 vs Liverpool λ₂ 0.71)
    {
      segIdx: 3,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.10+0.14*(on/120)',
      xExpr: '105+155*(on/120)',
      yExpr: '140+140*(on/120)',
      sectionPill: 'POISSON EXPECTED GOALS',
      topHeadline: 'EXPECTED GOALS COMPARISON',
      topSub: 'CHELSEA λ₁ 1.99  vs  LIVERPOOL λ₂ 0.71',
      metricLeftTitle: 'CHELSEA ATTACK RATE (λ₁)',
      metricLeftVal: '1.99 Expected Goals',
      metricRightTitle: 'LIVERPOOL ATTACK RATE (λ₂)',
      metricRightVal: '0.71 Expected Goals',
      captionLine1: '"...the numbers can look very different',
      captionLine2: 'from what most people expect."'
    },
    // 00:15 - 00:19 (4.0s — Shot 3B): Pan down and zoom across Lineup Impact weights (-0.18 λ, -0.14 λ, -0.10 λ) & Active λ*
    {
      segIdx: 4,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.22-0.08*(on/120)',
      xExpr: '210-70*(on/120)',
      yExpr: '300+110*(on/120)',
      sectionPill: 'DYNAMIC LINEUP IMPACT',
      topHeadline: 'LINEUP IMPACT ON EXPECTED GOALS',
      topSub: 'SQUAD ABSENCE WEIGHTS & ACTIVE λ*',
      metricLeftTitle: 'KEY ABSENCE MODIFIERS',
      metricLeftVal: '-0.18 λ  •  -0.14 λ',
      metricRightTitle: 'ACTIVE STARTING XI λ*',
      metricRightVal: 'λ₁ 1.99  :  λ₂ 0.71',
      captionLine1: '"That gap is where data-driven',
      captionLine2: 'football analysis starts."'
    },
    // 00:19 - 00:24 (5.0s — Shot 4): Smooth pan & zoom across the focused 6x6 Scoreline Probability Matrix
    {
      segIdx: 5,
      inputImg: stage3,
      durationSec: 5.0,
      zExpr: '1.10+0.14*(on/150)',
      xExpr: '110+140*(on/150)',
      yExpr: '150+220*(on/150)',
      sectionPill: 'BIVARIATE POISSON MATRIX',
      topHeadline: '6×6 SCORELINE PROBABILITY MATRIX',
      topSub: 'DIXON-COLES LOW-SCORE MODEL (ρ = -0.11)',
      metricLeftTitle: 'PEAK EXACT SCORELINES',
      metricLeftVal: '2-0 (13.3%) • 1-0 (12.3%)',
      metricRightTitle: 'TOP DRAW SCORELINE',
      metricRightVal: '1-1  (10.5% Prob)',
      captionLine1: '"Explore the full match probabilities',
      captionLine2: 'and matrix on oddspira.com."'
    },
    // 00:24 - 00:28 (4.0s — Shot 5): Clean closing frame on Oddspira with calm call to explore oddspira.com
    {
      segIdx: 6,
      inputImg: stage4,
      durationSec: 4.0,
      zExpr: '1.20-0.10*(on/120)',
      xExpr: '200-80*(on/120)',
      yExpr: '250-110*(on/120)',
      sectionPill: 'QUANTITATIVE ANALYTICS',
      topHeadline: 'EXPLORE THE FULL BREAKDOWN',
      topSub: 'PROBABILITIES • NO-VIG ODDS • 6×6 MATRIX',
      metricLeftTitle: 'MODEL PROBABILITY (1)',
      metricLeftVal: '65.8%  (+5.7% Gap)',
      metricRightTitle: 'ANALYTICAL PLATFORM',
      metricRightVal: 'oddspira.com',
      captionLine1: '"Explore the full match probabilities',
      captionLine2: 'and matrix on oddspira.com."'
    }
  ];

  const segFiles = [];
  for (const seg of segments) {
    console.log('Rendering segment', seg.segIdx, seg.topHeadline);
    segFiles.push(render916Segment(seg));
  }

  const concatTxt = path.join(TMP_DIR, 'segments.txt');
  fs.writeFileSync(
    concatTxt,
    segFiles.map((f) => `file '${f}'`).join('\n'),
    'utf8'
  );

  const silentMp4 = path.join(TMP_DIR, 'silent_28s.mp4');
  execFileSync('ffmpeg', [
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatTxt,
    '-c',
    'copy',
    silentMp4
  ]);

  console.log('Synthesizing continuous English voiceover...');
  const voTracks = await synthesizeContinuousVoiceover();

  const inputArgs = ['-y', '-i', silentMp4];
  const filterParts = [];
  const mixLabels = [];

  voTracks.forEach((v, idx) => {
    inputArgs.push('-i', v.path);
    filterParts.push(
      `[${idx + 1}:a]adelay=${v.delayMs}|${v.delayMs},volume=2.2[vo${idx}]`
    );
    mixLabels.push(`[vo${idx}]`);
  });

  filterParts.push(
    `${mixLabels.join('')}amix=inputs=${voTracks.length}:duration=longest:dropout_transition=0:normalize=0,apad,atrim=0:28.0[aout]`
  );

  execFileSync('ffmpeg', [
    ...inputArgs,
    '-filter_complex',
    filterParts.join(';'),
    '-map',
    '0:v',
    '-map',
    '[aout]',
    '-t',
    '28.0',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-ar',
    '44100',
    '-ac',
    '2',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    OUT_MP4
  ]);

  const stat = fs.statSync(OUT_MP4);
  console.log('Successfully generated refined 28s 9:16 MP4:', OUT_MP4, 'Size:', stat.size, 'bytes');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
