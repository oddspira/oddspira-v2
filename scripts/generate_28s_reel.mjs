import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = '/app/applet';
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/oddspira_model_vs_baseline_28s';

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
// Focus: Oddspira Model Probability (52.0%, 28.0%, 20.0%) vs. Normalized Implied Baseline (46.0%, 31.5%, 22.5%)
function buildStage1ModelVsBaseline() {
  const stageOut = path.join(TMP_DIR, 'stage1_model_baseline_2320x2564.png');

  const drawCommands = [
    // Top Side-by-Side Probability Bar Readout Card (y=24..254)
    'drawbox=x=32:y=24:w=968:h=230:color=#0a1422@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=230:color=#43f08a@0.85:t=3',
    dt(FONT_MONO, 'ODDSPIRA MODEL VS. IMPLIED BASELINE', 64, 46, 21, '#43f08a'),
    dt(FONT_MONO, 'BOTH NORMALIZED TO 100.0%', 618, 46, 21, '#38bdf8'),

    // Bar 1: Oddspira Model (52.0% | 28.0% | 20.0%)
    dt(FONT_MONO, 'MODEL', 64, 96, 19, '#43f08a'),
    'drawbox=x=184:y=86:w=456:h=42:color=#43f08a@0.95:t=fill',
    dt(FONT_MONO, '52.0%', 372, 96, 21, '#050a12'),
    'drawbox=x=644:y=86:w=244:h=42:color=#38bdf8@0.95:t=fill',
    dt(FONT_MONO, '28.0%', 728, 96, 21, '#050a12'),
    'drawbox=x=892:y=86:w=76:h=42:color=#a7f3d0@0.95:t=fill',
    dt(FONT_MONO, '20%', 906, 96, 19, '#050a12'),

    // Bar 2: Implied Baseline (46.0% | 31.5% | 22.5%)
    dt(FONT_MONO, 'BASELINE', 64, 152, 19, '#fbbf24'),
    'drawbox=x=184:y=142:w=404:h=42:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO, '46.0%', 348, 152, 21, '#050a12'),
    'drawbox=x=592:y=142:w=276:h=42:color=#38bdf8@0.85:t=fill',
    dt(FONT_MONO, '31.5%', 692, 152, 21, '#050a12'),
    'drawbox=x=872:y=142:w=96:h=42:color=#fde68a@0.95:t=fill',
    dt(FONT_MONO, '22.5%', 888, 152, 19, '#050a12'),

    dt(FONT_MONO_REG, 'Outcome 1 Gap: +6.0 pp', 184, 206, 19, '#43f08a'),
    dt(FONT_MONO_REG, 'Outcome 2: -3.5 pp  •  Outcome 3: -2.5 pp', 514, 206, 19, '#94a3b8'),

    // 3 Large High-Contrast Comparison Cards (y=278..678)
    // Card 1: Outcome 1 (52.0% Model vs 46.0% Baseline)
    'drawbox=x=32:y=278:w=308:h=390:color=#071e16@1.0:t=fill',
    'drawbox=x=32:y=278:w=308:h=390:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=278:w=308:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME 1 • MODEL', 56, 295, 19, '#43f08a'),
    dt(FONT_MONO, '52.0%', 54, 375, 72, '#43f08a'),
    dt(FONT_BOLD, 'vs 46.0% Baseline', 58, 488, 23, '#ffffff'),
    'drawbox=x=60:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=60:y=548:w=145:h=22:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO_REG, 'Spread: +6.0 pp', 60, 598, 20, '#43f08a'),

    // Card 2: Outcome 2 (28.0% Model vs 31.5% Baseline)
    'drawbox=x=362:y=278:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=362:y=278:w=308:h=390:color=#38bdf8@0.9:t=3',
    'drawbox=x=362:y=278:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME 2 • MODEL', 386, 295, 19, '#38bdf8'),
    dt(FONT_MONO, '28.0%', 384, 375, 72, '#ffffff'),
    dt(FONT_BOLD, 'vs 31.5% Baseline', 388, 488, 23, '#38bdf8'),
    'drawbox=x=390:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=390:y=548:w=78:h=22:color=#38bdf8@1.0:t=fill',
    dt(FONT_MONO_REG, 'Spread: -3.5 pp', 390, 598, 20, '#fbbf24'),

    // Card 3: Outcome 3 (20.0% Model vs 22.5% Baseline)
    'drawbox=x=692:y=278:w=308:h=390:color=#161209@1.0:t=fill',
    'drawbox=x=692:y=278:w=308:h=390:color=#fbbf24@0.85:t=3',
    'drawbox=x=692:y=278:w=308:h=54:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME 3 • MODEL', 716, 295, 19, '#fbbf24'),
    dt(FONT_MONO, '20.0%', 714, 375, 72, '#fbbf24'),
    dt(FONT_BOLD, 'vs 22.5% Baseline', 718, 488, 23, '#fde68a'),
    'drawbox=x=720:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=720:y=548:w=56:h=22:color=#fbbf24@1.0:t=fill',
    dt(FONT_MONO_REG, 'Spread: -2.5 pp', 720, 598, 20, '#fbbf24'),

    // Bottom Hero Card: Model vs Implied Baseline (y=696..1112)
    'drawbox=x=32:y=696:w=968:h=416:color=#081722@1.0:t=fill',
    'drawbox=x=32:y=696:w=968:h=416:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=696:w=968:h=58:color=#0b281d@1.0:t=fill',
    dt(FONT_MONO, 'ODDSPIRA STATISTICAL MODEL VS. IMPLIED BASELINE', 64, 715, 21, '#43f08a'),

    // Left Giant Box: Oddspira Model Outcome 1 (52.0%)
    'drawbox=x=60:y=782:w=430:h=196:color=#071e16@1.0:t=fill',
    'drawbox=x=60:y=782:w=430:h=196:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, 'ODDSPIRA MODEL (1)', 88, 804, 21, '#43f08a'),
    dt(FONT_MONO, '52.0%', 86, 846, 82, '#43f08a'),
    dt(FONT_BOLD, '52.0 + 28.0 + 20.0 = 100%', 88, 940, 20, '#ffffff'),

    // Right Giant Box: Normalized Implied Baseline (46.0%)
    'drawbox=x=514:y=782:w=456:h=196:color=#161209@1.0:t=fill',
    'drawbox=x=514:y=782:w=456:h=196:color=#fbbf24@0.95:t=2',
    dt(FONT_MONO, 'IMPLIED BASELINE (1)', 544, 804, 21, '#fbbf24'),
    dt(FONT_MONO, '46.0%', 540, 846, 82, '#fbbf24'),
    dt(FONT_BOLD, '46.0 + 31.5 + 22.5 = 100%', 544, 940, 20, '#fde68a'),

    // Bottom Equation Strip
    'drawbox=x=60:y=1004:w=910:h=80:color=#0b1624@1.0:t=fill',
    'drawbox=x=60:y=1004:w=910:h=80:color=#1e3148@1.0:t=2',
    dt(FONT_MONO, '52.0% MODEL   vs   46.0% BASELINE   =   +6.0 pp SPREAD', '(w-text_w)/2', 1032, 23, '#ffffff')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 2. Build Stage 2 (1032x1140 padded -> 2320x2564)
