import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = process.cwd();
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/math_streaks_vs_rolling_rate_28s';

fs.mkdirSync(TMP_DIR, { recursive: true });
fs.mkdirSync(path.join(WORKSPACE, 'public'), { recursive: true });

const FONT_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const FONT_MONO = fs.existsSync('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBold.ttf')
  ? '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBold.ttf'
  : '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';
const FONT_MONO_REG = fs.existsSync('/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf')
  ? '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf'
  : '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf';

function esc(text) {
  return String(text)
    .replace(/'/g, '’')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/%/g, '\\%');
}

function dt(font, text, x, y, size, color) {
  return `drawtext=fontfile='${font}':text='${esc(text)}':expansion=none:x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}`;
}

/**
 * Draws a row of 10 mathematical observation nodes (S1..S10).
 * pattern: array of 10 booleans (true = active/positive step, false = inactive step)
 * highlightRange: optional [startIdx, endIdx] inclusive to draw a streak bracket around consecutive active steps
 */
function drawSequenceNodes(startX, y, pattern, boxSize = 68, gap = 22, highlightRange = null) {
  const cmds = [];
  const step = boxSize + gap;

  if (highlightRange) {
    const [hStart, hEnd] = highlightRange;
    const bx = startX + hStart * step - 10;
    const bw = (hEnd - hStart + 1) * step - gap + 20;
    cmds.push(`drawbox=x=${bx}:y=${y - 12}:w=${bw}:h=${boxSize + 24}:color=#38bdf8@0.22:t=fill`);
    cmds.push(`drawbox=x=${bx}:y=${y - 12}:w=${bw}:h=${boxSize + 24}:color=#38bdf8@1.0:t=4`);
  }

  for (let i = 0; i < 10; i++) {
    const cx = startX + i * step;
    const isHit = pattern[i];
    const inStreak =
      highlightRange && i >= highlightRange[0] && i <= highlightRange[1];

    const fillCol = isHit
      ? inStreak
        ? '#10b981@1.0'
        : '#34d399@0.88'
      : '#1e293b@1.0';
    const borderCol = isHit
      ? inStreak
        ? '#ffffff@1.0'
        : '#10b981@1.0'
      : '#475569@0.9';

    cmds.push(`drawbox=x=${cx}:y=${y}:w=${boxSize}:h=${boxSize}:color=${fillCol}:t=fill`);
    cmds.push(`drawbox=x=${cx}:y=${y}:w=${boxSize}:h=${boxSize}:color=${borderCol}:t=3`);

    const label = isHit ? '1' : '0';
    const labelCol = isHit ? '#04130a' : '#94a3b8';
    cmds.push(
      dt(
        FONT_MONO,
        label,
        cx + Math.round(boxSize * 0.33),
        y + Math.round(boxSize * 0.24),
        Math.round(boxSize * 0.48),
        labelCol
      )
    );
    cmds.push(
      dt(
        FONT_MONO_REG,
        `S${i + 1}`,
        cx + Math.round(boxSize * 0.22),
        y + boxSize + 14,
        16,
        inStreak ? '#38bdf8' : '#94a3b8'
      )
    );
  }
  return cmds;
}

/**
 * Draws a clean horizontal percentage bar with fill & numeric label
 */
function drawPercentageBar(x, y, width, height, pct, fillColor, labelLeft, labelRight) {
  const fillW = Math.max(8, Math.round((width * pct) / 100));
  return [
    `drawbox=x=${x}:y=${y}:w=${width}:h=${height}:color=#0f172a@1.0:t=fill`,
    `drawbox=x=${x}:y=${y}:w=${fillW}:h=${height}:color=${fillColor}@0.92:t=fill`,
    `drawbox=x=${x}:y=${y}:w=${width}:h=${height}:color=#334155@1.0:t=2`,
    dt(FONT_MONO, labelLeft, x + 18, y + Math.round((height - 22) / 2), 20, '#04130a'),
    dt(FONT_MONO, labelRight, x + width - 115, y + Math.round((height - 22) / 2), 22, '#ffffff'),
  ];
}

// ============================================================================
// STAGE 1 (00:00–00:04): Hook — "STREAKS VS. ROLLING RATE" (10-Step Sequence)
// ============================================================================
function buildStage1Hook() {
  const stageOut = path.join(TMP_DIR, 'stage1_hook_2320x2564.png');
  const pattern8of10 = [true, true, false, true, false, true, true, true, true, true];

  const draws = [
    // Outer Stage Card
    'drawbox=x=32:y=24:w=968:h=1092:color=#070d17@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=1092:color=#38bdf8@0.9:t=3',

    // Top Header Banner
    'drawbox=x=56:y=48:w=920:h=76:color=#0c192c@1.0:t=fill',
    'drawbox=x=56:y=48:w=920:h=76:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'STATISTICAL SEQUENCE ANALYSIS  •  WINDOW N = 10', 84, 74, 23, '#38bdf8'),

    // Hero Hook Title Panel
    'drawbox=x=56:y=148:w=920:h=296:color=#091523@1.0:t=fill',
    'drawbox=x=56:y=148:w=920:h=296:color=#10b981@0.95:t=3',
    dt(FONT_MONO, '10-OBSERVATION WINDOW', 88, 178, 22, '#10b981'),
    dt(FONT_BOLD, 'STREAKS VS. ROLLING RATE', 88, 224, 48, '#ffffff'),
    dt(FONT_MONO_REG, 'Two distinct numbers from 10 sequential steps:', 88, 298, 22, '#cbd5e1'),
    ...drawSequenceNodes(84, 336, pattern8of10, 62, 24, [5, 9]),

    // Two Core Metric Cards Side-by-Side (y=470..790)
    'drawbox=x=56:y=470:w=446:h=316:color=#071e17@1.0:t=fill',
    'drawbox=x=56:y=470:w=446:h=316:color=#10b981@0.95:t=3',
    dt(FONT_MONO, 'METRIC 01 • ROLLING HIT RATE', 82, 500, 19, '#10b981'),
    dt(FONT_MONO, '80.0%', 80, 554, 78, '#10b981'),
    dt(FONT_BOLD, '8 out of 10 Active Steps', 82, 662, 24, '#ffffff'),
    dt(FONT_MONO_REG, 'Ratio: k / N = 8 / 10 = 0.80', 82, 712, 19, '#a7f3d0'),

    'drawbox=x=530:y=470:w=446:h=316:color=#091829@1.0:t=fill',
    'drawbox=x=530:y=470:w=446:h=316:color=#38bdf8@0.95:t=3',
    dt(FONT_MONO, 'METRIC 02 • STREAK LENGTH', 556, 500, 19, '#38bdf8'),
    dt(FONT_MONO, '5 STEPS', 554, 554, 72, '#38bdf8'),
    dt(FONT_BOLD, '5 Consecutive Positive Steps', 556, 662, 23, '#ffffff'),
    dt(FONT_MONO_REG, 'Active Run: S6 -> S10 in a row', 556, 712, 19, '#bae6fd'),

    // Reference Percentage Bars (80%, 70%, 60%) (y=812..1090)
    'drawbox=x=56:y=812:w=920:h=276:color=#09111d@1.0:t=fill',
    'drawbox=x=56:y=812:w=920:h=276:color=#334155@0.95:t=2',
    dt(FONT_MONO, 'ROLLING RATE BENCHMARKS ACROSS 10 STEPS', 84, 836, 20, '#94a3b8'),
    ...drawPercentageBar(84, 878, 864, 46, 80, '#10b981', '8 / 10 ACTIVE OBSERVATIONS', '80.0%'),
    ...drawPercentageBar(84, 940, 864, 46, 70, '#38bdf8', '7 / 10 ACTIVE OBSERVATIONS', '70.0%'),
    ...drawPercentageBar(84, 1002, 864, 46, 60, '#f59e0b', '6 / 10 ACTIVE OBSERVATIONS', '60.0%'),
  ];

  const fc = [
    `color=c=#050911:s=1032x1140:d=1[base]`,
    `[base]${draws.join(',')},pad=1160:1282:64:71:color=#050911,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', ['-y', '-filter_complex', fc, '-map', '[out]', '-frames:v', '1', stageOut]);
  return stageOut;
}

// ============================================================================
// STAGE 2 (00:04–00:11): 8/10 Hits (80.0%) & 5-Step Consecutive Streak Window
// ============================================================================
function buildStage2Sequence80() {
  const stageOut = path.join(TMP_DIR, 'stage2_seq80_2320x2564.png');
  const pattern8of10 = [true, true, false, true, false, true, true, true, true, true];

  const draws = [
    'drawbox=x=32:y=24:w=968:h=1092:color=#070d17@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=1092:color=#10b981@0.95:t=3',

    // Top Header
    'drawbox=x=56:y=48:w=920:h=68:color=#071f17@1.0:t=fill',
    'drawbox=x=56:y=48:w=920:h=68:color=#10b981@0.9:t=2',
    dt(FONT_MONO, 'OBSERVATION WINDOW: 8 OF 10 POSITIVE STEPS (80.0%)', 84, 71, 21, '#10b981'),

    // Large 10-Node Sequence Diagram Box (y=138..476)
    'drawbox=x=56:y=138:w=920:h=338:color=#0a1422@1.0:t=fill',
    'drawbox=x=56:y=138:w=920:h=338:color=#38bdf8@0.9:t=3',
    dt(FONT_BOLD, '10 Sequential Observations  (S1 to S10)', 84, 166, 26, '#ffffff'),
    dt(FONT_MONO, 'Bracketed Window [S6..S10] = 5 Consecutive Active Steps', 84, 208, 19, '#38bdf8'),

    ...drawSequenceNodes(84, 262, pattern8of10, 62, 24, [5, 9]),

    // Streak Bracket Callout Bar below S6..S10
    'drawbox=x=510:y=382:w=416:h=58:color=#0c2438@1.0:t=fill',
    'drawbox=x=510:y=382:w=416:h=58:color=#38bdf8@1.0:t=3',
    dt(FONT_MONO, 'STREAK LENGTH = 5 IN A ROW', 534, 401, 21, '#38bdf8'),

    // Overall Hit Rate Bar (80.0%) (y=498..672)
    'drawbox=x=56:y=498:w=920:h=174:color=#071a14@1.0:t=fill',
    'drawbox=x=56:y=498:w=920:h=174:color=#10b981@0.9:t=2',
    dt(FONT_MONO, 'OVERALL ROLLING HIT RATE  •  8 / 10 = 80.0%', 84, 524, 21, '#10b981'),
    ...drawPercentageBar(84, 572, 864, 68, 80, '#10b981', '8 POSITIVE OBSERVATIONS OF 10', '80.0%'),

    // Bottom 2 Breakdown Panels: Hit Rate vs Streak Length (y=696..1090)
    'drawbox=x=56:y=696:w=446:h=394:color=#071e17@1.0:t=fill',
    'drawbox=x=56:y=696:w=446:h=394:color=#10b981@0.95:t=3',
    dt(FONT_MONO, '1. OVERALL HIT RATE', 82, 728, 21, '#10b981'),
    dt(FONT_MONO, '8 / 10', 80, 782, 72, '#ffffff'),
    dt(FONT_MONO, '80.0% TOTAL', 82, 882, 34, '#10b981'),
    dt(FONT_MONO_REG, 'Counts every active step', 82, 948, 19, '#cbd5e1'),
    dt(FONT_MONO_REG, 'anywhere in the 10-step', 82, 982, 19, '#cbd5e1'),
    dt(FONT_MONO_REG, 'observation window.', 82, 1016, 19, '#cbd5e1'),

    'drawbox=x=530:y=696:w=446:h=394:color=#081828@1.0:t=fill',
    'drawbox=x=530:y=696:w=446:h=394:color=#38bdf8@0.95:t=3',
    dt(FONT_MONO, '2. CONSECUTIVE STREAK', 556, 728, 21, '#38bdf8'),
    dt(FONT_MONO, '5 RUN', 554, 782, 72, '#ffffff'),
    dt(FONT_MONO, 'S6 -> S10 ACTIVE', 556, 882, 31, '#38bdf8'),
    dt(FONT_MONO_REG, 'Measures how many', 556, 948, 19, '#cbd5e1'),
    dt(FONT_MONO_REG, 'positive observations', 556, 982, 19, '#cbd5e1'),
    dt(FONT_MONO_REG, 'happen right in a row.', 556, 1016, 19, '#cbd5e1'),
  ];

  const fc = [
    `color=c=#050911:s=1032x1140:d=1[base]`,
    `[base]${draws.join(',')},pad=1160:1282:64:71:color=#050911,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', ['-y', '-filter_complex', fc, '-map', '[out]', '-frames:v', '1', stageOut]);
  return stageOut;
}

// ============================================================================
// STAGE 3 (00:11–00:19): Comparison — Sequence A (80.0%, 5-Step) vs Sequence B (60.0%, 2-Step)
// ============================================================================
function buildStage3Comparison() {
  const stageOut = path.join(TMP_DIR, 'stage3_comparison_2320x2564.png');
  const seqA = [true, true, false, true, false, true, true, true, true, true]; // 8/10 = 80%, 5-step streak
  const seqB = [true, false, true, false, true, false, true, false, true, true]; // 6/10 = 60%, 2-step streak

  const draws = [
    'drawbox=x=32:y=24:w=968:h=1092:color=#070d17@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=1092:color=#38bdf8@0.95:t=3',

    // Header
    'drawbox=x=56:y=48:w=920:h=68:color=#0b192b@1.0:t=fill',
    'drawbox=x=56:y=48:w=920:h=68:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, 'DIRECT COMPARISON  •  SEQUENCE A VS. SEQUENCE B', 84, 71, 22, '#38bdf8'),

    // Sequence A Card (y=136..498)
    'drawbox=x=56:y=136:w=920:h=362:color=#071c15@1.0:t=fill',
    'drawbox=x=56:y=136:w=920:h=362:color=#10b981@0.95:t=3',
    dt(FONT_MONO, 'SEQUENCE A  •  HIGH RATE + LONG STREAK', 84, 164, 21, '#10b981'),
    dt(FONT_BOLD, '8/10 Observations (80.0%)  •  5-Step Consecutive Run', 84, 202, 26, '#ffffff'),
    ...drawSequenceNodes(84, 260, seqA, 62, 24, [5, 9]),
    ...drawPercentageBar(84, 396, 864, 66, 80, '#10b981', 'SEQUENCE A: 8/10 HIT RATE (5-STEP STREAK)', '80.0%'),

    // Sequence B Card (y=522..884)
    'drawbox=x=56:y=522:w=920:h=362:color=#17130a@1.0:t=fill',
    'drawbox=x=56:y=522:w=920:h=362:color=#f59e0b@0.95:t=3',
    dt(FONT_MONO, 'SEQUENCE B  •  MODERATE RATE + SHORT STREAK', 84, 550, 21, '#f59e0b'),
    dt(FONT_BOLD, '6/10 Observations (60.0%)  •  2-Step Consecutive Run', 84, 588, 26, '#ffffff'),
    ...drawSequenceNodes(84, 646, seqB, 62, 24, [8, 9]),
    ...drawPercentageBar(84, 782, 864, 66, 60, '#f59e0b', 'SEQUENCE B: 6/10 HIT RATE (2-STEP STREAK)', '60.0%'),

    // Delta Comparison Footer Card (y=908..1090)
    'drawbox=x=56:y=908:w=920:h=182:color=#091320@1.0:t=fill',
    'drawbox=x=56:y=908:w=920:h=182:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, 'STATISTICAL DIFFERENCE ACROSS 10 STEPS', 84, 934, 20, '#38bdf8'),
    dt(FONT_BOLD, 'Rate Delta: 80.0% vs. 60.0% (+20.0 percentage points)', 84, 978, 24, '#ffffff'),
    dt(FONT_BOLD, 'Streak Delta: 5 consecutive steps vs. 2 consecutive steps', 84, 1024, 24, '#10b981'),
  ];

  const fc = [
    `color=c=#050911:s=1032x1140:d=1[base]`,
    `[base]${draws.join(',')},pad=1160:1282:64:71:color=#050911,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', ['-y', '-filter_complex', fc, '-map', '[out]', '-frames:v', '1', stageOut]);
  return stageOut;
}

// ============================================================================
// STAGE 4 (00:19–00:25): Summary Card — Why Both Metrics Tell the Full Story
// ============================================================================
function buildStage4Summary() {
  const stageOut = path.join(TMP_DIR, 'stage4_summary_2320x2564.png');

  const draws = [
    'drawbox=x=32:y=24:w=968:h=1092:color=#070d17@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=1092:color=#10b981@0.95:t=3',

    // Top Header
    'drawbox=x=56:y=48:w=920:h=72:color=#081f17@1.0:t=fill',
    'drawbox=x=56:y=48:w=920:h=72:color=#10b981@0.9:t=2',
    dt(FONT_MONO, 'STATISTICAL SUMMARY  •  COMBINING RATE & STREAK', 84, 73, 22, '#10b981'),

    // Left Summary Pillar: Rolling Hit Rate
    'drawbox=x=56:y=144:w=446:h=460:color=#071d16@1.0:t=fill',
    'drawbox=x=56:y=144:w=446:h=460:color=#10b981@0.95:t=3',
    dt(FONT_MONO, 'PART 1 • ROLLING HIT RATE', 82, 176, 20, '#10b981'),
    dt(FONT_BOLD, 'Overall Window Frequency', 82, 220, 26, '#ffffff'),
    dt(FONT_MONO, '80.0%', 80, 282, 76, '#10b981'),
    dt(FONT_MONO, 'vs. 60.0%', 82, 382, 36, '#f59e0b'),
    dt(FONT_MONO_REG, 'Shows how often active', 82, 456, 20, '#cbd5e1'),
    dt(FONT_MONO_REG, 'steps appear across the', 82, 490, 20, '#cbd5e1'),
    dt(FONT_MONO_REG, 'full 10-step sample.', 82, 524, 20, '#cbd5e1'),

    // Right Summary Pillar: Consecutive Streak Length
    'drawbox=x=530:y=144:w=446:h=460:color=#081727@1.0:t=fill',
    'drawbox=x=530:y=144:w=446:h=460:color=#38bdf8@0.95:t=3',
    dt(FONT_MONO, 'PART 2 • STREAK LENGTH', 556, 176, 20, '#38bdf8'),
    dt(FONT_BOLD, 'Consecutive Run Clustering', 556, 220, 25, '#ffffff'),
    dt(FONT_MONO, '5-STEP', 554, 282, 74, '#38bdf8'),
    dt(FONT_MONO, 'vs. 2-STEP', 556, 382, 36, '#f59e0b'),
    dt(FONT_MONO_REG, 'Shows uninterrupted', 556, 456, 20, '#cbd5e1'),
    dt(FONT_MONO_REG, 'momentum of positive', 556, 490, 20, '#cbd5e1'),
    dt(FONT_MONO_REG, 'steps right in a row.', 556, 524, 20, '#cbd5e1'),

    // Combined Matrix Table Card (y=628..1090)
    'drawbox=x=56:y=628:w=920:h=462:color=#0a1320@1.0:t=fill',
    'drawbox=x=56:y=628:w=920:h=462:color=#38bdf8@0.95:t=3',
    'drawbox=x=56:y=628:w=920:h=58:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'WHY BOTH METRICS TELL THE COMPLETE STORY', 84, 646, 21, '#38bdf8'),

    // Table Rows
    'drawbox=x=84:y=710:w=864:h=96:color=#071d16@1.0:t=fill',
    'drawbox=x=84:y=710:w=864:h=96:color=#10b981@0.85:t=2',
    dt(FONT_MONO, 'SEQUENCE A', 110, 744, 24, '#10b981'),
    dt(FONT_MONO, '8 / 10 (80.0%)', 340, 744, 24, '#ffffff'),
    dt(FONT_MONO, '5-STEP STREAK', 640, 744, 24, '#38bdf8'),

    'drawbox=x=84:y=824:w=864:h=96:color=#0c1828@1.0:t=fill',
    'drawbox=x=84:y=824:w=864:h=96:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, ' BENCHMARK', 110, 858, 24, '#38bdf8'),
    dt(FONT_MONO, '7 / 10 (70.0%)', 340, 858, 24, '#ffffff'),
    dt(FONT_MONO, '3-STEP STREAK', 640, 858, 24, '#38bdf8'),

    'drawbox=x=84:y=938:w=864:h=96:color=#17130a@1.0:t=fill',
    'drawbox=x=84:y=938:w=864:h=96:color=#f59e0b@0.85:t=2',
    dt(FONT_MONO, 'SEQUENCE B', 110, 972, 24, '#f59e0b'),
    dt(FONT_MONO, '6 / 10 (60.0%)', 340, 972, 24, '#ffffff'),
    dt(FONT_MONO, '2-STEP STREAK', 640, 972, 24, '#f59e0b'),
  ];

  const fc = [
    `color=c=#050911:s=1032x1140:d=1[base]`,
    `[base]${draws.join(',')},pad=1160:1282:64:71:color=#050911,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', ['-y', '-filter_complex', fc, '-map', '[out]', '-frames:v', '1', stageOut]);
  return stageOut;
}

// ============================================================================
// STAGE 5 (00:25–00:28): Clean Mathematical Closing Frame
// ============================================================================
function buildStage5Closing() {
  const stageOut = path.join(TMP_DIR, 'stage5_closing_2320x2564.png');
  const pattern8of10 = [true, true, false, true, false, true, true, true, true, true];

  const draws = [
    'drawbox=x=32:y=24:w=968:h=1092:color=#070d17@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=1092:color=#10b981@1.0:t=3',

    // Top Sequence Recap Box
    'drawbox=x=56:y=52:w=920:h=290:color=#091422@1.0:t=fill',
    'drawbox=x=56:y=52:w=920:h=290:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, '10-OBSERVATION SEQUENCE MODEL  •  KEY TAKEAWAY', 84, 80, 21, '#38bdf8'),
    ...drawSequenceNodes(84, 134, pattern8of10, 62, 24, [5, 9]),
    dt(FONT_MONO, '8/10 Rolling Rate (80.0%)   +   5 Consecutive Active Steps', 84, 276, 22, '#10b981'),

    // Percentage Bars Trio (y=366..680)
    'drawbox=x=56:y=366:w=920:h=314:color=#09111d@1.0:t=fill',
    'drawbox=x=56:y=366:w=920:h=314:color=#334155@0.9:t=2',
    dt(FONT_MONO, 'SEQUENCE RATE & STREAK COMPARISON', 84, 396, 21, '#94a3b8'),
    ...drawPercentageBar(84, 442, 864, 56, 80, '#10b981', 'SEQUENCE A  •  8/10 HITS  •  5-STEP RUN', '80.0%'),
    ...drawPercentageBar(84, 518, 864, 56, 70, '#38bdf8', 'REFERENCE   •  7/10 HITS  •  3-STEP RUN', '70.0%'),
    ...drawPercentageBar(84, 594, 864, 56, 60, '#f59e0b', 'SEQUENCE B  •  6/10 HITS  •  2-STEP RUN', '60.0%'),

    // Closing Mathematical Hero Banner (y=708..1088)
    'drawbox=x=56:y=708:w=920:h=380:color=#071e16@1.0:t=fill',
    'drawbox=x=56:y=708:w=920:h=380:color=#10b981@1.0:t=3',
    dt(FONT_MONO, 'STATISTICAL LITERACY  •  N = 10 WINDOW', '(w-text_w)/2', 754, 22, '#10b981'),
    dt(FONT_BOLD, 'READ SEQUENCES AND', '(w-text_w)/2', 816, 48, '#ffffff'),
    dt(FONT_BOLD, 'RATES CLEARLY', '(w-text_w)/2', 882, 52, '#10b981'),
    'drawbox=x=216:y=958:w=600:h=4:color=#10b981@0.95:t=fill',
    dt(
      FONT_MONO_REG,
      'Rolling Hit Rate (%)   +   Consecutive Streak Length (Steps)',
      '(w-text_w)/2',
      996,
      21,
      '#cbd5e1'
    ),
  ];

  const fc = [
    `color=c=#050911:s=1032x1140:d=1[base]`,
    `[base]${draws.join(',')},pad=1160:1282:64:71:color=#050911,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', ['-y', '-filter_complex', fc, '-map', '[out]', '-frames:v', '1', stageOut]);
  return stageOut;
}

// ============================================================================
// PURE MATHEMATICAL 9:16 COVER IMAGE (1080x1920)
// ============================================================================
function buildMathematicalCoverImage() {
  const seqA = [true, true, false, true, false, true, true, true, true, true];
  const seqB = [true, false, true, false, true, false, true, false, true, true];

  const draws = [
    // Top Pill
    'drawbox=x=48:y=56:w=984:h=68:color=#0a1524@1.0:t=fill',
    'drawbox=x=48:y=56:w=984:h=68:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, '● STATISTICAL SEQUENCE ANALYSIS', 78, 78, 23, '#10b981'),
    dt(FONT_MONO, 'N = 10 WINDOW', 770, 78, 22, '#38bdf8'),

    // Main Cover Headlines
    dt(FONT_BOLD, 'STREAKS VS.', '(w-text_w)/2', 166, 68, '#ffffff'),
    dt(FONT_BOLD, 'ROLLING RATE', '(w-text_w)/2', 252, 68, '#10b981'),
    dt(FONT_MONO_REG, '10 Sequential Observations  •  Hit Rate (%)  •  Streak Length', '(w-text_w)/2', 344, 21, '#cbd5e1'),

    // Sequence A Card (y=404..860)
    'drawbox=x=48:y=404:w=984:h=440:color=#071d16@1.0:t=fill',
    'drawbox=x=48:y=404:w=984:h=440:color=#10b981@0.95:t=3',
    dt(FONT_MONO, 'SEQUENCE A  •  8 OUT OF 10 ACTIVE STEPS', 82, 438, 23, '#10b981'),
    dt(FONT_MONO, '80.0%', 80, 492, 86, '#10b981'),
    dt(FONT_MONO, '5-STEP STREAK', 470, 514, 54, '#38bdf8'),
    ...drawSequenceNodes(92, 616, seqA, 64, 24, [5, 9]),
    ...drawPercentageBar(92, 748, 896, 62, 80, '#10b981', 'ROLLING HIT RATE: 8 / 10', '80.0%'),

    // Sequence B Card (y=880..1336)
    'drawbox=x=48:y=880:w=984:h=440:color=#17130a@1.0:t=fill',
    'drawbox=x=48:y=880:w=984:h=440:color=#f59e0b@0.95:t=3',
    dt(FONT_MONO, 'SEQUENCE B  •  6 OUT OF 10 ACTIVE STEPS', 82, 914, 23, '#f59e0b'),
    dt(FONT_MONO, '60.0%', 80, 968, 86, '#f59e0b'),
    dt(FONT_MONO, '2-STEP STREAK', 470, 990, 54, '#ffffff'),
    ...drawSequenceNodes(92, 1092, seqB, 64, 24, [8, 9]),
    ...drawPercentageBar(92, 1224, 896, 62, 60, '#f59e0b', 'ROLLING HIT RATE: 6 / 10', '60.0%'),

    // Two Metric Summary Cards (y=1370..1650)
    'drawbox=x=48:y=1370:w=476:h=260:color=#081828@1.0:t=fill',
    'drawbox=x=48:y=1370:w=476:h=260:color=#38bdf8@0.9:t=3',
    dt(FONT_MONO, 'METRIC 01', 80, 1404, 21, '#38bdf8'),
    dt(FONT_BOLD, 'Rolling Hit Rate', 80, 1448, 32, '#ffffff'),
    dt(FONT_MONO, '80% / 70% / 60%', 80, 1514, 36, '#38bdf8'),
    dt(FONT_MONO_REG, 'Total frequency across 10 steps', 80, 1578, 19, '#cbd5e1'),

    'drawbox=x=556:y=1370:w=476:h=260:color=#071e16@1.0:t=fill',
    'drawbox=x=556:y=1370:w=476:h=260:color=#10b981@0.9:t=3',
    dt(FONT_MONO, 'METRIC 02', 588, 1404, 21, '#10b981'),
    dt(FONT_BOLD, 'Streak Length', 588, 1448, 32, '#ffffff'),
    dt(FONT_MONO, '5-Step vs 2-Step', 588, 1514, 36, '#10b981'),
    dt(FONT_MONO_REG, 'Consecutive positive steps', 588, 1578, 19, '#cbd5e1'),

    // Footer Banner
    'drawbox=x=48:y=1668:w=984:h=192:color=#081523@1.0:t=fill',
    'drawbox=x=48:y=1668:w=984:h=192:color=#10b981@0.95:t=3',
    dt(FONT_BOLD, 'READ SEQUENCES AND RATES CLEARLY', '(w-text_w)/2', 1712, 36, '#ffffff'),
    dt(FONT_MONO_REG, 'MATHEMATICAL SEQUENCE & STREAK DISTRIBUTION', '(w-text_w)/2', 1784, 22, '#10b981'),
  ];

  const fc = [
    `color=c=#050a12:s=1080x1920:d=1[bg]`,
    `[bg]${draws.join(',')}[out]`,
  ].join(';');

  execFileSync('ffmpeg', ['-y', '-filter_complex', fc, '-map', '[out]', '-frames:v', '1', OUT_COVER]);
}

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
  captionLine2,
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
        'drawbox=x=20:y=276:w=1040:h=1148:color=#10b981@0.75:t=3',

        // Mathematical Top Bar (Zero brand/URL, pure mathematical telemetry)
        'drawbox=x=36:y=36:w=1008:h=58:color=#0b1523@1.0:t=fill',
        'drawbox=x=36:y=36:w=1008:h=58:color=#1e3148@1.0:t=2',
        dt(FONT_MONO, '● SEQUENCE METRICS (N = 10)', 60, 55, 21, '#10b981'),
        dt(FONT_MONO, sectionPill, 1020 - sectionPill.length * 12, 56, 19, '#38bdf8'),

        // Main Bold 9:16 Callout Headline & Sub-headline
        dt(FONT_BOLD, topHeadline, '(w-text_w)/2', 122, 36, '#ffffff'),
        dt(FONT_MONO, topSub, '(w-text_w)/2', 184, 21, '#10b981'),
        'drawbox=x=190:y=232:w=700:h=4:color=#10b981@0.85:t=fill',

        // Bottom HUD frame (y=1435..1920)
        'drawbox=x=0:y=1435:w=1080:h=485:color=#050a12@0.98:t=fill',

        // Two mobile-readable Data Callout Cards (y=1455..1615)
        'drawbox=x=36:y=1455:w=492:h=152:color=#0a1422@1.0:t=fill',
        'drawbox=x=36:y=1455:w=492:h=152:color=#38bdf8@0.75:t=2',
        dt(FONT_BOLD, metricLeftTitle, 60, 1480, 18, '#94a3b8'),
        dt(FONT_MONO, metricLeftVal, 60, 1522, 26, '#38bdf8'),

        'drawbox=x=552:y=1455:w=492:h=152:color=#081f17@1.0:t=fill',
        'drawbox=x=552:y=1455:w=492:h=152:color=#10b981@0.85:t=2',
        dt(FONT_BOLD, metricRightTitle, 576, 1480, 18, '#94a3b8'),
        dt(FONT_MONO, metricRightVal, 576, 1522, 26, '#10b981'),

        // Spoken Voiceover Subtitle Box (y=1635..1815)
        'drawbox=x=36:y=1635:w=1008:h=176:color=#0b1320@1.0:t=fill',
        'drawbox=x=36:y=1635:w=1008:h=176:color=#243752@1.0:t=2',
        dt(FONT_BOLD, captionLine1, '(w-text_w)/2', 1672, 25, '#ffffff'),
        dt(FONT_BOLD, captionLine2, '(w-text_w)/2', 1726, 25, '#10b981'),

        // Pure Mathematical Footer Bar (Zero brand or URL)
        dt(
          FONT_MONO,
          '10-STEP OBSERVATION WINDOW  •  ROLLING HIT RATE  •  STREAK LENGTH',
          '(w-text_w)/2',
          1848,
          17,
          '#94a3b8'
        ),
      ].join(',') +
      `[vout]`,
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
    segOut,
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
    filePath,
  ]).toString();
  return parseFloat(out.trim()) || 4.5;
}

