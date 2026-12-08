import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = '/app/applet';
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/math_distributions_28s_build';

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
// Focus: Side-by-Side Probability Bars + Distribution A (52.0%, 28.0%, 20.0% = 100.0%)
function buildStage1DistributionA() {
  const stageOut = path.join(TMP_DIR, 'stage1_distA_2320x2564.png');

  const drawCommands = [
    // Top Side-by-Side Probability Bar Readout Card (y=24..254)
    'drawbox=x=32:y=24:w=968:h=230:color=#0a1422@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=230:color=#38bdf8@0.85:t=3',
    dt(FONT_MONO, 'SIDE-BY-SIDE PROBABILITY DISTRIBUTIONS', 64, 46, 21, '#38bdf8'),
    dt(FONT_MONO, 'BOTH SUM TO 100.0%', 682, 46, 22, '#43f08a'),

    // Bar A: 52.0% | 28.0% | 20.0% (Total width 900px: 468 + 252 + 180)
    dt(FONT_MONO, 'DIST A', 64, 96, 19, '#38bdf8'),
    'drawbox=x=164:y=86:w=464:h=42:color=#38bdf8@0.95:t=fill',
    dt(FONT_MONO, '52.0%', 358, 96, 21, '#050a12'),
    'drawbox=x=632:y=86:w=248:h=42:color=#43f08a@0.95:t=fill',
    dt(FONT_MONO, '28.0%', 718, 96, 21, '#050a12'),
    'drawbox=x=884:y=86:w=84:h=42:color=#a7f3d0@0.95:t=fill',
    dt(FONT_MONO, '20%', 902, 96, 19, '#050a12'),

    // Bar B: 46.0% | 31.5% | 22.5% (Total width 900px: 414 + 283 + 203)
    dt(FONT_MONO, 'DIST B', 64, 152, 19, '#fbbf24'),
    'drawbox=x=164:y=142:w=410:h=42:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO, '46.0%', 332, 152, 21, '#050a12'),
    'drawbox=x=578:y=142:w=280:h=42:color=#38bdf8@0.85:t=fill',
    dt(FONT_MONO, '31.5%', 680, 152, 21, '#050a12'),
    'drawbox=x=862:y=142:w=106:h=42:color=#fde68a@0.95:t=fill',
    dt(FONT_MONO, '22.5%', 882, 152, 19, '#050a12'),

    dt(FONT_MONO_REG, 'State 1 Spread: +6.0 pp', 164, 206, 19, '#43f08a'),
    dt(FONT_MONO_REG, 'State 2: -3.5 pp   •   State 3: -2.5 pp', 524, 206, 19, '#94a3b8'),

    // 3 Large High-Contrast Distribution A State Cards (y=278..678)
    // Card 1: State 1 (52.0%)
    'drawbox=x=32:y=278:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=32:y=278:w=308:h=390:color=#38bdf8@0.95:t=3',
    'drawbox=x=32:y=278:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'DIST A • STATE 1', 58, 295, 20, '#38bdf8'),
    dt(FONT_MONO, '52.0%', 54, 375, 72, '#ffffff'),
    dt(FONT_BOLD, 'Primary State', 60, 488, 24, '#38bdf8'),
    'drawbox=x=60:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=60:y=548:w=131:h=22:color=#38bdf8@1.0:t=fill',
    dt(FONT_MONO_REG, '0.520 Probability', 60, 598, 19, '#94a3b8'),

    // Card 2: State 2 (28.0%)
    'drawbox=x=362:y=278:w=308:h=390:color=#071e16@1.0:t=fill',
    'drawbox=x=362:y=278:w=308:h=390:color=#43f08a@0.9:t=3',
    'drawbox=x=362:y=278:w=308:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'DIST A • STATE 2', 388, 295, 20, '#43f08a'),
    dt(FONT_MONO, '28.0%', 384, 375, 72, '#43f08a'),
    dt(FONT_BOLD, 'Second State', 390, 488, 24, '#ffffff'),
    'drawbox=x=390:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=390:y=548:w=71:h=22:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO_REG, '0.280 Probability', 390, 598, 19, '#a7f3d0'),

    // Card 3: State 3 (20.0%)
    'drawbox=x=692:y=278:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=692:y=278:w=308:h=390:color=#38bdf8@0.85:t=3',
    'drawbox=x=692:y=278:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'DIST A • STATE 3', 718, 295, 20, '#38bdf8'),
    dt(FONT_MONO, '20.0%', 714, 375, 72, '#ffffff'),
    dt(FONT_BOLD, 'Third State', 720, 488, 24, '#cbd5e1'),
    'drawbox=x=720:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=720:y=548:w=50:h=22:color=#a7f3d0@1.0:t=fill',
    dt(FONT_MONO_REG, '0.200 Probability', 720, 598, 19, '#94a3b8'),

    // Bottom Hero Card: Distribution A Summary (y=696..1112)
    'drawbox=x=32:y=696:w=968:h=416:color=#081722@1.0:t=fill',
    'drawbox=x=32:y=696:w=968:h=416:color=#38bdf8@0.95:t=3',
    'drawbox=x=32:y=696:w=968:h=58:color=#0d2136@1.0:t=fill',
    dt(FONT_MONO, 'DISTRIBUTION A  •  COMPLETE 100.0% PROBABILITY PROFILE', 64, 715, 21, '#38bdf8'),

    // Left Giant Box: State 1 Weight (52.0%)
    'drawbox=x=60:y=782:w=430:h=196:color=#061019@1.0:t=fill',
    'drawbox=x=60:y=782:w=430:h=196:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'STATE 1 SHARE (A)', 92, 804, 21, '#38bdf8'),
    dt(FONT_MONO, '52.0%', 86, 846, 82, '#ffffff'),
    dt(FONT_BOLD, 'Highest Concentration', 92, 940, 21, '#94a3b8'),

    // Right Giant Box: Total Distribution Sum (100.0%)
    'drawbox=x=514:y=782:w=456:h=196:color=#071e16@1.0:t=fill',
    'drawbox=x=514:y=782:w=456:h=196:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, 'DISTRIBUTION A SUM', 546, 804, 21, '#43f08a'),
    dt(FONT_MONO, '100.0%', 540, 846, 82, '#43f08a'),
    dt(FONT_BOLD, '52.0% + 28.0% + 20.0%', 546, 940, 21, '#ffffff'),

    // Bottom Equation Strip
    'drawbox=x=60:y=1004:w=910:h=80:color=#0b1624@1.0:t=fill',
    'drawbox=x=60:y=1004:w=910:h=80:color=#1e3148@1.0:t=2',
    dt(FONT_MONO, 'DIST A:   52.0%   +   28.0%   +   20.0%   =   100.0%', '(w-text_w)/2', 1032, 24, '#ffffff')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 2. Build Stage 2 (1032x1140 padded -> 2320x2564)
// Focus: Distribution B (46.0%, 31.5%, 22.5% = 100.0%) & Percentage-Point Gap (+6.0 pp, -3.5 pp, -2.5 pp)
function buildStage2DistributionBAndGap() {
  const stageOut = path.join(TMP_DIR, 'stage2_distB_2320x2564.png');

  const drawCommands = [
    // Top Header Banner (y=24..136)
    'drawbox=x=32:y=24:w=968:h=112:color=#091624@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=112:color=#fbbf24@0.9:t=3',
    dt(FONT_MONO, 'DISTRIBUTION B  (46.0% + 31.5% + 22.5% = 100.0%)', '(w-text_w)/2', 44, 22, '#fbbf24'),
    dt(FONT_MONO, 'Spread (A − B):   +6.0 pp   |   -3.5 pp   |   -2.5 pp', '(w-text_w)/2', 84, 27, '#ffffff'),

    // 3 Large Distribution B Cards with Percentage-Point Delta Badges (y=156..522)
    // Card 1: State 1 (46.0% in B vs 52.0% in A -> +6.0 pp gap)
    'drawbox=x=32:y=156:w=308:h=366:color=#071e16@1.0:t=fill',
    'drawbox=x=32:y=156:w=308:h=366:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=156:w=308:h=52:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'DIST B • STATE 1', 58, 172, 20, '#43f08a'),
    dt(FONT_MONO, '46.0%', 54, 236, 70, '#ffffff'),
    dt(FONT_BOLD, 'vs 52.0% in Dist A', 58, 336, 22, '#a7f3d0'),
    'drawbox=x=58:y=386:w=256:h=56:color=#051610@1.0:t=fill',
    'drawbox=x=58:y=386:w=256:h=56:color=#43f08a@1.0:t=2',
    dt(FONT_MONO, '+6.0 pp Gap', 88, 401, 26, '#43f08a'),
    dt(FONT_MONO_REG, 'Positive Shift (A − B)', 58, 466, 17, '#a7f3d0'),

    // Card 2: State 2 (31.5% in B vs 28.0% in A -> -3.5 pp gap)
    'drawbox=x=362:y=156:w=308:h=366:color=#161209@1.0:t=fill',
    'drawbox=x=362:y=156:w=308:h=366:color=#fbbf24@0.95:t=3',
    'drawbox=x=362:y=156:w=308:h=52:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'DIST B • STATE 2', 388, 172, 20, '#fbbf24'),
    dt(FONT_MONO, '31.5%', 384, 236, 70, '#fbbf24'),
    dt(FONT_BOLD, 'vs 28.0% in Dist A', 388, 336, 22, '#fde68a'),
    'drawbox=x=388:y=386:w=256:h=56:color=#120f07@1.0:t=fill',
    'drawbox=x=388:y=386:w=256:h=56:color=#fbbf24@0.95:t=2',
    dt(FONT_MONO, '-3.5 pp Gap', 418, 401, 26, '#fbbf24'),
    dt(FONT_MONO_REG, 'Negative Shift (A − B)', 388, 466, 17, '#fde68a'),

    // Card 3: State 3 (22.5% in B vs 20.0% in A -> -2.5 pp gap)
    'drawbox=x=692:y=156:w=308:h=366:color=#091524@1.0:t=fill',
    'drawbox=x=692:y=156:w=308:h=366:color=#38bdf8@0.95:t=3',
    'drawbox=x=692:y=156:w=308:h=52:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'DIST B • STATE 3', 718, 172, 20, '#38bdf8'),
    dt(FONT_MONO, '22.5%', 714, 236, 70, '#38bdf8'),
    dt(FONT_BOLD, 'vs 20.0% in Dist A', 718, 336, 22, '#cbd5e1'),
    'drawbox=x=718:y=386:w=256:h=56:color=#061220@1.0:t=fill',
    'drawbox=x=718:y=386:w=256:h=56:color=#38bdf8@0.95:t=2',
    dt(FONT_MONO, '-2.5 pp Gap', 748, 401, 26, '#38bdf8'),
    dt(FONT_MONO_REG, 'Negative Shift (A − B)', 718, 466, 17, '#94a3b8'),

    // Bottom Side-by-Side State Comparison & Spread Panel (y=544..1112)
    'drawbox=x=32:y=544:w=968:h=568:color=#09131f@1.0:t=fill',
    'drawbox=x=32:y=544:w=968:h=568:color=#38bdf8@0.9:t=3',
    'drawbox=x=32:y=544:w=968:h=56:color=#0e1e32@1.0:t=fill',
    dt(FONT_MONO, 'PERCENTAGE-POINT SPREAD BY STATE  (DIST A vs. DIST B)', 64, 562, 20, '#38bdf8'),

    // Row 1: State 1 (52.0% vs 46.0% -> +6.0 pp)
    'drawbox=x=60:y=620:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=620:w=912:h=142:color=#43f08a@0.85:t=2',
    dt(FONT_BOLD, 'State 1', 88, 642, 25, '#ffffff'),
    dt(FONT_MONO, 'A: 52.0%   vs   B: 46.0%', 236, 640, 30, '#cbd5e1'),
    dt(FONT_MONO, '+6.0 pp', 776, 638, 34, '#43f08a'),
    'drawbox=x=88:y=700:w=856:h=26:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=700:w=445:h=26:color=#43f08a@1.0:t=fill',
    'drawbox=x=88:y=700:w=394:h=26:color=#38bdf8@0.95:t=fill',

    // Row 2: State 2 (28.0% vs 31.5% -> -3.5 pp)
    'drawbox=x=60:y=780:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=780:w=912:h=142:color=#fbbf24@0.85:t=2',
    dt(FONT_BOLD, 'State 2', 88, 802, 25, '#ffffff'),
    dt(FONT_MONO, 'A: 28.0%   vs   B: 31.5%', 236, 800, 30, '#cbd5e1'),
    dt(FONT_MONO, '-3.5 pp', 776, 798, 34, '#fbbf24'),
    'drawbox=x=88:y=860:w=856:h=26:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=860:w=270:h=26:color=#fbbf24@0.95:t=fill',
    'drawbox=x=88:y=860:w=240:h=26:color=#38bdf8@0.95:t=fill',

    // Row 3: State 3 (20.0% vs 22.5% -> -2.5 pp)
    'drawbox=x=60:y=940:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=940:w=912:h=142:color=#38bdf8@0.85:t=2',
    dt(FONT_BOLD, 'State 3', 88, 962, 25, '#ffffff'),
    dt(FONT_MONO, 'A: 20.0%   vs   B: 22.5%', 236, 960, 30, '#cbd5e1'),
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
// Focus: Net Spread Summary (+6.0 pp - 3.5 pp - 2.5 pp = 0.0 pp Net Difference)
function buildStage3NetSpreadBalance() {
  const stageOut = path.join(TMP_DIR, 'stage3_spread_2320x2564.png');

  const drawCommands = [
    // Top Header Pill (y=24..92)
    'drawbox=x=32:y=24:w=968:h=64:color=#072118@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=64:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'NET SPREAD SUMMARY  •  ZERO-SUM SHIFT CONSERVATION', '(w-text_w)/2', 44, 21, '#43f08a'),

    // 3 Giant Shift Balance Cards (y=112..502)
    // Card 1: Positive Shift (+6.0 pp)
    'drawbox=x=32:y=112:w=308:h=390:color=#072118@1.0:t=fill',
    'drawbox=x=32:y=112:w=308:h=390:color=#43f08a@1.0:t=3',
    'drawbox=x=32:y=112:w=308:h=54:color=#0b2f22@1.0:t=fill',
    dt(FONT_MONO, 'POSITIVE SHIFT', 64, 129, 20, '#43f08a'),
    dt(FONT_MONO, '+6.0', 58, 204, 74, '#43f08a'),
    dt(FONT_BOLD, 'Percentage Points', 58, 314, 23, '#ffffff'),
    'drawbox=x=60:y=372:w=252:h=56:color=#051610@1.0:t=fill',
    'drawbox=x=60:y=372:w=252:h=56:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, 'State 1: +6.0 pp', 76, 388, 22, '#43f08a'),
    dt(FONT_MONO_REG, '52.0% vs 46.0%', 58, 450, 18, '#a7f3d0'),

    // Card 2: Combined Negative Shifts (-6.0 pp)
    'drawbox=x=362:y=112:w=308:h=390:color=#161209@1.0:t=fill',
    'drawbox=x=362:y=112:w=308:h=390:color=#fbbf24@0.95:t=3',
    'drawbox=x=362:y=112:w=308:h=54:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'NEGATIVE SHIFTS', 388, 129, 20, '#fbbf24'),
    dt(FONT_MONO, '-6.0', 388, 204, 74, '#fbbf24'),
    dt(FONT_BOLD, 'Percentage Points', 388, 314, 23, '#fde68a'),
    'drawbox=x=390:y=372:w=252:h=56:color=#120f07@1.0:t=fill',
    'drawbox=x=390:y=372:w=252:h=56:color=#fbbf24@0.9:t=2',
    dt(FONT_MONO, '-3.5 & -2.5 pp', 416, 388, 22, '#fbbf24'),
    dt(FONT_MONO_REG, 'States 2 & 3 Combined', 388, 450, 18, '#fde68a'),

    // Card 3: Net Difference (0.0 pp)
    'drawbox=x=692:y=112:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=692:y=112:w=308:h=390:color=#38bdf8@1.0:t=3',
    'drawbox=x=692:y=112:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'NET DIFFERENCE', 722, 129, 20, '#38bdf8'),
    dt(FONT_MONO, '0.0', 734, 204, 74, '#ffffff'),
    dt(FONT_BOLD, 'Balanced Spread', 724, 314, 23, '#38bdf8'),
    'drawbox=x=720:y=372:w=252:h=56:color=#061220@1.0:t=fill',
    'drawbox=x=720:y=372:w=252:h=56:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, 'Zero Net Shift', 744, 388, 22, '#38bdf8'),
    dt(FONT_MONO_REG, 'Both Totals = 100.0%', 724, 450, 18, '#cbd5e1'),

    // Bottom Comparison Panel: Positive & Negative Shifts Balance Out (y=528..1112)
    'drawbox=x=32:y=528:w=968:h=584:color=#08131f@1.0:t=fill',
    'drawbox=x=32:y=528:w=968:h=584:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=528:w=968:h=58:color=#0b281d@1.0:t=fill',
    dt(FONT_MONO, 'HOW PERCENTAGE-POINT SHIFTS BALANCE TO ZERO NET CHANGE', 64, 546, 20, '#43f08a'),

    // Visual Zero-Center Balance Chart
    dt(FONT_BOLD, '1. State 1 Positive Gain (Distribution A vs. B)', 68, 616, 22, '#ffffff'),
    dt(FONT_MONO, '+6.0 pp', 834, 614, 26, '#43f08a'),
    'drawbox=x=68:y=656:w=896:h=54:color=#0d1826@1.0:t=fill',
    'drawbox=x=516:y=656:w=360:h=54:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO, '+6.0 pp', 646, 670, 23, '#050a12'),

    dt(FONT_BOLD, '2. State 2 & State 3 Negative Offsets (-3.5 pp and -2.5 pp)', 68, 744, 22, '#ffffff'),
    dt(FONT_MONO, '-6.0 pp', 834, 742, 26, '#fbbf24'),
    'drawbox=x=68:y=784:w=896:h=54:color=#0d1826@1.0:t=fill',
    'drawbox=x=156:y=784:w=210:h=54:color=#fbbf24@0.95:t=fill',
    dt(FONT_MONO, '-3.5 pp', 214, 798, 22, '#050a12'),
    'drawbox=x=368:y=784:w=148:h=54:color=#38bdf8@0.95:t=fill',
    dt(FONT_MONO, '-2.5 pp', 396, 798, 21, '#050a12'),

    // Center 0.0 pp Axis Marker across both bars
    'drawbox=x=514:y=646:w=5:h=74:color=#ffffff@1.0:t=fill',
    'drawbox=x=514:y=774:w=5:h=74:color=#ffffff@1.0:t=fill',
    dt(FONT_MONO, '0.0 pp CENTER LINE', 416, 864, 19, '#38bdf8'),

    // Bottom Equation Box
    'drawbox=x=68:y=926:w=896:h=148:color=#061a13@1.0:t=fill',
    'drawbox=x=68:y=926:w=896:h=148:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, '(+6.0 pp)  +  (-3.5 pp)  +  (-2.5 pp)   =   0.0 pp NET', '(w-text_w)/2', 958, 26, '#ffffff'),
    dt(FONT_BOLD, 'Every positive shift is matched by an equal negative shift across states', '(w-text_w)/2', 1018, 19, '#a7f3d0')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 4. Build Stage 4 (1032x1140 padded -> 2320x2564): Clean Mathematical Closing Frame (00:25-00:28)
function buildStage4MathematicalClosing() {
  const stageOut = path.join(TMP_DIR, 'stage4_closing_2320x2564.png');

  const drawCommands = [
    // Top 3 Executive Summary Cards (y=36..316)
    'drawbox=x=32:y=36:w=308:h=260:color=#0a1422@1.0:t=fill',
    'drawbox=x=32:y=36:w=308:h=260:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, 'DISTRIBUTION A', 58, 64, 20, '#38bdf8'),
    dt(FONT_MONO, '100.0%', 54, 118, 64, '#ffffff'),
    dt(FONT_BOLD, '52.0 | 28.0 | 20.0%', 58, 222, 20, '#cbd5e1'),

    'drawbox=x=362:y=36:w=308:h=260:color=#161209@1.0:t=fill',
    'drawbox=x=362:y=36:w=308:h=260:color=#fbbf24@0.9:t=2',
    dt(FONT_MONO, 'DISTRIBUTION B', 388, 64, 20, '#fbbf24'),
    dt(FONT_MONO, '100.0%', 384, 118, 64, '#fbbf24'),
    dt(FONT_BOLD, '46.0 | 31.5 | 22.5%', 388, 222, 20, '#fde68a'),

    'drawbox=x=692:y=36:w=308:h=260:color=#072118@1.0:t=fill',
    'drawbox=x=692:y=36:w=308:h=260:color=#43f08a@1.0:t=3',
    dt(FONT_MONO, 'NET SPREAD SUM', 718, 64, 20, '#43f08a'),
    dt(FONT_MONO, '0.0 pp', 714, 118, 62, '#43f08a'),
    dt(FONT_BOLD, '+6.0 | -3.5 | -2.5 pp', 718, 222, 20, '#ffffff'),

    // Center Clean Mathematical Closing Card (y=332..1104)
    'drawbox=x=32:y=332:w=968:h=772:color=#07131e@1.0:t=fill',
    'drawbox=x=32:y=332:w=968:h=772:color=#43f08a@0.95:t=3',

    'drawbox=x=196:y=396:w=640:h=56:color=#0b281d@1.0:t=fill',
    'drawbox=x=196:y=396:w=640:h=56:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'STATISTICAL PROBABILITY COMPARISON', '(w-text_w)/2', 412, 22, '#43f08a'),

    dt(FONT_BOLD, 'Compare Every', '(w-text_w)/2', 504, 62, '#ffffff'),
    dt(FONT_BOLD, 'Percentage Point Clearly', '(w-text_w)/2', 584, 58, '#43f08a'),
    'drawbox=x=216:y=674:w=600:h=4:color=#43f08a@0.9:t=fill',

    dt(FONT_MONO_REG, 'Two 100% Distributions  •  Point-by-Point Spread  •  Zero Net Shift', '(w-text_w)/2', 722, 21, '#cbd5e1'),

    // 3 State Spread Pills at Bottom
    'drawbox=x=68:y=822:w=280:h=196:color=#082219@1.0:t=fill',
    'drawbox=x=68:y=822:w=280:h=196:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'STATE 1', 142, 854, 23, '#43f08a'),
    dt(FONT_MONO, '+6.0 pp', 120, 902, 38, '#ffffff'),
    dt(FONT_MONO_REG, '52.0% vs 46.0%', 116, 964, 19, '#a7f3d0'),

    'drawbox=x=376:y=822:w=280:h=196:color=#161209@1.0:t=fill',
    'drawbox=x=376:y=822:w=280:h=196:color=#fbbf24@0.85:t=2',
    dt(FONT_MONO, 'STATE 2', 450, 854, 23, '#fbbf24'),
    dt(FONT_MONO, '-3.5 pp', 430, 902, 38, '#fbbf24'),
    dt(FONT_MONO_REG, '28.0% vs 31.5%', 424, 964, 19, '#fde68a'),

    'drawbox=x=684:y=822:w=280:h=196:color=#0b1828@1.0:t=fill',
    'drawbox=x=684:y=822:w=280:h=196:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'STATE 3', 758, 854, 23, '#38bdf8'),
    dt(FONT_MONO, '-2.5 pp', 738, 902, 38, '#38bdf8'),
    dt(FONT_MONO_REG, '20.0% vs 22.5%', 732, 964, 19, '#cbd5e1')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 5. Build Dedicated Editorial 9:16 Cover Image (1080x1920)
// Strictly mathematical & abstract — zero sports, zero brand names, zero URLs!
function buildEditorialCoverImage() {
  const drawCommands = [
    // Top Mathematical Header Pill
    'drawbox=x=44:y=48:w=992:h=68:color=#0a1524@1.0:t=fill',
    'drawbox=x=44:y=48:w=992:h=68:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, '● PROBABILITY DISTRIBUTIONS', 78, 70, 24, '#43f08a'),
    dt(FONT_MONO, 'PERCENTAGE-POINT SPREAD', 628, 72, 21, '#38bdf8'),

    // Bold Editorial Cover Title
    dt(FONT_BOLD, 'TWO DISTRIBUTIONS,', '(w-text_w)/2', 154, 56, '#ffffff'),
    dt(FONT_BOLD, 'ONE SPREAD', '(w-text_w)/2', 230, 68, '#43f08a'),
    dt(FONT_MONO, 'COMPARING DISCRETE 100% PROBABILITY PROFILES', '(w-text_w)/2', 318, 22, '#38bdf8'),
    'drawbox=x=190:y=362:w=700:h=4:color=#43f08a@0.9:t=fill',

    // Two Giant Side-by-Side Distribution Cards (y=404..834)
    // Left Card: Distribution A (100.0%)
    'drawbox=x=56:y=404:w=468:h=420:color=#091524@1.0:t=fill',
    'drawbox=x=56:y=404:w=468:h=420:color=#38bdf8@0.95:t=3',
    'drawbox=x=56:y=404:w=468:h=58:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'DISTRIBUTION A', 88, 422, 23, '#38bdf8'),
    dt(FONT_MONO, '52.0%', 82, 502, 92, '#ffffff'),
    dt(FONT_BOLD, 'State 1 Primary Share', 88, 636, 28, '#38bdf8'),
    'drawbox=x=88:y=698:w=404:h=2:color=#1e3a5f@1.0:t=fill',
    dt(FONT_MONO_REG, '52.0% + 28.0% + 20.0% = 100%', 88, 732, 21, '#cbd5e1'),

    // Right Card: Distribution B (100.0%)
    'drawbox=x=556:y=404:w=468:h=420:color=#161209@1.0:t=fill',
    'drawbox=x=556:y=404:w=468:h=420:color=#fbbf24@0.95:t=3',
    'drawbox=x=556:y=404:w=468:h=58:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'DISTRIBUTION B', 588, 422, 23, '#fbbf24'),
    dt(FONT_MONO, '46.0%', 582, 502, 92, '#fbbf24'),
    dt(FONT_BOLD, 'State 1 Primary Share', 588, 636, 28, '#ffffff'),
    'drawbox=x=588:y=698:w=404:h=2:color=#3a2e16@1.0:t=fill',
    dt(FONT_MONO_REG, '46.0% + 31.5% + 22.5% = 100%', 588, 732, 21, '#fde68a'),

    // Center Hero Percentage-Point Spread Card (y=860..1420)
    'drawbox=x=56:y=860:w=968:h=560:color=#081521@1.0:t=fill',
    'drawbox=x=56:y=860:w=968:h=560:color=#43f08a@0.95:t=4',
    'drawbox=x=56:y=860:w=968:h=62:color=#0b281d@1.0:t=fill',
    dt(FONT_MONO, 'PERCENTAGE-POINT SPREAD ACROSS ALL THREE STATES', '(w-text_w)/2', 879, 23, '#43f08a'),

    // 3 Large State Spread Bars inside Hero Card
    'drawbox=x=92:y=956:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=956:w=896:h=118:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'STATE 1:   52.0% vs 46.0%   →   +6.0 pp', 124, 976, 31, '#43f08a'),
    'drawbox=x=124:y=1028:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1028:w=432:h=24:color=#43f08a@1.0:t=fill',

    'drawbox=x=92:y=1098:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=1098:w=896:h=118:color=#fbbf24@0.85:t=2',
    dt(FONT_MONO, 'STATE 2:   28.0% vs 31.5%   →   -3.5 pp', 124, 1118, 31, '#fbbf24'),
    'drawbox=x=124:y=1170:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1170:w=262:h=24:color=#fbbf24@1.0:t=fill',

    'drawbox=x=92:y=1240:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=1240:w=896:h=118:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'STATE 3:   20.0% vs 22.5%   →   -2.5 pp', 124, 1260, 31, '#38bdf8'),
    'drawbox=x=124:y=1312:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1312:w=187:h=24:color=#38bdf8@1.0:t=fill',

    dt(FONT_MONO_REG, 'Positive and negative shifts balance out to zero net difference', '(w-text_w)/2', 1378, 21, '#94a3b8'),

    // Bottom Net Spread Balance & Mathematical Footer (y=1456..1860)
    'drawbox=x=56:y=1456:w=968:h=210:color=#071d16@1.0:t=fill',
    'drawbox=x=56:y=1456:w=968:h=210:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, 'NET SPREAD BALANCE ACROSS 100% DISTRIBUTIONS', '(w-text_w)/2', 1486, 23, '#43f08a'),
    dt(FONT_MONO, '(+6.0 pp)  +  (-3.5 pp)  +  (-2.5 pp)  =  0.0 pp', '(w-text_w)/2', 1545, 29, '#ffffff'),
    dt(FONT_BOLD, 'Compare every percentage point clearly across discrete states', '(w-text_w)/2', 1612, 22, '#a7f3d0'),

    'drawbox=x=56:y=1698:w=968:h=162:color=#0a1320@1.0:t=fill',
    'drawbox=x=56:y=1698:w=968:h=162:color=#38bdf8@0.9:t=3',
    dt(FONT_MONO, 'PROBABILITY & STATISTICS', '(w-text_w)/2', 1730, 42, '#ffffff'),
    dt(FONT_MONO_REG, 'DISCRETE DISTRIBUTIONS  •  PERCENTAGE-POINT SPREADS', '(w-text_w)/2', 1802, 21, '#43f08a')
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

        // Pure Mathematical Top Bar (no brand names, no URLs, no scrubbers!)
        'drawbox=x=36:y=36:w=1008:h=58:color=#0b1523@1.0:t=fill',
        'drawbox=x=36:y=36:w=1008:h=58:color=#1e3148@1.0:t=2',
        dt(FONT_MONO, '● PROBABILITY & STATISTICS', 60, 55, 22, '#43f08a'),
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

        // Pure Mathematical Footer Bar (y=1832..1890)
        dt(FONT_MONO, 'DISCRETE DISTRIBUTIONS  •  PERCENTAGE-POINT SPREAD  •  100% BASELINE', '(w-text_w)/2', 1848, 18, '#94a3b8')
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
// Total speech + natural 0.24s breaths spans 00:00.15 to ~00:27.63 — zero silent dead air in 00:26-00:28!
async function synthesizeMainVoiceover() {
  const sentences = [
    {
      text: 'Two valid probability distributions can both sum to one hundred percent and still look quite different.',
      minStartSec: 0.15
    },
    {
      text: 'Distribution A places fifty-two percent on the first state, while Distribution B places forty-six percent.',
      minStartSec: 6.60
    },
    {
      text: 'That creates a six-point gap right there.',
      minStartSec: 13.84
    },
    {
      text: 'Across all three states, positive shifts and negative shifts balance out to zero net difference.',
      minStartSec: 16.48
    },
    {
      text: 'Looking at the spread in percentage points makes every shift easy to read.',
      minStartSec: 23.14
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
    const actualStartSec = Math.max(item.minStartSec, prevEndSec + 0.24);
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
  const stage1 = buildStage1DistributionA();
  const stage2 = buildStage2DistributionBAndGap();
  const stage3 = buildStage3NetSpreadBalance();
  const stage4 = buildStage4MathematicalClosing();

  console.log('Building dedicated 9:16 editorial cover image...');
  buildEditorialCoverImage();

  // 8 active camera movements (every 3.0 to 4.0 seconds) totaling 28.0 seconds:
  // 00:00-00:04 (4.0s), 00:04-00:07.5 (3.5s), 00:07.5-00:11 (3.5s),
  // 00:11-00:15 (4.0s), 00:15-00:19 (4.0s), 00:19-00:22 (3.0s), 00:22-00:25 (3.0s), 00:25-00:28 (3.0s)
  const segments = [
    // 00:00 - 00:04 (4.0s — Shot 1: Hook): Clean 9:16 hook zooming onto side-by-side probability bars
    {
      segIdx: 0,
      inputImg: stage1,
      durationSec: 4.0,
      zExpr: '1.08+0.14*(on/120)',
      xExpr: '90+120*(on/120)',
      yExpr: '70+110*(on/120)',
      sectionPill: 'DISCRETE DISTRIBUTIONS',
      topHeadline: 'TWO DISTRIBUTIONS, ONE SPREAD',
      topSub: 'SIDE-BY-SIDE 100% PROBABILITY PROFILES',
      metricLeftTitle: 'DISTRIBUTION A',
      metricLeftVal: '52.0% | 28.0% | 20.0%',
      metricRightTitle: 'DISTRIBUTION B',
      metricRightVal: '46.0% | 31.5% | 22.5%',
      captionLine1: '"Two valid probability distributions can both',
      captionLine2: 'sum to 100% and still look quite different."'
    },
    // 00:04 - 00:07.5 (3.5s — Shot 2A): Zoom into Distribution A (52.0%, 28.0%, 20.0% = 100.0%)
    {
      segIdx: 1,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.22+0.06*(on/105)',
      xExpr: '110+180*(on/105)',
      yExpr: '200+90*(on/105)',
      sectionPill: 'DISTRIBUTION A',
      topHeadline: 'DISTRIBUTION A BREAKDOWN',
      topSub: 'STATE 1: 52.0%  •  STATE 2: 28.0%  •  STATE 3: 20.0%',
      metricLeftTitle: 'STATE 1 SHARE (A)',
      metricLeftVal: '52.0%  (0.520)',
      metricRightTitle: 'DISTRIBUTION A SUM',
      metricRightVal: '100.0%  (Valid Total)',
      captionLine1: '"Distribution A places fifty-two percent',
      captionLine2: 'on the first state..."'
    },
    // 00:07.5 - 00:11 (3.5s — Shot 2B): Pan down onto Distribution A 100.0% Summary & State 1 concentration
    {
      segIdx: 2,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.26-0.10*(on/105)',
      xExpr: '250-110*(on/105)',
      yExpr: '310+140*(on/105)',
      sectionPill: 'STATE SHARES (A)',
      topHeadline: '52.0% ON THE FIRST STATE',
      topSub: '52.0%  +  28.0%  +  20.0%   =   100.0%',
      metricLeftTitle: 'FIRST STATE (A)',
      metricLeftVal: '52.0% Primary Share',
      metricRightTitle: 'REMAINING STATES (A)',
      metricRightVal: '28.0% + 20.0% = 48.0%',
      captionLine1: '"...while Distribution B places',
      captionLine2: 'forty-six percent."'
    },
    // 00:11 - 00:15 (4.0s — Shot 3A): Zoom into Distribution B (46.0%, 31.5%, 22.5% = 100.0%)
    {
      segIdx: 3,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.10+0.14*(on/120)',
      xExpr: '100+160*(on/120)',
      yExpr: '110+120*(on/120)',
      sectionPill: 'DISTRIBUTION B',
      topHeadline: 'DISTRIBUTION B & POINT GAP',
      topSub: 'STATE 1: 46.0%  •  STATE 2: 31.5%  •  STATE 3: 22.5%',
      metricLeftTitle: 'STATE 1: A vs B',
      metricLeftVal: '52.0% vs 46.0%',
      metricRightTitle: 'STATE 1 SPREAD',
      metricRightVal: '+6.0 pp Gap',
      captionLine1: '"...while Distribution B places 46 percent.',
      captionLine2: 'That creates a six-point gap right there."'
    },
    // 00:15 - 00:19 (4.0s — Shot 3B): Pan down across percentage-point gaps (+6.0 pp, -3.5 pp, -2.5 pp)
    {
      segIdx: 4,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.22-0.08*(on/120)',
      xExpr: '210-80*(on/120)',
      yExpr: '280+150*(on/120)',
      sectionPill: 'POINT-BY-POINT GAP',
      topHeadline: 'PERCENTAGE-POINT SPREAD',
      topSub: 'STATE 1: +6.0 pp  •  STATE 2: -3.5 pp  •  STATE 3: -2.5 pp',
      metricLeftTitle: 'POSITIVE SHIFT',
      metricLeftVal: '+6.0 pp  (State 1)',
      metricRightTitle: 'NEGATIVE SHIFTS',
      metricRightVal: '-3.5 pp  &  -2.5 pp',
      captionLine1: '"Across all three states, positive shifts',
      captionLine2: 'and negative shifts balance out..."'
    },
    // 00:19 - 00:22 (3.0s — Shot 4A): Zoom onto Net Spread Summary (+6.0 pp vs -6.0 pp = 0.0 pp)
    {
      segIdx: 5,
      inputImg: stage3,
      durationSec: 3.0,
      zExpr: '1.10+0.14*(on/90)',
      xExpr: '100+150*(on/90)',
      yExpr: '110+120*(on/90)',
      sectionPill: 'NET SPREAD BALANCE',
      topHeadline: 'ZERO NET DIFFERENCE',
      topSub: '+6.0 pp GAIN  vs  -6.0 pp OFFSET  =  0.0 pp',
      metricLeftTitle: 'COMBINED SHIFTS',
      metricLeftVal: '+6.0 pp  /  -6.0 pp',
      metricRightTitle: 'NET SPREAD TOTAL',
      metricRightVal: '0.0 pp Difference',
      captionLine1: '"...positive shifts and negative shifts',
      captionLine2: 'balance out to zero net difference."'
    },
    // 00:22 - 00:25 (3.0s — Shot 4B): Pan down onto the zero-center shift balance bars
    {
      segIdx: 6,
      inputImg: stage3,
      durationSec: 3.0,
      zExpr: '1.24-0.10*(on/90)',
      xExpr: '220-90*(on/90)',
      yExpr: '280+150*(on/90)',
      sectionPill: 'SHIFT CONSERVATION',
      topHeadline: 'BALANCED ACROSS ALL STATES',
      topSub: '(+6.0 pp)  +  (-3.5 pp)  +  (-2.5 pp)   =   0.0 pp',
      metricLeftTitle: 'STATE SPREADS',
      metricLeftVal: '+6.0 | -3.5 | -2.5 pp',
      metricRightTitle: 'CONSERVATION LAW',
      metricRightVal: 'Sum of Shifts = 0.0 pp',
      captionLine1: '"Looking at the spread in percentage points',
      captionLine2: 'makes every shift easy to read."'
    },
    // 00:25 - 00:28 (3.0s — Shot 5: Clean Mathematical Closing Frame)
    {
      segIdx: 7,
      inputImg: stage4,
      durationSec: 3.0,
      zExpr: '1.20-0.10*(on/90)',
      xExpr: '190-70*(on/90)',
      yExpr: '230-100*(on/90)',
      sectionPill: 'PROBABILITY COMPARISON',
      topHeadline: 'COMPARE EVERY POINT CLEARLY',
      topSub: 'DIST A (100%)  •  DIST B (100%)  •  SPREAD (0.0 pp)',
      metricLeftTitle: 'POINT SPREADS',
      metricLeftVal: '+6.0 | -3.5 | -2.5 pp',
      metricRightTitle: 'NET BALANCE',
      metricRightVal: '0.0 pp Total Shift',
      captionLine1: '"Looking at the spread in percentage points',
      captionLine2: 'makes every shift easy to read."'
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
  console.log('Successfully generated 28s 9:16 Distribution Spread MP4:', OUT_MP4, 'Size:', stat.size, 'bytes');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