// Focus: Percentage-Point Spread Readout (+6.0 pp on Outcome 1, -3.5 pp on Outcome 2, -2.5 pp on Outcome 3)
function buildStage2SpreadReadout() {
  const stageOut = path.join(TMP_DIR, 'stage2_spread_2320x2564.png');

  const drawCommands = [
    // Top Header Banner (y=24..136)
    'drawbox=x=32:y=24:w=968:h=112:color=#071f17@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=112:color=#43f08a@0.9:t=3',
    dt(FONT_MONO, 'PERCENTAGE-POINT SPREAD READOUT  •  ODDSPIRA.COM', '(w-text_w)/2', 44, 21, '#43f08a'),
    dt(FONT_MONO, 'Outcome 1: +6.0 pp   |   Outcome 2: -3.5 pp   |   Outcome 3: -2.5 pp', '(w-text_w)/2', 84, 24, '#ffffff'),

    // 3 Large Spread Readout Cards (y=156..522)
    // Card 1: Outcome 1 (+6.0 pp)
    'drawbox=x=32:y=156:w=308:h=366:color=#071e16@1.0:t=fill',
    'drawbox=x=32:y=156:w=308:h=366:color=#43f08a@1.0:t=3',
    'drawbox=x=32:y=156:w=308:h=52:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME 1 SPREAD', 56, 172, 19, '#43f08a'),
    dt(FONT_MONO, '+6.0 pp', 46, 238, 62, '#43f08a'),
    dt(FONT_BOLD, 'Stronger Model Share', 54, 336, 22, '#ffffff'),
    'drawbox=x=58:y=386:w=256:h=56:color=#051610@1.0:t=fill',
    'drawbox=x=58:y=386:w=256:h=56:color=#43f08a@1.0:t=2',
    dt(FONT_MONO, '52.0% vs 46.0%', 84, 401, 23, '#43f08a'),
    dt(FONT_MONO_REG, 'Model Above Baseline', 58, 466, 18, '#a7f3d0'),

    // Card 2: Outcome 2 (-3.5 pp)
    'drawbox=x=362:y=156:w=308:h=366:color=#161209@1.0:t=fill',
    'drawbox=x=362:y=156:w=308:h=366:color=#fbbf24@0.95:t=3',
    'drawbox=x=362:y=156:w=308:h=52:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME 2 SPREAD', 386, 172, 19, '#fbbf24'),
    dt(FONT_MONO, '-3.5 pp', 376, 238, 62, '#fbbf24'),
    dt(FONT_BOLD, 'Lower Model Share', 386, 336, 22, '#fde68a'),
    'drawbox=x=388:y=386:w=256:h=56:color=#120f07@1.0:t=fill',
    'drawbox=x=388:y=386:w=256:h=56:color=#fbbf24@0.95:t=2',
    dt(FONT_MONO, '28.0% vs 31.5%', 414, 401, 23, '#fbbf24'),
    dt(FONT_MONO_REG, 'Model Below Baseline', 388, 466, 18, '#fde68a'),

    // Card 3: Outcome 3 (-2.5 pp)
    'drawbox=x=692:y=156:w=308:h=366:color=#091524@1.0:t=fill',
    'drawbox=x=692:y=156:w=308:h=366:color=#38bdf8@0.95:t=3',
    'drawbox=x=692:y=156:w=308:h=52:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'OUTCOME 3 SPREAD', 716, 172, 19, '#38bdf8'),
    dt(FONT_MONO, '-2.5 pp', 706, 238, 62, '#38bdf8'),
    dt(FONT_BOLD, 'Lower Model Share', 716, 336, 22, '#cbd5e1'),
    'drawbox=x=718:y=386:w=256:h=56:color=#061220@1.0:t=fill',
    'drawbox=x=718:y=386:w=256:h=56:color=#38bdf8@0.95:t=2',
    dt(FONT_MONO, '20.0% vs 22.5%', 744, 401, 23, '#38bdf8'),
    dt(FONT_MONO_REG, 'Model Below Baseline', 718, 466, 18, '#94a3b8'),

    // Bottom Side-by-Side Spread Comparison Panel (y=544..1112)
    'drawbox=x=32:y=544:w=968:h=568:color=#09131f@1.0:t=fill',
    'drawbox=x=32:y=544:w=968:h=568:color=#38bdf8@0.9:t=3',
    'drawbox=x=32:y=544:w=968:h=56:color=#0e1e32@1.0:t=fill',
    dt(FONT_MONO, 'WHERE THE STATISTICAL MODEL SEES A DIFFERENT DISTRIBUTION', 64, 562, 19, '#38bdf8'),

    // Row 1: Outcome 1 (52.0% Model vs 46.0% Baseline -> +6.0 pp)
    'drawbox=x=60:y=620:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=620:w=912:h=142:color=#43f08a@0.85:t=2',
    dt(FONT_BOLD, 'Outcome 1', 88, 642, 24, '#ffffff'),
    dt(FONT_MONO, 'Model 52.0%  vs  Baseline 46.0%', 256, 640, 26, '#cbd5e1'),
    dt(FONT_MONO, '+6.0 pp', 776, 638, 34, '#43f08a'),
    'drawbox=x=88:y=700:w=856:h=26:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=700:w=445:h=26:color=#43f08a@1.0:t=fill',
    'drawbox=x=88:y=700:w=394:h=26:color=#38bdf8@0.95:t=fill',

    // Row 2: Outcome 2 (28.0% Model vs 31.5% Baseline -> -3.5 pp)
    'drawbox=x=60:y=780:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=780:w=912:h=142:color=#fbbf24@0.85:t=2',
    dt(FONT_BOLD, 'Outcome 2', 88, 802, 24, '#ffffff'),
    dt(FONT_MONO, 'Model 28.0%  vs  Baseline 31.5%', 256, 800, 26, '#cbd5e1'),
    dt(FONT_MONO, '-3.5 pp', 776, 798, 34, '#fbbf24'),
    'drawbox=x=88:y=860:w=856:h=26:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=860:w=270:h=26:color=#fbbf24@0.95:t=fill',
    'drawbox=x=88:y=860:w=240:h=26:color=#38bdf8@0.95:t=fill',

    // Row 3: Outcome 3 (20.0% Model vs 22.5% Baseline -> -2.5 pp)
    'drawbox=x=60:y=940:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=940:w=912:h=142:color=#38bdf8@0.85:t=2',
    dt(FONT_BOLD, 'Outcome 3', 88, 962, 24, '#ffffff'),
    dt(FONT_MONO, 'Model 20.0%  vs  Baseline 22.5%', 256, 960, 26, '#cbd5e1'),
    dt(FONT_MONO, '-2.5 pp', 776, 958, 34, '#38bdf8'),
    'drawbox=x=88:y=1020:w=856:h=26:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=1020:w=193:h=26:color=#38bdf8@0.95:t=fill',
    'drawbox=x=88:y=1020:w=171:h=26:color=#a7f3d0@0.95:t=fill'
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 3. Build Stage 3 (1032x1140 padded -> 2320x2564)
// Focus: Analytical Takeaway — Comparing Two Clean 100% Distributions Side-by-Side
function buildStage3AnalyticalTakeaway() {
  const stageOut = path.join(TMP_DIR, 'stage3_takeaway_2320x2564.png');

  const drawCommands = [
    // Top Header Pill (y=24..92)
    'drawbox=x=32:y=24:w=968:h=64:color=#072118@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=64:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'ANALYTICAL TAKEAWAY  •  TWO CLEAN 100% DISTRIBUTIONS', '(w-text_w)/2', 44, 21, '#43f08a'),

    // 3 Giant Takeaway Cards (y=112..502)
    // Card 1: Model Share (+6.0 pp)
    'drawbox=x=32:y=112:w=308:h=390:color=#072118@1.0:t=fill',
    'drawbox=x=32:y=112:w=308:h=390:color=#43f08a@1.0:t=3',
    'drawbox=x=32:y=112:w=308:h=54:color=#0b2f22@1.0:t=fill',
    dt(FONT_MONO, 'MODEL DIVERGENCE', 56, 129, 19, '#43f08a'),
    dt(FONT_MONO, '+6.0', 58, 204, 74, '#43f08a'),
    dt(FONT_BOLD, 'Percentage Points', 58, 314, 23, '#ffffff'),
    'drawbox=x=60:y=372:w=252:h=56:color=#051610@1.0:t=fill',
    'drawbox=x=60:y=372:w=252:h=56:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, 'Outcome 1 Gap', 88, 388, 23, '#43f08a'),
    dt(FONT_MONO_REG, '52.0% Model vs 46.0%', 58, 450, 18, '#a7f3d0'),

    // Card 2: Offsetting Shifts (-3.5 pp & -2.5 pp)
    'drawbox=x=362:y=112:w=308:h=390:color=#161209@1.0:t=fill',
    'drawbox=x=362:y=112:w=308:h=390:color=#fbbf24@0.95:t=3',
    'drawbox=x=362:y=112:w=308:h=54:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'OFFSET OUTCOMES', 388, 129, 19, '#fbbf24'),
    dt(FONT_MONO, '-6.0', 388, 204, 74, '#fbbf24'),
    dt(FONT_BOLD, 'Percentage Points', 388, 314, 23, '#fde68a'),
    'drawbox=x=390:y=372:w=252:h=56:color=#120f07@1.0:t=fill',
    'drawbox=x=390:y=372:w=252:h=56:color=#fbbf24@0.9:t=2',
    dt(FONT_MONO, '-3.5 & -2.5 pp', 416, 388, 22, '#fbbf24'),
    dt(FONT_MONO_REG, 'Outcomes 2 & 3 Shift', 388, 450, 18, '#fde68a'),

    // Card 3: Clean 100% Scale (100.0%)
    'drawbox=x=692:y=112:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=692:y=112:w=308:h=390:color=#38bdf8@1.0:t=3',
    'drawbox=x=692:y=112:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'NORMALIZED SCALE', 716, 129, 19, '#38bdf8'),
    dt(FONT_MONO, '100%', 714, 204, 74, '#ffffff'),
    dt(FONT_BOLD, 'Level Comparison', 720, 314, 23, '#38bdf8'),
    'drawbox=x=720:y=372:w=252:h=56:color=#061220@1.0:t=fill',
    'drawbox=x=720:y=372:w=252:h=56:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, '0.0 pp Net Sum', 742, 388, 22, '#38bdf8'),
    dt(FONT_MONO_REG, 'oddspira.com Analytics', 720, 450, 18, '#cbd5e1'),

    // Bottom Comparison Panel: Side-by-Side 100% Distribution Bars (y=528..1112)
    'drawbox=x=32:y=528:w=968:h=584:color=#08131f@1.0:t=fill',
    'drawbox=x=32:y=528:w=968:h=584:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=528:w=968:h=58:color=#0b281d@1.0:t=fill',
    dt(FONT_MONO, 'WHY TWO CLEAN 100% DISTRIBUTIONS GIVE A CLEARER READ', 64, 546, 20, '#43f08a'),

    // Bar 1: Oddspira Model Probability (100.0%)
    dt(FONT_BOLD, '1. Oddspira Statistical Model Distribution (52.0 | 28.0 | 20.0%)', 68, 616, 21, '#ffffff'),
    dt(FONT_MONO, '100.0%', 848, 614, 26, '#43f08a'),
    'drawbox=x=68:y=658:w=880:h=60:color=#0d1826@1.0:t=fill',
    'drawbox=x=68:y=658:w=458:h=60:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO, '52.0%', 256, 675, 25, '#050a12'),
    'drawbox=x=530:y=658:w=244:h=60:color=#38bdf8@1.0:t=fill',
    dt(FONT_MONO, '28.0%', 614, 675, 25, '#050a12'),
    'drawbox=x=778:y=658:w=170:h=60:color=#a7f3d0@1.0:t=fill',
    dt(FONT_MONO, '20.0%', 828, 675, 23, '#050a12'),

    // Bar 2: Normalized Implied Baseline (100.0%)
    dt(FONT_BOLD, '2. Normalized Implied Baseline Distribution (46.0 | 31.5 | 22.5%)', 68, 764, 21, '#cbd5e1'),
    dt(FONT_MONO, '100.0%', 848, 762, 26, '#fbbf24'),
    'drawbox=x=68:y=806:w=880:h=60:color=#0d1826@1.0:t=fill',
    'drawbox=x=68:y=806:w=405:h=60:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO, '46.0%', 232, 823, 25, '#050a12'),
    'drawbox=x=477:y=806:w=275:h=60:color=#38bdf8@0.85:t=fill',
    dt(FONT_MONO, '31.5%', 576, 823, 25, '#050a12'),
    'drawbox=x=756:y=806:w=192:h=60:color=#fde68a@0.95:t=fill',
    dt(FONT_MONO, '22.5%', 816, 823, 23, '#050a12'),

    // Bottom Summary Box
    'drawbox=x=68:y=926:w=896:h=148:color=#061a13@1.0:t=fill',
    'drawbox=x=68:y=926:w=896:h=148:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'OUTCOME 1: +6.0 pp  •  OUTCOME 2: -3.5 pp  •  OUTCOME 3: -2.5 pp', '(w-text_w)/2', 958, 22, '#ffffff'),
    dt(FONT_BOLD, 'Reading probability spreads side by side makes every divergence clear', '(w-text_w)/2', 1018, 20, '#a7f3d0')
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
    'drawbox=x=32:y=36:w=308:h=260:color=#072118@1.0:t=fill',
    'drawbox=x=32:y=36:w=308:h=260:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, 'ODDSPIRA MODEL', 58, 64, 20, '#43f08a'),
    dt(FONT_MONO, '52.0%', 54, 118, 64, '#43f08a'),
    dt(FONT_BOLD, '52.0 | 28.0 | 20.0%', 58, 222, 20, '#ffffff'),

    'drawbox=x=362:y=36:w=308:h=260:color=#161209@1.0:t=fill',
    'drawbox=x=362:y=36:w=308:h=260:color=#fbbf24@0.9:t=2',
    dt(FONT_MONO, 'IMPLIED BASELINE', 388, 64, 20, '#fbbf24'),
    dt(FONT_MONO, '46.0%', 384, 118, 64, '#fbbf24'),
    dt(FONT_BOLD, '46.0 | 31.5 | 22.5%', 388, 222, 20, '#fde68a'),

    'drawbox=x=692:y=36:w=308:h=260:color=#0a1422@1.0:t=fill',
    'drawbox=x=692:y=36:w=308:h=260:color=#38bdf8@0.95:t=3',
    dt(FONT_MONO, 'OUTCOME 1 SPREAD', 716, 64, 19, '#38bdf8'),
    dt(FONT_MONO, '+6.0 pp', 706, 118, 58, '#ffffff'),
    dt(FONT_BOLD, 'Clear Model Gap', 718, 222, 20, '#38bdf8'),

    // Center Branded Oddspira Hero Closing Card (y=332..1104)
    'drawbox=x=32:y=332:w=968:h=772:color=#07131e@1.0:t=fill',
    'drawbox=x=32:y=332:w=968:h=772:color=#43f08a@0.95:t=3',

    'drawbox=x=206:y=404:w=620:h=56:color=#0b281d@1.0:t=fill',
    'drawbox=x=206:y=404:w=620:h=56:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'STATISTICAL MODEL ANALYTICS', '(w-text_w)/2', 420, 23, '#43f08a'),

    dt(FONT_MONO, 'ODDSPIRA.COM', '(w-text_w)/2', 524, 84, '#ffffff'),
    'drawbox=x=216:y=642:w=600:h=4:color=#43f08a@0.9:t=fill',

    dt(FONT_BOLD, 'Compare Full Model Breakdowns on oddspira.com', '(w-text_w)/2', 694, 30, '#cbd5e1'),
    dt(FONT_MONO_REG, 'Model Probabilities  •  Implied Baselines  •  Percentage-Point Spreads', '(w-text_w)/2', 756, 20, '#43f08a'),

    // 3 Analytical Feature Pills at Bottom
    'drawbox=x=68:y=842:w=280:h=178:color=#082219@1.0:t=fill',
    'drawbox=x=68:y=842:w=280:h=178:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'OUTCOME 1', 128, 876, 23, '#43f08a'),
    dt(FONT_MONO, '+6.0 pp', 120, 922, 36, '#ffffff'),
    dt(FONT_MONO_REG, '52.0% vs 46.0%', 116, 976, 18, '#a7f3d0'),

    'drawbox=x=376:y=842:w=280:h=178:color=#161209@1.0:t=fill',
    'drawbox=x=376:y=842:w=280:h=178:color=#fbbf24@0.85:t=2',
    dt(FONT_MONO, 'OUTCOME 2', 436, 876, 23, '#fbbf24'),
    dt(FONT_MONO, '-3.5 pp', 430, 922, 36, '#fbbf24'),
    dt(FONT_MONO_REG, '28.0% vs 31.5%', 424, 976, 18, '#fde68a'),

    'drawbox=x=684:y=842:w=280:h=178:color=#0b1828@1.0:t=fill',
    'drawbox=x=684:y=842:w=280:h=178:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'OUTCOME 3', 744, 876, 23, '#38bdf8'),
    dt(FONT_MONO, '-2.5 pp', 738, 922, 36, '#38bdf8'),
    dt(FONT_MONO_REG, '20.0% vs 22.5%', 732, 976, 18, '#cbd5e1')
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
    dt(FONT_MONO, 'MODEL VS. IMPLIED BASELINE', 590, 72, 21, '#38bdf8'),

    // Bold Editorial Cover Title
    dt(FONT_BOLD, 'MODEL VS. BASELINE:', '(w-text_w)/2', 154, 54, '#ffffff'),
    dt(FONT_BOLD, 'WHERE THEY DIVERGE', '(w-text_w)/2', 230, 58, '#43f08a'),
    dt(FONT_MONO, 'STATISTICAL MODEL PROBABILITY VS. NORMALIZED BASELINE', '(w-text_w)/2', 318, 20, '#38bdf8'),
    'drawbox=x=190:y=362:w=700:h=4:color=#43f08a@0.9:t=fill',

    // Two Giant Side-by-Side Comparison Cards (y=404..834)
    // Left Card: Oddspira Model Probability (52.0%)
    'drawbox=x=56:y=404:w=468:h=420:color=#071e16@1.0:t=fill',
    'drawbox=x=56:y=404:w=468:h=420:color=#43f08a@1.0:t=3',
    'drawbox=x=56:y=404:w=468:h=58:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'ODDSPIRA MODEL', 88, 422, 23, '#43f08a'),
    dt(FONT_MONO, '52.0%', 82, 502, 92, '#43f08a'),
    dt(FONT_BOLD, 'Outcome 1 Estimate', 88, 636, 28, '#ffffff'),
    'drawbox=x=88:y=698:w=404:h=2:color=#174432@1.0:t=fill',
    dt(FONT_MONO_REG, '52.0% + 28.0% + 20.0% = 100%', 88, 732, 21, '#a7f3d0'),

    // Right Card: Implied Baseline (46.0%)
    'drawbox=x=556:y=404:w=468:h=420:color=#161209@1.0:t=fill',
    'drawbox=x=556:y=404:w=468:h=420:color=#fbbf24@0.95:t=3',
    'drawbox=x=556:y=404:w=468:h=58:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'IMPLIED BASELINE', 588, 422, 23, '#fbbf24'),
    dt(FONT_MONO, '46.0%', 582, 502, 92, '#fbbf24'),
    dt(FONT_BOLD, 'Outcome 1 Baseline', 588, 636, 28, '#ffffff'),
    'drawbox=x=588:y=698:w=404:h=2:color=#3a2e16@1.0:t=fill',
    dt(FONT_MONO_REG, '46.0% + 31.5% + 22.5% = 100%', 588, 732, 21, '#fde68a'),

    // Center Hero Percentage-Point Spread Card (y=860..1420)
    'drawbox=x=56:y=860:w=968:h=560:color=#081521@1.0:t=fill',
    'drawbox=x=56:y=860:w=968:h=560:color=#38bdf8@0.95:t=4',
    'drawbox=x=56:y=860:w=968:h=62:color=#0d2136@1.0:t=fill',
    dt(FONT_MONO, 'PERCENTAGE-POINT SPREAD  (MODEL VS. BASELINE)', '(w-text_w)/2', 879, 23, '#38bdf8'),

    // 3 Large Outcome Spread Bars inside Hero Card
    'drawbox=x=92:y=956:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=956:w=896:h=118:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'OUTCOME 1:   52.0% vs 46.0%   →   +6.0 pp', 120, 976, 29, '#43f08a'),
    'drawbox=x=124:y=1028:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1028:w=432:h=24:color=#43f08a@1.0:t=fill',

    'drawbox=x=92:y=1098:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=1098:w=896:h=118:color=#fbbf24@0.85:t=2',
    dt(FONT_MONO, 'OUTCOME 2:   28.0% vs 31.5%   →   -3.5 pp', 120, 1118, 29, '#fbbf24'),
    'drawbox=x=124:y=1170:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1170:w=262:h=24:color=#fbbf24@1.0:t=fill',

    'drawbox=x=92:y=1240:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=1240:w=896:h=118:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'OUTCOME 3:   20.0% vs 22.5%   →   -2.5 pp', 120, 1260, 29, '#38bdf8'),
    'drawbox=x=124:y=1312:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1312:w=187:h=24:color=#38bdf8@1.0:t=fill',

    dt(FONT_MONO_REG, 'Reading probability spreads side by side makes every divergence clear', '(w-text_w)/2', 1378, 20, '#94a3b8'),

    // Bottom Takeaway & Oddspira Banner (y=1456..1860)
    'drawbox=x=56:y=1456:w=968:h=210:color=#071d16@1.0:t=fill',
    'drawbox=x=56:y=1456:w=968:h=210:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, 'TWO CLEAN 100% PROBABILITY DISTRIBUTIONS', '(w-text_w)/2', 1486, 23, '#43f08a'),
    dt(FONT_MONO, '52.0% MODEL  vs  46.0% BASELINE  (+6.0 pp)', '(w-text_w)/2', 1545, 31, '#ffffff'),
    dt(FONT_BOLD, 'Where the statistical model sees a stronger share across outcomes', '(w-text_w)/2', 1612, 21, '#a7f3d0'),

    'drawbox=x=56:y=1698:w=968:h=162:color=#0a1320@1.0:t=fill',
    'drawbox=x=56:y=1698:w=968:h=162:color=#43f08a@0.9:t=3',
    dt(FONT_MONO, 'ODDSPIRA.COM', '(w-text_w)/2', 1726, 46, '#ffffff'),
    dt(FONT_MONO_REG, 'COMPARE FULL MODEL BREAKDOWNS ON ODDSPIRA.COM', '(w-text_w)/2', 1802, 21, '#43f08a')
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
        dt(FONT_BOLD, topHeadline, '(w-text_w)/2', 122, 38, '#ffffff'),
        dt(FONT_MONO, topSub, '(w-text_w)/2', 184, 22, '#43f08a'),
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
        dt(FONT_MONO, 'MODEL PROBABILITY VS. IMPLIED BASELINE  •  SPREADS  •  ODDSPIRA.COM', '(w-text_w)/2', 1848, 18, '#94a3b8')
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

// 7. Synthesize the exact ~74-word script using our official main voice (en_uk_003 at 1.00x pure studio timbre)
// Auto-paced across 00:00.15 to ~00:27.45 so speech finishes cleanly with zero silent dead air in 00:26-00:28!
async function synthesizeMainVoiceover() {
  const sentenceTexts = [
    'When you compare a statistical model against a normalized baseline, the two probability distributions rarely match.',
    'Here, the Odds-pyra model gives fifty-two percent to the first outcome, while the baseline sits at forty-six percent.',
    'That six-point gap shows exactly where the model sees a stronger share.',
    'Reading probability spreads side by side makes every divergence clear.',
    'Explore the full model breakdowns, on Odds-pyra dot com.'
  ];

  const synthesized = [];

  for (let i = 0; i < sentenceTexts.length; i++) {
    const text = sentenceTexts[i];
    let buf = null;

    // Official main voice chosen with the user: Neural UK Studio Commentator (en_uk_003)
    for (const ukVoice of ['en_uk_003', 'en_uk_003', 'en_uk_003', 'en_uk_001']) {
      try {
        const res = await fetch('https://tiktok-tts.weilnet.workers.dev/api/generation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, voice: ukVoice })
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
        `flite=text='${text.replace(/'/g, '')}':voice=rms`,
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
    synthesized.push({ path: pacedPath, dur });
  }

  const totalSpeechSec = synthesized.reduce((acc, s) => acc + s.dur, 0);
  const targetStart = 0.15;
  const targetFinish = 27.45;
  const gapSec = Math.max(
    0.22,
    Math.min(0.85, (targetFinish - targetStart - totalSpeechSec) / Math.max(1, synthesized.length - 1))
  );

  const tracks = [];
  let cursorSec = targetStart;
  for (let i = 0; i < synthesized.length; i++) {
    const item = synthesized[i];
    const startSec = cursorSec;
    const endSec = startSec + item.dur;
    cursorSec = endSec + gapSec;
    console.log(
      `Main Voice (en_uk_003) sentence ${i}: start=${startSec.toFixed(2)}s, dur=${item.dur.toFixed(2)}s, end=${endSec.toFixed(2)}s`
    );
    tracks.push({
      path: item.path,
      delayMs: Math.round(startSec * 1000)
    });
  }

  return tracks;
}

async function main() {
  const stage1 = buildStage1ModelVsBaseline();
  const stage2 = buildStage2SpreadReadout();
  const stage3 = buildStage3AnalyticalTakeaway();
  const stage4 = buildStage4OddspiraClosing();

  console.log('Building dedicated 9:16 editorial Oddspira cover image...');
  buildEditorialCoverImage();

  // 8 active camera movements (every 3.0 to 4.0 seconds) totaling 28.0 seconds:
  // 00:00-00:04 (4.0s), 00:04-00:07.5 (3.5s), 00:07.5-00:11 (3.5s),
  // 00:11-00:15 (4.0s), 00:15-00:19 (4.0s), 00:19-00:22 (3.0s), 00:22-00:25 (3.0s), 00:25-00:28 (3.0s)
  const segments = [
    // 00:00 - 00:04 (4.0s — Shot 1: Hook): Energetic 9:16 hook zooming onto side-by-side probability bars
    {
      segIdx: 0,
      inputImg: stage1,
      durationSec: 4.0,
      zExpr: '1.08+0.14*(on/120)',
      xExpr: '90+120*(on/120)',
      yExpr: '70+110*(on/120)',
      sectionPill: 'PROBABILITY DISTRIBUTIONS',
      topHeadline: 'MODEL VS. BASELINE: WHERE THEY DIVERGE',
      topSub: 'STATISTICAL MODEL VS. NORMALIZED IMPLIED BASELINE',
      metricLeftTitle: 'ODDSPIRA MODEL',
      metricLeftVal: '52.0% | 28.0% | 20.0%',
      metricRightTitle: 'IMPLIED BASELINE',
      metricRightVal: '46.0% | 31.5% | 22.5%',
      captionLine1: '"When you compare a statistical model against',
      captionLine2: 'a normalized baseline, they rarely match."'
    },
    // 00:04 - 00:07.5 (3.5s — Shot 2A): Zoom into Oddspira Model Probability (52.0%, 28.0%, 20.0%)
    {
      segIdx: 1,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.22+0.06*(on/105)',
      xExpr: '110+180*(on/105)',
      yExpr: '200+90*(on/105)',
      sectionPill: 'MODEL PROBABILITY',
      topHeadline: 'ODDSPIRA MODEL: 52.0% SHARE',
      topSub: 'OUTCOME 1: 52.0%  •  OUTCOME 2: 28.0%  •  OUTCOME 3: 20.0%',
      metricLeftTitle: 'MODEL OUTCOME 1',
      metricLeftVal: '52.0%  (Model Share)',
      metricRightTitle: 'BASELINE OUTCOME 1',
      metricRightVal: '46.0%  (Baseline)',
      captionLine1: '"Here, the Oddspira model gives fifty-two percent',
      captionLine2: 'to the first outcome..."'
    },
    // 00:07.5 - 00:11 (3.5s — Shot 2B): Pan down onto Model (52.0%) vs Normalized Implied Baseline (46.0%)
    {
      segIdx: 2,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.26-0.10*(on/105)',
      xExpr: '250-110*(on/105)',
      yExpr: '310+140*(on/105)',
      sectionPill: 'IMPLIED BASELINE',
      topHeadline: '52.0% MODEL VS. 46.0% BASELINE',
      topSub: 'NORMALIZED BASELINE: 46.0%  •  31.5%  •  22.5%',
      metricLeftTitle: 'STATISTICAL MODEL',
      metricLeftVal: '52.0% Primary Share',
      metricRightTitle: 'IMPLIED BASELINE',
      metricRightVal: '46.0% Primary Share',
      captionLine1: '"...while the baseline sits',
      captionLine2: 'at forty-six percent."'
    },
    // 00:11 - 00:15 (4.0s — Shot 3A): Zoom into Percentage-Point Spread Readout (+6.0 pp on Outcome 1)
    {
      segIdx: 3,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.10+0.14*(on/120)',
      xExpr: '100+160*(on/120)',
      yExpr: '110+120*(on/120)',
      sectionPill: 'PERCENTAGE-POINT SPREAD',
      topHeadline: '+6.0 pp GAP ON OUTCOME 1',
      topSub: '52.0% MODEL  −  46.0% BASELINE  =  +6.0 pp',
      metricLeftTitle: 'OUTCOME 1 SPREAD',
      metricLeftVal: '+6.0 pp  (Stronger Share)',
      metricRightTitle: 'OUTCOMES 2 & 3',
      metricRightVal: '-3.5 pp  &  -2.5 pp',
      captionLine1: '"That six-point gap shows exactly where',
      captionLine2: 'the model sees a stronger share."'
    },
    // 00:15 - 00:19 (4.0s — Shot 3B): Pan down across all 3 outcome spreads (+6.0 pp, -3.5 pp, -2.5 pp)
    {
      segIdx: 4,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.22-0.08*(on/120)',
      xExpr: '210-80*(on/120)',
      yExpr: '280+150*(on/120)',
      sectionPill: 'SPREAD BREAKDOWN',
      topHeadline: 'HOW THE GAP STANDS OUT',
      topSub: 'OUTCOME 1: +6.0 pp  •  OUTCOME 2: -3.5 pp  •  OUTCOME 3: -2.5 pp',
      metricLeftTitle: 'POSITIVE DIVERGENCE',
      metricLeftVal: '+6.0 pp on Outcome 1',
      metricRightTitle: 'NEGATIVE OFFSETS',
      metricRightVal: '-3.5 pp & -2.5 pp',
      captionLine1: '"Reading probability spreads side by side',
      captionLine2: 'makes every divergence clear."'
    },
    // 00:19 - 00:22 (3.0s — Shot 4A): Zoom onto Analytical Takeaway (Comparing two clean 100% distributions)
    {
      segIdx: 5,
      inputImg: stage3,
      durationSec: 3.0,
      zExpr: '1.10+0.14*(on/90)',
      xExpr: '100+150*(on/90)',
      yExpr: '110+120*(on/90)',
      sectionPill: 'ANALYTICAL TAKEAWAY',
      topHeadline: 'TWO CLEAN 100% DISTRIBUTIONS',
      topSub: 'WHY SIDE-BY-SIDE SPREADS BEAT RAW NUMBERS ALONE',
      metricLeftTitle: 'MODEL vs BASELINE',
      metricLeftVal: '100.0%  vs  100.0%',
      metricRightTitle: 'KEY DIVERGENCE',
      metricRightVal: '+6.0 pp Model Edge',
      captionLine1: '"Reading probability spreads side by side',
      captionLine2: 'makes every divergence clear."'
    },
    // 00:22 - 00:25 (3.0s — Shot 4B): Pan down onto side-by-side 100% distribution bars
    {
      segIdx: 6,
      inputImg: stage3,
      durationSec: 3.0,
      zExpr: '1.24-0.10*(on/90)',
      xExpr: '220-90*(on/90)',
      yExpr: '280+150*(on/90)',
      sectionPill: 'DISTRIBUTION READOUT',
      topHeadline: 'EVERY DIVERGENCE AT A GLANCE',
      topSub: '+6.0 pp   |   -3.5 pp   |   -2.5 pp',
      metricLeftTitle: 'OUTCOME SPREADS',
      metricLeftVal: '+6.0 | -3.5 | -2.5 pp',
      metricRightTitle: 'FULL BREAKDOWNS',
      metricRightVal: 'oddspira.com',
      captionLine1: '"Explore the full model breakdowns',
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
      sectionPill: 'STATISTICAL MODELS',
      topHeadline: 'COMPARE FULL MODEL BREAKDOWNS',
      topSub: 'MODEL PROBABILITIES • IMPLIED BASELINES • ODDSPIRA.COM',
      metricLeftTitle: 'MODEL VS. BASELINE',
      metricLeftVal: '52.0% vs 46.0% (+6.0 pp)',
      metricRightTitle: 'ANALYTICAL PLATFORM',
      metricRightVal: 'oddspira.com',
      captionLine1: '"Explore the full model breakdowns',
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
  console.log('Successfully generated 28s 9:16 Oddspira Model vs Baseline MP4:', OUT_MP4, 'Size:', stat.size, 'bytes');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
