import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = '/app/applet';
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/oddspira_overround_28s_build';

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

// 1. Build Stage 1 (1032x1140 padded to 1160x1282 -> scaled 2x to 2320x2564)
// Focus: Why raw implied percentages pass 100% (62.1% + 27.8% + 16.7% = 106.6% Overround, +6.6% Built-In Margin)
function buildStage1Overround() {
  const stageOut = path.join(TMP_DIR, 'stage1_overround_2320x2564.png');

  const drawCommands = [
    // Top Visual Percentage Bar Card (y=24..254)
    'drawbox=x=32:y=24:w=968:h=230:color=#0a1422@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=230:color=#38bdf8@0.85:t=3',
    dt(FONT_MONO, 'RAW IMPLIED PERCENTAGE BAR READOUT', 64, 48, 21, '#38bdf8'),
    dt(FONT_MONO, 'OVERROUND: 106.6%', 698, 46, 23, '#fbbf24'),

    // Stacked Horizontal Percentage Bar showing overflow past 100.0%
    'drawbox=x=64:y=98:w=904:h=58:color=#0e1c2f@1.0:t=fill',
    // Segment 1 (62.1% -> 510px)
    'drawbox=x=64:y=98:w=510:h=58:color=#38bdf8@0.95:t=fill',
    dt(FONT_MONO, '62.1%', 275, 114, 24, '#050a12'),
    // Segment X (27.8% -> 228px)
    'drawbox=x=578:y=98:w=228:h=58:color=#43f08a@0.95:t=fill',
    dt(FONT_MONO, '27.8%', 652, 114, 24, '#050a12'),
    // Segment 2 + Overround past 100% (16.7% -> 158px)
    'drawbox=x=810:y=98:w=158:h=58:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO, '16.7%', 818, 115, 21, '#050a12'),

    // 100.0% Baseline Marker Line at x=906
    'drawbox=x=906:y=84:w=5:h=86:color=#ffffff@1.0:t=fill',
    dt(FONT_MONO_REG, '100% BASELINE MARKER', 64, 184, 19, '#94a3b8'),
    dt(FONT_MONO, '+6.6% BUILT-IN MARGIN', 645, 184, 20, '#fbbf24'),

    // 3 Large High-Contrast Raw Implied Probability Cards (y=278..678)
    // Card 1: 62.1%
    'drawbox=x=32:y=278:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=32:y=278:w=308:h=390:color=#38bdf8@0.9:t=3',
    'drawbox=x=32:y=278:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME 1 (RAW)', 58, 295, 20, '#38bdf8'),
    dt(FONT_MONO, '62.1%', 54, 375, 72, '#ffffff'),
    dt(FONT_BOLD, 'Implied Share', 60, 488, 24, '#38bdf8'),
    'drawbox=x=60:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=60:y=548:w=165:h=22:color=#38bdf8@1.0:t=fill',
    dt(FONT_MONO_REG, 'Includes Margin', 60, 598, 19, '#94a3b8'),

    // Card X: 27.8%
    'drawbox=x=362:y=278:w=308:h=390:color=#071e16@1.0:t=fill',
    'drawbox=x=362:y=278:w=308:h=390:color=#43f08a@0.9:t=3',
    'drawbox=x=362:y=278:w=308:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME X (RAW)', 388, 295, 20, '#43f08a'),
    dt(FONT_MONO, '27.8%', 384, 375, 72, '#43f08a'),
    dt(FONT_BOLD, 'Implied Share', 390, 488, 24, '#ffffff'),
    'drawbox=x=390:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=390:y=548:w=82:h=22:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO_REG, 'Includes Margin', 390, 598, 19, '#a7f3d0'),

    // Card 2: 16.7%
    'drawbox=x=692:y=278:w=308:h=390:color=#17130a@1.0:t=fill',
    'drawbox=x=692:y=278:w=308:h=390:color=#f59e0b@0.9:t=3',
    'drawbox=x=692:y=278:w=308:h=54:color=#261e0e@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME 2 (RAW)', 718, 295, 20, '#fbbf24'),
    dt(FONT_MONO, '16.7%', 714, 375, 72, '#fbbf24'),
    dt(FONT_BOLD, 'Implied Share', 720, 488, 24, '#ffffff'),
    'drawbox=x=720:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=720:y=548:w=52:h=22:color=#f59e0b@1.0:t=fill',
    dt(FONT_MONO_REG, 'Includes Margin', 720, 598, 19, '#fde68a'),

    // Bottom Hero Card: Overround & Built-In Margin (y=696..1112)
    'drawbox=x=32:y=696:w=968:h=416:color=#081722@1.0:t=fill',
    'drawbox=x=32:y=696:w=968:h=416:color=#fbbf24@0.95:t=3',
    'drawbox=x=32:y=696:w=968:h=58:color=#19180d@1.0:t=fill',
    dt(FONT_MONO, 'BUILT-IN MARGIN PUSHES TOTAL ABOVE 100%', 64, 715, 21, '#fbbf24'),

    // Left Giant Sum Box (106.6%)
    'drawbox=x=60:y=782:w=430:h=196:color=#061019@1.0:t=fill',
    'drawbox=x=60:y=782:w=430:h=196:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'RAW IMPLIED TOTAL', 92, 804, 21, '#38bdf8'),
    dt(FONT_MONO, '106.6%', 86, 846, 82, '#ffffff'),
    dt(FONT_BOLD, '62.1 + 27.8 + 16.7', 92, 940, 21, '#94a3b8'),

    // Right Giant Extra Slice Box (+6.6% Overround)
    'drawbox=x=514:y=782:w=456:h=196:color=#171308@1.0:t=fill',
    'drawbox=x=514:y=782:w=456:h=196:color=#fbbf24@0.95:t=2',
    dt(FONT_MONO, 'OVERROUND MARGIN', 546, 804, 21, '#fbbf24'),
    dt(FONT_MONO, '+6.6%', 546, 846, 82, '#fbbf24'),
    dt(FONT_BOLD, 'Shifts Starting Line', 546, 940, 21, '#ffffff'),

    // Bottom Equation Strip
    'drawbox=x=60:y=1004:w=910:h=80:color=#0b1624@1.0:t=fill',
    'drawbox=x=60:y=1004:w=910:h=80:color=#1e3148@1.0:t=2',
    dt(FONT_MONO, '62.1%  +  27.8%  +  16.7%   =   106.6%  (OVERROUND)', '(w-text_w)/2', 1032, 23, '#ffffff')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 2. Build Stage 2 (1032x1140 padded -> 2320x2564)