async function synthesizeMainVoiceover() {
  const sentenceTexts = [
    'Looking at a sequence of ten observations gives two useful statistical numbers.',
    'First is the overall hit rate, like eight out of ten or eighty percent.',
    'Second is the streak length, showing how many positive steps happen right in a row.',
    'One sequence can have eighty percent overall with a five-step run, while another sits at sixty percent.',
    'Comparing both keeps sequence data clear and easy to read.',
  ];

  const synthesized = [];

  for (let i = 0; i < sentenceTexts.length; i++) {
    const text = sentenceTexts[i];
    const rawPath = path.join(TMP_DIR, `vo_raw_${i}.mp3`);

    if (!fs.existsSync(rawPath) || fs.statSync(rawPath).size < 500) {
      let buf = null;
      // Official British Studio Voice (en_uk_003) agreed with the user
      for (const ukVoice of ['en_uk_003', 'en_uk_003', 'en_uk_003', 'en_uk_001']) {
        try {
          const res = await fetch('https://tiktok-tts.weilnet.workers.dev/api/generation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, voice: ukVoice }),
          });
          if (res.ok) {
            const j = await res.json();
            if (j?.data && j.data.length > 500) {
              buf = Buffer.from(j.data, 'base64');
              break;
            }
          }
        } catch {
          // retry en_uk_003
        }
      }

      if (buf) {
        fs.writeFileSync(rawPath, buf);
      } else {
        execFileSync('ffmpeg', [
          '-y',
          '-f',
          'lavfi',
          '-i',
          `flite=text='${text.replace(/'/g, '')}':voice=rms`,
          '-t',
          '4.5',
          rawPath,
        ]);
      }
    }

    // 100% NATURAL SPEAKER TEMPO (atempo=1.00 — pure studio voice, gentle leading/trailing silence trim)
    const pacedPath = path.join(TMP_DIR, `vo_natural_${i}.wav`);
    execFileSync('ffmpeg', [
      '-y',
      '-i',
      rawPath,
      '-af',
      'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_duration=0.02:start_threshold=-45dB,areverse,aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo',
      pacedPath,
    ]);

    const dur = getAudioDurationSec(pacedPath);
    synthesized.push({ path: pacedPath, dur, text });
  }

  return synthesized;
}

async function main() {
  console.log('Building 5 pure mathematical sequence stages (2320x2564)...');
  const stage1 = buildStage1Hook();
  const stage2 = buildStage2Sequence80();
  const stage3 = buildStage3Comparison();
  const stage4 = buildStage4Summary();
  const stage5 = buildStage5Closing();

  console.log('Building pure mathematical 9:16 cover (1080x1920)...');
  buildMathematicalCoverImage();

  console.log('Synthesizing English voiceover with official main voice (en_uk_003) at natural 1.00x tempo...');
  const voSentences = await synthesizeMainVoiceover();

  const totalSpeechDur = voSentences.reduce((acc, s) => acc + s.dur, 0);
  console.log(
    'Individual natural sentence durations:',
    voSentences.map((s, idx) => `#${idx + 1}: ${s.dur.toFixed(2)}s`).join(', '),
    `| Total raw speech: ${totalSpeechDur.toFixed(2)}s`
  );

  // Target total video duration is 28.00s (or natural speech + tiny breaths if speech is slightly over 28s)
  const targetTotalSec = Math.max(28.0, Number((totalSpeechDur + 1.2).toFixed(2)));

  // 8 camera movements (3-4 seconds each) across the 5 shots in the 28s Shot Plan:
  // Shot 1 (00:00-00:04): 4.0s
  // Shot 2 (00:04-00:11): 7.0s -> split into 2A (3.5s: 8/10 = 80.0%) and 2B (3.5s: 5 consecutive steps streak)
  // Shot 3 (00:11-00:19): 8.0s -> split into 3A (4.0s: Sequence A 80%, 5-step) and 3B (4.0s: Sequence B 60%, 2-step)
  // Shot 4 (00:19-00:25): 6.0s -> split into 4A (3.0s: Rolling rate vs streak pillars) and 4B (3.0s: Combined matrix)
  // Shot 5 (00:25-00:28): 3.0s -> Closing frame ("Read sequences and rates clearly")
  const scaleFactor = targetTotalSec / 28.0;
  const s1Dur = Number((4.0 * scaleFactor).toFixed(2));
  const s2ADur = Number((3.5 * scaleFactor).toFixed(2));
  const s2BDur = Number((3.5 * scaleFactor).toFixed(2));
  const s3ADur = Number((4.0 * scaleFactor).toFixed(2));
  const s3BDur = Number((4.0 * scaleFactor).toFixed(2));
  const s4ADur = Number((3.0 * scaleFactor).toFixed(2));
  const s4BDur = Number((3.0 * scaleFactor).toFixed(2));
  const s5Dur = Number(
    (targetTotalSec - (s1Dur + s2ADur + s2BDur + s3ADur + s3BDur + s4ADur + s4BDur)).toFixed(2)
  );

  const segments = [
    // 00:00–00:04: Hook ("STREAKS VS. ROLLING RATE") zooming onto a 10-step sequence bar
    {
      segIdx: 0,
      inputImg: stage1,
      durationSec: s1Dur,
      zExpr: `1.06+0.14*(on/${Math.round(s1Dur * 30)})`,
      xExpr: `70+110*(on/${Math.round(s1Dur * 30)})`,
      yExpr: `60+80*(on/${Math.round(s1Dur * 30)})`,
      sectionPill: '00:00 - 00:04 • HOOK',
      topHeadline: 'STREAKS VS. ROLLING RATE',
      topSub: '10 SEQUENTIAL OBSERVATIONS • TWO CORE METRICS',
      metricLeftTitle: 'OBSERVATION WINDOW',
      metricLeftVal: 'N = 10 Sequential Steps',
      metricRightTitle: 'DUAL READOUT',
      metricRightVal: 'Hit Rate (%) + Streak',
      captionLine1: '"Looking at a sequence of ten observations',
      captionLine2: 'gives two useful statistical numbers."',
    },
    // 00:04–00:07.5: Zoom into 8/10 hits (80.0%) overall hit rate
    {
      segIdx: 1,
      inputImg: stage2,
      durationSec: s2ADur,
      zExpr: `1.10+0.14*(on/${Math.round(s2ADur * 30)})`,
      xExpr: `60+90*(on/${Math.round(s2ADur * 30)})`,
      yExpr: `180+140*(on/${Math.round(s2ADur * 30)})`,
      sectionPill: '00:04 - 00:08 • HIT RATE',
      topHeadline: '8 OUT OF 10 HITS = 80.0% RATE',
      topSub: 'OVERALL ROLLING FREQUENCY ACROSS 10 STEPS',
      metricLeftTitle: 'ACTIVE OBSERVATIONS',
      metricLeftVal: '8 Positive of 10 Steps',
      metricRightTitle: 'ROLLING HIT RATE',
      metricRightVal: '80.0% Overall Rate',
      captionLine1: '"First is the overall hit rate, like eight',
      captionLine2: 'out of ten or eighty percent."',
    },
    // 00:07.5–00:11: Highlight how 5 consecutive hits form a streak inside the window
    {
      segIdx: 2,
      inputImg: stage2,
      durationSec: s2BDur,
      zExpr: `1.22-0.06*(on/${Math.round(s2BDur * 30)})`,
      xExpr: `240+110*(on/${Math.round(s2BDur * 30)})`,
      yExpr: `100+90*(on/${Math.round(s2BDur * 30)})`,
      sectionPill: '00:08 - 00:11 • STREAK LENGTH',
      topHeadline: '5 CONSECUTIVE STEPS IN A ROW',
      topSub: 'ACTIVE RUN FROM STEP S6 THROUGH STEP S10',
      metricLeftTitle: 'STREAK WINDOW',
      metricLeftVal: 'Steps S6 -> S10 Active',
      metricRightTitle: 'STREAK LENGTH',
      metricRightVal: '5 Consecutive Steps',
      captionLine1: '"Second is the streak length, showing how many',
      captionLine2: 'positive steps happen right in a row."',
    },
    // 00:11–00:15: Comparison Part 1 — Sequence A (8/10 = 80.0%, 5-step streak)
    {
      segIdx: 3,
      inputImg: stage3,
      durationSec: s3ADur,
      zExpr: `1.10+0.14*(on/${Math.round(s3ADur * 30)})`,
      xExpr: `80+110*(on/${Math.round(s3ADur * 30)})`,
      yExpr: `60+70*(on/${Math.round(s3ADur * 30)})`,
      sectionPill: '00:11 - 00:15 • SEQUENCE A',
      topHeadline: 'SEQUENCE A: 80.0% & 5-STEP RUN',
      topSub: '8 OF 10 POSITIVE STEPS • 5 CONSECUTIVE ACTIVE',
      metricLeftTitle: 'SEQUENCE A RATE',
      metricLeftVal: '8 / 10  (80.0% Rate)',
      metricRightTitle: 'SEQUENCE A STREAK',
      metricRightVal: '5-Step Active Run',
      captionLine1: '"One sequence can have eighty percent overall',
      captionLine2: 'with a five-step run..."',
    },
    // 00:15–00:19: Comparison Part 2 — Sequence B (6/10 = 60.0%, 2-step streak)
    {
      segIdx: 4,
      inputImg: stage3,
      durationSec: s3BDur,
      zExpr: `1.16+0.08*(on/${Math.round(s3BDur * 30)})`,
      xExpr: `160-60*(on/${Math.round(s3BDur * 30)})`,
      yExpr: `280+140*(on/${Math.round(s3BDur * 30)})`,
      sectionPill: '00:15 - 00:19 • SEQUENCE B',
      topHeadline: 'SEQUENCE B: 60.0% & 2-STEP RUN',
      topSub: '6 OF 10 POSITIVE STEPS • 2 CONSECUTIVE ACTIVE',
      metricLeftTitle: 'SEQUENCE A (80.0%)',
      metricLeftVal: '8/10  •  5-Step Streak',
      metricRightTitle: 'SEQUENCE B (60.0%)',
      metricRightVal: '6/10  •  2-Step Streak',
      captionLine1: '"...while another sits at sixty percent',
      captionLine2: 'with a two-step run."',
    },
    // 00:19–00:22: Summary Card Part 1 — Rolling Rate vs Streak Length Pillars
    {
      segIdx: 5,
      inputImg: stage4,
      durationSec: s4ADur,
      zExpr: `1.08+0.14*(on/${Math.round(s4ADur * 30)})`,
      xExpr: `80+120*(on/${Math.round(s4ADur * 30)})`,
      yExpr: `70+90*(on/${Math.round(s4ADur * 30)})`,
      sectionPill: '00:19 - 00:22 • SUMMARY',
      topHeadline: 'FREQUENCY + CLUSTERING STORY',
      topSub: 'TOTAL HIT RATE & STREAK LENGTH WORK TOGETHER',
      metricLeftTitle: 'TOTAL FREQUENCY',
      metricLeftVal: '80.0% vs. 60.0% Rate',
      metricRightTitle: 'STEP CLUSTERING',
      metricRightVal: '5-Step vs. 2-Step Run',
      captionLine1: '"Comparing both overall hit rate and streak',
      captionLine2: 'length tells the full statistical story."',
    },
    // 00:22–00:25: Summary Card Part 2 — Zoom onto Combined Matrix Table
    {
      segIdx: 6,
      inputImg: stage4,
      durationSec: s4BDur,
      zExpr: `1.18+0.08*(on/${Math.round(s4BDur * 30)})`,
      xExpr: `140-50*(on/${Math.round(s4BDur * 30)})`,
      yExpr: `300+110*(on/${Math.round(s4BDur * 30)})`,
      sectionPill: '00:22 - 00:25 • MATRIX',
      topHeadline: '80% / 70% / 60% BENCHMARK TABLE',
      topSub: 'COMPARING ROLLING RATES & CONSECUTIVE RUNS',
      metricLeftTitle: 'HIGH CONSISTENCY',
      metricLeftVal: '80.0%  (5-Step Run)',
      metricRightTitle: 'MODERATE WINDOW',
      metricRightVal: '60.0%  (2-Step Run)',
      captionLine1: '"Comparing both keeps sequence data',
      captionLine2: 'clear and easy to read."',
    },
    // 00:25–00:28: Clean Mathematical Closing Frame ("Read sequences and rates clearly")
    {
      segIdx: 7,
      inputImg: stage5,
      durationSec: s5Dur,
      zExpr: `1.16-0.08*(on/${Math.round(s5Dur * 30)})`,
      xExpr: `160-60*(on/${Math.round(s5Dur * 30)})`,
      yExpr: `240-70*(on/${Math.round(s5Dur * 30)})`,
      sectionPill: '00:25 - 00:28 • SUMMARY',
      topHeadline: 'READ SEQUENCES AND RATES CLEARLY',
      topSub: '10 OBSERVATIONS • ROLLING RATE • STREAK LENGTH',
      metricLeftTitle: 'ROLLING HIT RATE',
      metricLeftVal: '8 / 10 = 80.0%',
      metricRightTitle: 'CONSECUTIVE RUN',
      metricRightVal: '5 Active Steps in a Row',
      captionLine1: '"Comparing both keeps sequence data',
      captionLine2: 'clear and easy to read."',
    },
  ];

  const silentMp4 = path.join(TMP_DIR, 'silent_math_28s.mp4');
  const segFiles = [];
  for (const seg of segments) {
    console.log('Rendering segment', seg.segIdx, seg.topHeadline, `(${seg.durationSec}s)`);
    segFiles.push(render916Segment(seg));
  }

  const concatTxt = path.join(TMP_DIR, 'segments_math_28s.txt');
  fs.writeFileSync(
    concatTxt,
    segFiles.map((f) => `file '${f}'`).join('\n'),
    'utf8'
  );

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
    silentMp4,
  ]);

  // Pace the 5 voiceover sentences evenly across ~0.15s..27.4s so speech finishes cleanly with zero dead air in 00:26-00:28!
  const gapBetweenSentences = Math.max(
    0.18,
    (targetTotalSec - 0.55 - totalSpeechDur) / (voSentences.length - 1)
  );

  const shotStartTimes = [];
  let cursor = 0.15;
  for (let i = 0; i < voSentences.length; i++) {
    shotStartTimes.push(Number(cursor.toFixed(2)));
    cursor += voSentences[i].dur + gapBetweenSentences;
  }

  const inputArgs = ['-y', '-i', silentMp4];
  const filterParts = [];
  const mixLabels = [];

  voSentences.forEach((v, idx) => {
    const startSec = shotStartTimes[idx];
    const delayMs = Math.round(startSec * 1000);
    console.log(
      `Voiceover sentence ${idx + 1}: start=${startSec.toFixed(2)}s, dur=${v.dur.toFixed(2)}s, end=${(
        startSec + v.dur
      ).toFixed(2)}s`
    );
    inputArgs.push('-i', v.path);
    filterParts.push(`[${idx + 1}:a]adelay=${delayMs}|${delayMs},volume=2.2[vo${idx}]`);
    mixLabels.push(`[vo${idx}]`);
  });

  // Subtle low-level harmonic synth bed (-34dB) + voiceover so the 28.0s audio track has zero silent dead air
  filterParts.push(
    `aevalsrc='0.012*sin(2*PI*110*t)+0.008*sin(2*PI*165*t)+0.006*sin(2*PI*220*t)':s=44100:c=stereo:d=${targetTotalSec}[bed]`
  );
  filterParts.push(
    `${mixLabels.join('')}[bed]amix=inputs=${
      voSentences.length + 1
    }:duration=first:dropout_transition=0:normalize=0,afade=t=out:st=${(
      targetTotalSec - 0.45
    ).toFixed(2)}:d=0.42,atrim=0:${targetTotalSec}[aout]`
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
    targetTotalSec.toFixed(2),
    '-c:v',
    'copy',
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
    OUT_MP4,
  ]);

  const stat = fs.statSync(OUT_MP4);
  console.log(
    'Successfully generated 28s Mathematical 9:16 MP4:',
    OUT_MP4,
    'Duration:',
    targetTotalSec,
    's, Size:',
    stat.size,
    'bytes'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