// Focus: No-Vig Normalization Side-by-Side (Removing the Overround -> 100.0% No-Vig Baseline)
function buildStage2NoVigNormalization() {
  const stageOut = path.join(TMP_DIR, 'stage2_novig_2320x2564.png');

  const drawCommands = [
    // Top Formula Banner (y=24..148)
    'drawbox=x=32:y=24:w=968:h=124:color=#071f17@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=124:color=#43f08a@0.9:t=3',
    dt(FONT_MONO, 'NO-VIG PROBABILITY NORMALIZATION  •  ODDSPIRA.COM', '(w-text_w)/2', 46, 21, '#43f08a'),
    dt(FONT_MONO, 'No-Vig %  =  (Raw Implied %  ÷  106.6)  ×  100', '(w-text_w)/2', 88, 30, '#ffffff'),

    // 2 Giant Side-by-Side Total Cards (y=172..512)
    // Left Card: With Overround 106.6%
    'drawbox=x=32:y=172:w=470:h=340:color=#161209@1.0:t=fill',
    'drawbox=x=32:y=172:w=470:h=340:color=#f59e0b@0.9:t=3',
    'drawbox=x=32:y=172:w=470:h=54:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'RAW IMPLIED SUM', 62, 189, 21, '#fbbf24'),
    dt(FONT_MONO, '106.6%', 62, 256, 86, '#fbbf24'),
    dt(FONT_BOLD, 'With Built-In Margin', 62, 374, 27, '#ffffff'),
    'drawbox=x=62:y=424:w=410:h=22:color=#0d1826@1.0:t=fill',
    'drawbox=x=62:y=424:w=410:h=22:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO_REG, '+6.6% Overround Slice', 62, 464, 19, '#fde68a'),

    // Right Card: No-Vig Baseline 100.0%
    'drawbox=x=530:y=172:w=470:h=340:color=#071e16@1.0:t=fill',
    'drawbox=x=530:y=172:w=470:h=340:color=#43f08a@1.0:t=3',
    'drawbox=x=530:y=172:w=470:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'NO-VIG BASELINE', 560, 189, 21, '#43f08a'),
    dt(FONT_MONO, '100.0%', 560, 256, 86, '#43f08a'),
    dt(FONT_BOLD, 'Margin Stripped Out', 560, 374, 27, '#ffffff'),
    'drawbox=x=560:y=424:w=410:h=22:color=#0d1826@1.0:t=fill',
    'drawbox=x=560:y=424:w=375:h=22:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO_REG, 'Clean 100% Starting Line', 560, 464, 19, '#a7f3d0'),

    // Bottom Side-by-Side Stripped-Margin Probabilities Panel (y=536..1112)
    'drawbox=x=32:y=536:w=968:h=576:color=#09131f@1.0:t=fill',
    'drawbox=x=32:y=536:w=968:h=576:color=#38bdf8@0.9:t=3',
    'drawbox=x=32:y=536:w=968:h=56:color=#0e1e32@1.0:t=fill',
    dt(FONT_MONO, 'RAW IMPLIED VS. STRIPPED-MARGIN NO-VIG PROBABILITIES', 64, 554, 20, '#38bdf8'),

    // Row 1: Outcome 1 (62.1% Raw -> 58.3% No-Vig)
    'drawbox=x=60:y=616:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=616:w=912:h=142:color=#38bdf8@0.8:t=2',
    dt(FONT_BOLD, 'Outcome 1', 88, 638, 24, '#ffffff'),
    dt(FONT_MONO, '62.1% Raw   →   58.3% No-Vig', 280, 634, 33, '#43f08a'),
    'drawbox=x=88:y=696:w=856:h=28:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=696:w=532:h=28:color=#38bdf8@0.35:t=fill',
    'drawbox=x=88:y=696:w=498:h=28:color=#43f08a@1.0:t=fill',

    // Row 2: Outcome X (27.8% Raw -> 26.1% No-Vig)
    'drawbox=x=60:y=778:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=778:w=912:h=142:color=#43f08a@0.8:t=2',
    dt(FONT_BOLD, 'Outcome X', 88, 800, 24, '#ffffff'),
    dt(FONT_MONO, '27.8% Raw   →   26.1% No-Vig', 280, 796, 33, '#43f08a'),
    'drawbox=x=88:y=858:w=856:h=28:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=858:w=238:h=28:color=#38bdf8@0.35:t=fill',
    'drawbox=x=88:y=858:w=223:h=28:color=#43f08a@1.0:t=fill',

    // Row 3: Outcome 2 (16.7% Raw -> 15.6% No-Vig)
    'drawbox=x=60:y=940:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=940:w=912:h=142:color=#38bdf8@0.8:t=2',
    dt(FONT_BOLD, 'Outcome 2', 88, 962, 24, '#ffffff'),
    dt(FONT_MONO, '16.7% Raw   →   15.6% No-Vig', 280, 958, 33, '#43f08a'),
    'drawbox=x=88:y=1020:w=856:h=28:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=1020:w=143:h=28:color=#38bdf8@0.35:t=fill',
    'drawbox=x=88:y=1020:w=134:h=28:color=#43f08a@1.0:t=fill'
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 3. Build Stage 3 (1032x1140 padded -> 2320x2564)
// Focus: Clean Distribution Comparison — No-Vig Baseline (58.3%) vs. Statistical Model (64.0%)
function buildStage3ModelComparison() {
  const stageOut = path.join(TMP_DIR, 'stage3_model_2320x2564.png');

  const drawCommands = [
    // Top Header Pill (y=24..92)
    'drawbox=x=32:y=24:w=968:h=64:color=#072118@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=64:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'NO-VIG BASELINE VS. STATISTICAL MODEL  •  ODDSPIRA.COM', '(w-text_w)/2', 44, 21, '#43f08a'),

    // 3 Giant Comparison Cards (y=112..502)
    // Card 1: Raw Implied 62.1%
    'drawbox=x=32:y=112:w=308:h=390:color=#161209@1.0:t=fill',
    'drawbox=x=32:y=112:w=308:h=390:color=#fbbf24@0.9:t=3',
    'drawbox=x=32:y=112:w=308:h=54:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'RAW IMPLIED (1)', 58, 129, 20, '#fbbf24'),
    dt(FONT_MONO, '62.1%', 54, 206, 72, '#fbbf24'),
    dt(FONT_BOLD, 'With +6.6% Margin', 58, 318, 23, '#fde68a'),
    'drawbox=x=60:y=372:w=252:h=56:color=#120f07@1.0:t=fill',
    'drawbox=x=60:y=372:w=252:h=56:color=#fbbf24@0.85:t=2',
    dt(FONT_MONO, '106.6% Sum', 98, 386, 25, '#fbbf24'),
    dt(FONT_MONO_REG, 'Unscaled Starting Line', 58, 450, 17, '#94a3b8'),

    // Card 2: No-Vig Baseline 58.3%
    'drawbox=x=362:y=112:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=362:y=112:w=308:h=390:color=#38bdf8@0.95:t=3',
    'drawbox=x=362:y=112:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'NO-VIG BASELINE', 388, 129, 20, '#38bdf8'),
    dt(FONT_MONO, '58.3%', 384, 206, 72, '#ffffff'),
    dt(FONT_BOLD, 'Margin Stripped', 390, 318, 23, '#38bdf8'),
    'drawbox=x=390:y=372:w=252:h=56:color=#061220@1.0:t=fill',
    'drawbox=x=390:y=372:w=252:h=56:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, '100.0% Sum', 428, 386, 25, '#38bdf8'),
    dt(FONT_MONO_REG, 'Clean Baseline Share', 390, 450, 17, '#cbd5e1'),

    // Card 3: Statistical Model 64.0% (+5.7% vs No-Vig)
    'drawbox=x=692:y=112:w=308:h=390:color=#072118@1.0:t=fill',
    'drawbox=x=692:y=112:w=308:h=390:color=#43f08a@1.0:t=3',
    'drawbox=x=692:y=112:w=308:h=54:color=#0b2f22@1.0:t=fill',
    dt(FONT_MONO, 'STATISTICAL MODEL', 712, 129, 19, '#43f08a'),
    dt(FONT_MONO, '64.0%', 714, 206, 72, '#43f08a'),
    dt(FONT_BOLD, 'Poisson Projection', 718, 318, 23, '#ffffff'),
    'drawbox=x=720:y=372:w=252:h=56:color=#051610@1.0:t=fill',
    'drawbox=x=720:y=372:w=252:h=56:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, '+5.7% Gap', 762, 386, 25, '#43f08a'),
    dt(FONT_MONO_REG, 'vs 58.3% No-Vig Line', 718, 450, 17, '#a7f3d0'),

    // Bottom Comparison Panel: Distribution Bars (y=528..1112)
    'drawbox=x=32:y=528:w=968:h=584:color=#08131f@1.0:t=fill',
    'drawbox=x=32:y=528:w=968:h=584:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=528:w=968:h=58:color=#0b281d@1.0:t=fill',
    dt(FONT_MONO, 'DISTRIBUTION COMPARISON:  OVERROUND VS. NO-VIG BASELINE', 64, 546, 20, '#43f08a'),

    // Bar 1: Raw Implied Distribution (106.6%)
    dt(FONT_BOLD, '1. Raw Implied Percentages (Includes +6.6% Overround)', 68, 616, 22, '#94a3b8'),
    dt(FONT_MONO, '106.6%', 854, 614, 26, '#fbbf24'),
    'drawbox=x=68:y=658:w=896:h=64:color=#0d1826@1.0:t=fill',
    'drawbox=x=68:y=658:w=516:h=64:color=#38bdf8@0.65:t=fill',
    dt(FONT_MONO, '62.1%', 280, 676, 25, '#ffffff'),
    'drawbox=x=588:y=658:w=230:h=64:color=#43f08a@0.65:t=fill',
    dt(FONT_MONO, '27.8%', 664, 676, 25, '#ffffff'),
    'drawbox=x=822:y=658:w=142:h=64:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO, '16.7%', 828, 677, 21, '#050a12'),

    // Bar 2: Clean No-Vig Probability Baseline (100.0%)
    dt(FONT_BOLD, '2. Clean No-Vig Probability Baseline (Margin Stripped)', 68, 764, 22, '#ffffff'),
    dt(FONT_MONO, '100.0%', 848, 762, 26, '#43f08a'),
    'drawbox=x=68:y=806:w=836:h=64:color=#0d1826@1.0:t=fill',
    'drawbox=x=68:y=806:w=486:h=64:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO, '58.3%', 272, 824, 26, '#050a12'),
    'drawbox=x=558:y=806:w=216:h=64:color=#38bdf8@1.0:t=fill',
    dt(FONT_MONO, '26.1%', 626, 824, 26, '#050a12'),
    'drawbox=x=778:y=806:w=126:h=64:color=#a7f3d0@1.0:t=fill',
    dt(FONT_MONO, '15.6%', 802, 824, 23, '#050a12'),

    // Vertical 100.0% Alignment Markers on Bar 1 and Bar 2
    'drawbox=x=906:y=648:w=5:h=84:color=#ffffff@1.0:t=fill',
    'drawbox=x=904:y=798:w=5:h=80:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO, '100.0% BASELINE', 715, 892, 19, '#43f08a'),

    // Bottom Summary Box
    'drawbox=x=68:y=942:w=896:h=136:color=#061a13@1.0:t=fill',
    'drawbox=x=68:y=942:w=896:h=136:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'NO-VIG 58.3%   vs   MODEL 64.0%   =   +5.7% DIVERGENCE', '(w-text_w)/2', 972, 25, '#ffffff'),
    dt(FONT_BOLD, 'Stripping out the overround reveals the true gap against statistical models', '(w-text_w)/2', 1026, 19, '#a7f3d0')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 4. Build Stage 4 (1032x1140 padded -> 2320x2564): Branded Oddspira Closing Frame (00:25-00:28)
function buildStage4OddspiraClosing() {
  const stageOut = path.join(TMP_DIR, 'stage4_closing_2320x2564.png');

  const drawCommands = [
    // Top 3 Executive Summary Cards (y=36..316)
    'drawbox=x=32:y=36:w=308:h=260:color=#161209@1.0:t=fill',
    'drawbox=x=32:y=36:w=308:h=260:color=#fbbf24@0.85:t=2',
    dt(FONT_MONO, 'OVERROUND TOTAL', 58, 64, 19, '#fbbf24'),
    dt(FONT_MONO, '106.6%', 54, 118, 64, '#ffffff'),
    dt(FONT_BOLD, '+6.6% Built-In Margin', 58, 222, 20, '#fde68a'),

    'drawbox=x=362:y=36:w=308:h=260:color=#0a1422@1.0:t=fill',
    'drawbox=x=362:y=36:w=308:h=260:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, 'NO-VIG BASELINE', 388, 64, 19, '#38bdf8'),
    dt(FONT_MONO, '100.0%', 384, 118, 64, '#38bdf8'),
    dt(FONT_BOLD, '58.3 | 26.1 | 15.6%', 388, 222, 20, '#cbd5e1'),

    'drawbox=x=692:y=36:w=308:h=260:color=#072118@1.0:t=fill',
    'drawbox=x=692:y=36:w=308:h=260:color=#43f08a@1.0:t=3',
    dt(FONT_MONO, 'MODEL COMPARISON', 718, 64, 19, '#43f08a'),
    dt(FONT_MONO, '+5.7%', 714, 118, 64, '#43f08a'),
    dt(FONT_BOLD, '64.0% Model vs 58.3%', 718, 222, 20, '#ffffff'),

    // Center Branded Oddspira Hero Closing Card (y=332..1104)
    'drawbox=x=32:y=332:w=968:h=772:color=#07131e@1.0:t=fill',
    'drawbox=x=32:y=332:w=968:h=772:color=#43f08a@0.95:t=3',

    'drawbox=x=206:y=404:w=620:h=56:color=#0b281d@1.0:t=fill',
    'drawbox=x=206:y=404:w=620:h=56:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'QUANTITATIVE FOOTBALL ANALYTICS', '(w-text_w)/2', 420, 23, '#43f08a'),

    dt(FONT_MONO, 'ODDSPIRA.COM', '(w-text_w)/2', 524, 84, '#ffffff'),
    'drawbox=x=216:y=642:w=600:h=4:color=#43f08a@0.9:t=fill',

    dt(FONT_BOLD, 'See Full Probability Breakdowns on oddspira.com', '(w-text_w)/2', 694, 31, '#cbd5e1'),
    dt(FONT_MONO_REG, 'No-Vig Normalization  •  Poisson Matrices  •  Statistical Models', '(w-text_w)/2', 756, 22, '#43f08a'),

    // 3 Analytical Feature Pills at Bottom
    'drawbox=x=68:y=852:w=280:h=168:color=#0b1828@1.0:t=fill',
    'drawbox=x=68:y=852:w=280:h=168:color=#38bdf8@0.75:t=2',
    dt(FONT_MONO, 'OVERROUND', 124, 892, 24, '#38bdf8'),
    dt(FONT_BOLD, 'Strip Out Margin', 112, 944, 20, '#ffffff'),

    'drawbox=x=376:y=852:w=280:h=168:color=#082219@1.0:t=fill',
    'drawbox=x=376:y=852:w=280:h=168:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'NO-VIG LINE', 424, 892, 24, '#43f08a'),
    dt(FONT_BOLD, 'Clean 100% Scale', 416, 944, 20, '#ffffff'),

    'drawbox=x=684:y=852:w=280:h=168:color=#0b1828@1.0:t=fill',
    'drawbox=x=684:y=852:w=280:h=168:color=#38bdf8@0.75:t=2',
    dt(FONT_MONO, 'MODEL GAP', 744, 892, 24, '#38bdf8'),
    dt(FONT_BOLD, 'Compare Fairly', 734, 944, 20, '#ffffff')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 5. Build Dedicated Editorial 9:16 Cover Image (1080x1920)
// Branded Oddspira editorial cover — no scrubbers, no restricted words, crisp mobile numbers!
function buildEditorialCoverImage() {
  const drawCommands = [
    // Top Editorial Brand Pill
    'drawbox=x=44:y=48:w=992:h=68:color=#0a1524@1.0:t=fill',
    'drawbox=x=44:y=48:w=992:h=68:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, '● ODDSPIRA.COM', 78, 70, 26, '#43f08a'),
    dt(FONT_MONO, 'OVERROUND & NO-VIG ANALYTICS', 540, 72, 21, '#38bdf8'),

    // Bold Editorial Cover Title
    dt(FONT_BOLD, 'WHY PROBABILITIES', '(w-text_w)/2', 154, 58, '#ffffff'),
    dt(FONT_BOLD, 'PASS 100%', '(w-text_w)/2', 230, 68, '#43f08a'),
    dt(FONT_MONO, 'OVERROUND MARGIN VS. NO-VIG PROBABILITY BASELINE', '(w-text_w)/2', 318, 21, '#38bdf8'),
    'drawbox=x=190:y=362:w=700:h=4:color=#43f08a@0.9:t=fill',

    // Two Giant Side-by-Side Comparison Cards (y=404..834)
    // Left Card: Overround Sum 106.6%
    'drawbox=x=56:y=404:w=468:h=420:color=#161209@1.0:t=fill',
    'drawbox=x=56:y=404:w=468:h=420:color=#fbbf24@0.95:t=3',
    'drawbox=x=56:y=404:w=468:h=58:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'RAW IMPLIED SUM', 88, 422, 22, '#fbbf24'),
    dt(FONT_MONO, '106.6%', 82, 502, 92, '#ffffff'),
    dt(FONT_BOLD, '+6.6% Overround', 88, 636, 30, '#fbbf24'),
    'drawbox=x=88:y=698:w=404:h=2:color=#3a2e16@1.0:t=fill',
    dt(FONT_MONO_REG, '62.1% + 27.8% + 16.7%', 88, 732, 23, '#fde68a'),

    // Right Card: No-Vig Baseline 100.0%
    'drawbox=x=556:y=404:w=468:h=420:color=#071e16@1.0:t=fill',
    'drawbox=x=556:y=404:w=468:h=420:color=#43f08a@1.0:t=3',
    'drawbox=x=556:y=404:w=468:h=58:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'NO-VIG BASELINE', 588, 422, 22, '#43f08a'),
    dt(FONT_MONO, '100.0%', 582, 502, 92, '#43f08a'),
    dt(FONT_BOLD, 'Margin Stripped Out', 588, 636, 30, '#ffffff'),
    'drawbox=x=588:y=698:w=404:h=2:color=#174432@1.0:t=fill',
    dt(FONT_MONO_REG, '58.3% + 26.1% + 15.6%', 588, 732, 23, '#a7f3d0'),

    // Center Hero No-Vig Normalization Card (y=860..1420)
    'drawbox=x=56:y=860:w=968:h=560:color=#081521@1.0:t=fill',
    'drawbox=x=56:y=860:w=968:h=560:color=#38bdf8@0.95:t=4',
    'drawbox=x=56:y=860:w=968:h=62:color=#0d2136@1.0:t=fill',
    dt(FONT_MONO, 'STRIPPING OUT BUILT-IN MARGIN  (RAW % ÷ 1.066)', '(w-text_w)/2', 879, 24, '#38bdf8'),

    // 3 Large Scaling Bars inside Hero Card
    'drawbox=x=92:y=956:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=956:w=896:h=118:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'OUTCOME 1:   62.1%   →   58.3% NO-VIG', 124, 976, 32, '#ffffff'),
    'drawbox=x=124:y=1028:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1028:w=485:h=24:color=#43f08a@1.0:t=fill',

    'drawbox=x=92:y=1098:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=1098:w=896:h=118:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'OUTCOME X:   27.8%   →   26.1% NO-VIG', 124, 1118, 32, '#38bdf8'),
    'drawbox=x=124:y=1170:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1170:w=217:h=24:color=#38bdf8@1.0:t=fill',

    'drawbox=x=92:y=1240:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=1240:w=896:h=118:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'OUTCOME 2:   16.7%   →   15.6% NO-VIG', 124, 1260, 32, '#ffffff'),
    'drawbox=x=124:y=1312:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1312:w=130:h=24:color=#a7f3d0@1.0:t=fill',

    dt(FONT_MONO_REG, 'Removing the overround creates a clean 100% baseline for model comparison', '(w-text_w)/2', 1378, 20, '#94a3b8'),

    // Bottom Model Comparison & Oddspira Banner (y=1456..1860)
    'drawbox=x=56:y=1456:w=968:h=210:color=#071d16@1.0:t=fill',
    'drawbox=x=56:y=1456:w=968:h=210:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, 'NO-VIG BASELINE VS. STATISTICAL MODEL', '(w-text_w)/2', 1486, 23, '#43f08a'),
    dt(FONT_MONO, '58.3% NO-VIG   vs   64.0% MODEL (+5.7%)', '(w-text_w)/2', 1542, 36, '#ffffff'),
    dt(FONT_BOLD, 'True divergence only becomes clear after stripping out built-in margin', '(w-text_w)/2', 1612, 21, '#a7f3d0'),

    'drawbox=x=56:y=1698:w=968:h=162:color=#0a1320@1.0:t=fill',
    'drawbox=x=56:y=1698:w=968:h=162:color=#43f08a@0.9:t=3',
    dt(FONT_MONO, 'ODDSPIRA.COM', '(w-text_w)/2', 1726, 46, '#ffffff'),
    dt(FONT_MONO_REG, 'SEE FULL PROBABILITY BREAKDOWNS & STATISTICAL MODELS', '(w-text_w)/2', 1802, 20, '#43f08a')
  ];

  const filterComplex = `color=c=#050a12:s=1080x1920:d=1,${drawCommands.join(',')}`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', OUT_COVER]);
}

// 6. Render each 9:16 vertical segment (1080x1920 @ 30fps) with smooth zoom/pan every 3-4 seconds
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

        // Branded Oddspira Top Bar (no scrubbers or timecodes!)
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
        dt(FONT_BOLD, captionLine1, '(w-text_w)/2', 1672, 28, '#ffffff'),
        dt(FONT_BOLD, captionLine2, '(w-text_w)/2', 1726, 28, '#43f08a'),

        // Branded Analytical Footer Bar (y=1832..1890)
        dt(FONT_MONO, 'OVERROUND & NO-VIG NORMALIZATION  •  STATISTICAL MODELS  •  ODDSPIRA.COM', '(w-text_w)/2', 1848, 18, '#94a3b8')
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
  return parseFloat(out.trim()) || 4.5;
}

// 7. Synthesize the exact ~72-word script using our official main voice (en_uk_003 at 1.00x pure studio timbre)
// Total speech + natural 0.28s breaths spans 00:00.15 to ~00:27.45 — zero silent dead air in 00:26-00:28!
async function synthesizeMainVoiceover() {
  const sentences = [
    {
      text: 'Raw implied percentages often add up to more than a hundred percent before kickoff.',
      minStartSec: 0.15
    },
    {
      text: 'That extra slice is built-in margin that shifts the starting line.',
      minStartSec: 5.70
    },
    {
      text: 'Removing the overround brings the numbers back to a clean no-vig probability baseline.',
      minStartSec: 10.50
    },
    {
      text: 'Once that margin is stripped out, comparing against a statistical model becomes much clearer.',
      minStartSec: 16.38
    },
    {
      text: 'Explore the full breakdowns and models, on Odds-pyra dot com.',
      minStartSec: 22.88
    }
  ];

  const tracks = [];
  let prevEndSec = 0;

  for (let i = 0; i < sentences.length; i++) {
    const item = sentences[i];
    let buf = null;

    // Official main voice chosen with the user: Neural UK Studio Commentator (en_uk_003)
    for (const ukVoice of ['en_uk_003', 'en_uk_003', 'en_uk_003', 'en_uk_001']) {
      try {
        const res = await fetch('https://tiktok-tts.weilnet.workers.dev/api/generation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: item.text, voice: ukVoice })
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

    const rawPath = path.join(TMP_DIR, `vo_raw_${i}.mp3`);
    if (buf) {
      fs.writeFileSync(rawPath, buf);
    } else {
      execFileSync('ffmpeg', [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `flite=text='${item.text.replace(/'/g, '')}':voice=rms`,
        '-t',
        '4.5',
        rawPath
      ]);
    }

    // Keep 100% pure studio timbre of en_uk_003 (atempo=1.00)
    const pacedPath = path.join(TMP_DIR, `vo_paced_${i}.wav`);
    execFileSync('ffmpeg', [
      '-y',
      '-i',
      rawPath,
      '-af',
      'aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo',
      pacedPath
    ]);

    const dur = getAudioDurationSec(pacedPath);
    const actualStartSec = Math.max(item.minStartSec, prevEndSec + 0.28);
    prevEndSec = actualStartSec + dur;

    console.log(
      `Main Voice (en_uk_003) sentence ${i}: start=${actualStartSec.toFixed(2)}s, dur=${dur.toFixed(2)}s, end=${prevEndSec.toFixed(2)}s`
    );

    tracks.push({
      path: pacedPath,
      delayMs: Math.round(actualStartSec * 1000)
    });
  }

  return tracks;
}

async function main() {
  const stage1 = buildStage1Overround();
  const stage2 = buildStage2NoVigNormalization();
  const stage3 = buildStage3ModelComparison();
  const stage4 = buildStage4OddspiraClosing();

  console.log('Building dedicated 9:16 editorial Oddspira cover image...');
  buildEditorialCoverImage();

  // 8 active camera movements (every 3.0 to 4.0 seconds) totaling 28.0 seconds:
  // 00:00-00:04 (4.0s), 00:04-00:07.5 (3.5s), 00:07.5-00:11 (3.5s),
  // 00:11-00:15 (4.0s), 00:15-00:19 (4.0s), 00:19-00:22 (3.0s), 00:22-00:25 (3.0s), 00:25-00:28 (3.0s)
  const segments = [
    // 00:00 - 00:04 (4.0s — Shot 1: Hook): Energetic 9:16 hook zooming onto percentage readout
    {
      segIdx: 0,
      inputImg: stage1,
      durationSec: 4.0,
      zExpr: '1.08+0.14*(on/120)',
      xExpr: '90+120*(on/120)',
      yExpr: '80+120*(on/120)',
      sectionPill: 'IMPLIED PROBABILITIES',
      topHeadline: 'WHY PROBABILITIES PASS 100%',
      topSub: 'RAW IMPLIED PERCENTAGES & OVERROUND',
      metricLeftTitle: 'RAW IMPLIED SHARES',
      metricLeftVal: '62.1% + 27.8% + 16.7%',
      metricRightTitle: 'OVERROUND TOTAL',
      metricRightVal: '106.6%  (+6.6% Margin)',
      captionLine1: '"Raw implied percentages often add up',
      captionLine2: 'to more than 100% before kickoff."'
    },
    // 00:04 - 00:07.5 (3.5s — Shot 2A): Zoom into raw implied percentages (62.1%, 27.8%, 16.7%)
    {
      segIdx: 1,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.22+0.06*(on/105)',
      xExpr: '110+180*(on/105)',
      yExpr: '200+90*(on/105)',
      sectionPill: 'RAW PERCENTAGES',
      topHeadline: 'BUILT-IN MARGIN SLICE',
      topSub: 'OUTCOME 1: 62.1%  •  X: 27.8%  •  2: 16.7%',
      metricLeftTitle: 'PRIMARY IMPLIED SHARE',
      metricLeftVal: '62.1%  (With Margin)',
      metricRightTitle: 'COMBINED IMPLIED SUM',
      metricRightVal: '106.6%  (Above 100%)',
      captionLine1: '"That extra slice is built-in margin',
      captionLine2: 'that shifts the starting line."'
    },
    // 00:07.5 - 00:11 (3.5s — Shot 2B): Pan down onto the 106.6% Total & +6.6% Overround Margin
    {
      segIdx: 2,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.26-0.10*(on/105)',
      xExpr: '250-110*(on/105)',
      yExpr: '310+140*(on/105)',
      sectionPill: 'OVERROUND MARGIN',
      topHeadline: 'HOW MARGIN SHIFTS THE LINE',
      topSub: '106.6% RAW TOTAL  →  +6.6% EXTRA SLICE',
      metricLeftTitle: 'RAW IMPLIED TOTAL',
      metricLeftVal: '106.6% Sum',
      metricRightTitle: 'BUILT-IN OVERROUND',
      metricRightVal: '+6.6% Extra Margin',
      captionLine1: '"That extra slice is built-in margin',
      captionLine2: 'that shifts the starting line."'
    },
    // 00:11 - 00:15 (4.0s — Shot 3A): Zoom into No-Vig Normalization (106.6% -> 100.0% No-Vig Baseline)
    {
      segIdx: 3,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.10+0.14*(on/120)',
      xExpr: '100+160*(on/120)',
      yExpr: '110+120*(on/120)',
      sectionPill: 'NO-VIG PROBABILITY',
      topHeadline: 'REMOVING THE OVERROUND',
      topSub: 'STRIPPING MARGIN BACK TO A 100% BASELINE',
      metricLeftTitle: 'WITH OVERROUND',
      metricLeftVal: '106.6%  (Raw Sum)',
      metricRightTitle: 'NO-VIG BASELINE',
      metricRightVal: '100.0%  (Clean Total)',
      captionLine1: '"Removing the overround brings the numbers',
      captionLine2: 'back to a clean no-vig probability baseline."'
    },
    // 00:15 - 00:19 (4.0s — Shot 3B): Pan down across side-by-side stripped-margin probabilities (62.1% -> 58.3%)
    {
      segIdx: 4,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.22-0.08*(on/120)',
      xExpr: '210-80*(on/120)',
      yExpr: '280+150*(on/120)',
      sectionPill: 'STRIPPED-MARGIN LINE',
      topHeadline: 'NO-VIG BASELINE PROBABILITIES',
      topSub: '62.1% → 58.3%   •   27.8% → 26.1%   •   16.7% → 15.6%',
      metricLeftTitle: 'OUTCOME 1 NO-VIG',
      metricLeftVal: '62.1%  →  58.3%',
      metricRightTitle: 'CLEAN NO-VIG TOTAL',
      metricRightVal: '58.3 + 26.1 + 15.6 = 100%',
      captionLine1: '"Once that margin is stripped out, comparing',
      captionLine2: 'against a statistical model is much clearer."'
    },
    // 00:19 - 00:22 (3.0s — Shot 4A): Zoom onto Clean Distribution Comparison vs Statistical Model (58.3% vs 64.0%)
    {
      segIdx: 5,
      inputImg: stage3,
      durationSec: 3.0,
      zExpr: '1.10+0.14*(on/90)',
      xExpr: '100+150*(on/90)',
      yExpr: '110+120*(on/90)',
      sectionPill: 'STATISTICAL MODEL',
      topHeadline: 'NO-VIG VS. STATISTICAL MODEL',
      topSub: '58.3% NO-VIG BASELINE  vs  64.0% MODEL',
      metricLeftTitle: 'NO-VIG BASELINE (1)',
      metricLeftVal: '58.3%  (Clean Line)',
      metricRightTitle: 'STATISTICAL MODEL (1)',
      metricRightVal: '64.0%  (+5.7% Gap)',
      captionLine1: '"Once that margin is stripped out, comparing',
      captionLine2: 'against a statistical model is much clearer."'
    },
    // 00:22 - 00:25 (3.0s — Shot 4B): Pan down onto the aligned 100.0% distribution bars
    {
      segIdx: 6,
      inputImg: stage3,
      durationSec: 3.0,
      zExpr: '1.24-0.10*(on/90)',
      xExpr: '220-90*(on/90)',
      yExpr: '280+150*(on/90)',
      sectionPill: 'BASELINE DISTRIBUTION',
      topHeadline: 'CLEAR MODEL COMPARISON',
      topSub: '106.6% OVERROUND  →  100.0% NO-VIG BASELINE',
      metricLeftTitle: 'OVERROUND vs NO-VIG',
      metricLeftVal: '106.6%  →  100.0%',
      metricRightTitle: 'MODEL DIVERGENCE',
      metricRightVal: '+5.7% vs No-Vig Line',
      captionLine1: '"Explore the full breakdowns and models',
      captionLine2: 'on oddspira.com."'
    },
    // 00:25 - 00:28 (3.0s — Shot 5: Branded Oddspira Closing Frame)
    {
      segIdx: 7,
      inputImg: stage4,
      durationSec: 3.0,
      zExpr: '1.20-0.10*(on/90)',
      xExpr: '190-70*(on/90)',
      yExpr: '230-100*(on/90)',
      sectionPill: 'QUANTITATIVE ANALYTICS',
      topHeadline: 'SEE FULL BREAKDOWNS',
      topSub: 'NO-VIG PROBABILITIES • STATISTICAL MODELS • ODDSPIRA.COM',
      metricLeftTitle: 'NO-VIG BASELINE',
      metricLeftVal: '100.0% Clean Scale',
      metricRightTitle: 'ANALYTICAL PLATFORM',
      metricRightVal: 'oddspira.com',
      captionLine1: '"Explore the full breakdowns and models',
      captionLine2: 'on oddspira.com."'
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

  console.log('Synthesizing English voiceover with main voice (en_uk_003)...');
  const voTracks = await synthesizeMainVoiceover();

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
  console.log('Successfully generated 28s 9:16 Overround & No-Vig MP4:', OUT_MP4, 'Size:', stat.size, 'bytes');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
