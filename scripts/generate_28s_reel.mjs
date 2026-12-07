import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = '/app/applet';
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/probability_norm_28s_build';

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
// Focus: Why raw percentages pass 100% (62.1% + 27.8% + 16.7% = 106.6%, +6.6% extra share)
function buildStage1RawPercentages() {
  const stageOut = path.join(TMP_DIR, 'stage1_raw_2320x2564.png');

  const drawCommands = [
    // Top Visual Percentage Bar Card (y=24..254)
    'drawbox=x=32:y=24:w=968:h=230:color=#0a1422@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=230:color=#38bdf8@0.85:t=3',
    dt(FONT_MONO, 'RAW PERCENTAGE BAR READOUT', 64, 48, 21, '#38bdf8'),
    dt(FONT_MONO, 'TOTAL: 106.6%', 748, 46, 24, '#fbbf24'),

    // Stacked Horizontal Percentage Bar showing overflow past 100.0%
    'drawbox=x=64:y=98:w=904:h=58:color=#0e1c2f@1.0:t=fill',
    // Segment A (62.1% -> 510px)
    'drawbox=x=64:y=98:w=510:h=58:color=#38bdf8@0.95:t=fill',
    dt(FONT_MONO, '62.1%', 275, 114, 24, '#050a12'),
    // Segment B (27.8% -> 228px)
    'drawbox=x=578:y=98:w=228:h=58:color=#43f08a@0.95:t=fill',
    dt(FONT_MONO, '27.8%', 652, 114, 24, '#050a12'),
    // Segment C + Overflow past 100% (16.7% -> 158px, where last 58px is amber excess past 100%)
    'drawbox=x=810:y=98:w=158:h=58:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO, '16.7%', 818, 115, 21, '#050a12'),

    // 100.0% Baseline Marker Line at x=906
    'drawbox=x=906:y=84:w=5:h=86:color=#ffffff@1.0:t=fill',
    dt(FONT_MONO_REG, '100% BASELINE MARKER', 64, 184, 19, '#94a3b8'),
    dt(FONT_MONO, '+6.6% OVERFLOW PAST 100%', 618, 184, 20, '#fbbf24'),

    // 3 Large High-Contrast Raw Percentage Cards (y=278..678)
    // Card A: 62.1%
    'drawbox=x=32:y=278:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=32:y=278:w=308:h=390:color=#38bdf8@0.9:t=3',
    'drawbox=x=32:y=278:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'SHARE A (RAW)', 60, 295, 20, '#38bdf8'),
    dt(FONT_MONO, '62.1%', 54, 375, 72, '#ffffff'),
    dt(FONT_BOLD, 'Primary Share', 60, 488, 24, '#38bdf8'),
    'drawbox=x=60:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=60:y=548:w=165:h=22:color=#38bdf8@1.0:t=fill',
    dt(FONT_MONO_REG, 'Unscaled Input', 60, 598, 19, '#94a3b8'),

    // Card B: 27.8%
    'drawbox=x=362:y=278:w=308:h=390:color=#071e16@1.0:t=fill',
    'drawbox=x=362:y=278:w=308:h=390:color=#43f08a@0.9:t=3',
    'drawbox=x=362:y=278:w=308:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'SHARE B (RAW)', 390, 295, 20, '#43f08a'),
    dt(FONT_MONO, '27.8%', 384, 375, 72, '#43f08a'),
    dt(FONT_BOLD, 'Secondary Share', 390, 488, 24, '#ffffff'),
    'drawbox=x=390:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=390:y=548:w=82:h=22:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO_REG, 'Unscaled Input', 390, 598, 19, '#a7f3d0'),

    // Card C: 16.7%
    'drawbox=x=692:y=278:w=308:h=390:color=#17130a@1.0:t=fill',
    'drawbox=x=692:y=278:w=308:h=390:color=#f59e0b@0.9:t=3',
    'drawbox=x=692:y=278:w=308:h=54:color=#261e0e@1.0:t=fill',
    dt(FONT_MONO, 'SHARE C (RAW)', 720, 295, 20, '#fbbf24'),
    dt(FONT_MONO, '16.7%', 714, 375, 72, '#fbbf24'),
    dt(FONT_BOLD, 'Third Share', 720, 488, 24, '#ffffff'),
    'drawbox=x=720:y=548:w=252:h=22:color=#0e1c2e@1.0:t=fill',
    'drawbox=x=720:y=548:w=52:h=22:color=#f59e0b@1.0:t=fill',
    dt(FONT_MONO_REG, 'Unscaled Input', 720, 598, 19, '#fde68a'),

    // Bottom Hero Card: Sum Exceeding 100% (y=696..1112)
    'drawbox=x=32:y=696:w=968:h=416:color=#081722@1.0:t=fill',
    'drawbox=x=32:y=696:w=968:h=416:color=#fbbf24@0.95:t=3',
    'drawbox=x=32:y=696:w=968:h=58:color=#19180d@1.0:t=fill',
    dt(FONT_MONO, 'RAW PERCENTAGE SUM EXCEEDS 100% BASELINE', 64, 715, 21, '#fbbf24'),

    // Left Giant Sum Box (106.6%)
    'drawbox=x=60:y=782:w=430:h=196:color=#061019@1.0:t=fill',
    'drawbox=x=60:y=782:w=430:h=196:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'RAW TOTAL SUM', 92, 804, 21, '#38bdf8'),
    dt(FONT_MONO, '106.6%', 86, 846, 82, '#ffffff'),
    dt(FONT_BOLD, '62.1 + 27.8 + 16.7', 92, 940, 21, '#94a3b8'),

    // Right Giant Extra Share Box (+6.6%)
    'drawbox=x=514:y=782:w=456:h=196:color=#171308@1.0:t=fill',
    'drawbox=x=514:y=782:w=456:h=196:color=#fbbf24@0.95:t=2',
    dt(FONT_MONO, 'EXTRA SHARE ABOVE 100%', 546, 804, 21, '#fbbf24'),
    dt(FONT_MONO, '+6.6%', 546, 846, 82, '#fbbf24'),
    dt(FONT_BOLD, 'Shifts Baseline Upward', 546, 940, 21, '#ffffff'),

    // Bottom Equation Strip
    'drawbox=x=60:y=1004:w=910:h=80:color=#0b1624@1.0:t=fill',
    'drawbox=x=60:y=1004:w=910:h=80:color=#1e3148@1.0:t=2',
    dt(FONT_MONO, '62.1%  +  27.8%  +  16.7%   =   106.6%  (+6.6% EXCESS)', '(w-text_w)/2', 1032, 23, '#ffffff')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 2. Build Stage 2 (1032x1140 padded -> 2320x2564)
// Focus: Proportional Normalization Scaling (Raw % ÷ 1.066 -> 100.0% Clean Baseline)
function buildStage2ProportionalScaling() {
  const stageOut = path.join(TMP_DIR, 'stage2_scaling_2320x2564.png');

  const drawCommands = [
    // Top Formula Banner (y=24..148)
    'drawbox=x=32:y=24:w=968:h=124:color=#071f17@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=124:color=#43f08a@0.9:t=3',
    dt(FONT_MONO, 'PROPORTIONAL NORMALIZATION FORMULA', '(w-text_w)/2', 46, 21, '#43f08a'),
    dt(FONT_MONO, 'Normalized %  =  (Raw %  ÷  106.6)  ×  100', '(w-text_w)/2', 88, 31, '#ffffff'),

    // 2 Giant Side-by-Side Total Cards (y=172..512)
    // Left Card: Raw Sum 106.6%
    'drawbox=x=32:y=172:w=470:h=340:color=#161209@1.0:t=fill',
    'drawbox=x=32:y=172:w=470:h=340:color=#f59e0b@0.9:t=3',
    'drawbox=x=32:y=172:w=470:h=54:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'BEFORE NORMALIZATION', 62, 189, 21, '#fbbf24'),
    dt(FONT_MONO, '106.6%', 62, 256, 86, '#fbbf24'),
    dt(FONT_BOLD, 'Unscaled Raw Sum', 62, 374, 27, '#ffffff'),
    'drawbox=x=62:y=424:w=410:h=22:color=#0d1826@1.0:t=fill',
    'drawbox=x=62:y=424:w=410:h=22:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO_REG, 'Includes +6.6% Extra Share', 62, 464, 19, '#fde68a'),

    // Right Card: Normalized Sum 100.0%
    'drawbox=x=530:y=172:w=470:h=340:color=#071e16@1.0:t=fill',
    'drawbox=x=530:y=172:w=470:h=340:color=#43f08a@1.0:t=3',
    'drawbox=x=530:y=172:w=470:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'AFTER NORMALIZATION', 560, 189, 21, '#43f08a'),
    dt(FONT_MONO, '100.0%', 560, 256, 86, '#43f08a'),
    dt(FONT_BOLD, 'Clean Baseline Total', 560, 374, 27, '#ffffff'),
    'drawbox=x=560:y=424:w=410:h=22:color=#0d1826@1.0:t=fill',
    'drawbox=x=560:y=424:w=375:h=22:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO_REG, 'Scaled Evenly by ÷ 1.066', 560, 464, 19, '#a7f3d0'),

    // Bottom Proportional Scaling Breakdown Panel (y=536..1112)
    'drawbox=x=32:y=536:w=968:h=576:color=#09131f@1.0:t=fill',
    'drawbox=x=32:y=536:w=968:h=576:color=#38bdf8@0.9:t=3',
    'drawbox=x=32:y=536:w=968:h=56:color=#0e1e32@1.0:t=fill',
    dt(FONT_MONO, 'PROPORTIONAL SCALING  •  EACH VALUE DIVIDED BY 1.066', 64, 554, 21, '#38bdf8'),

    // Row 1: Share A (62.1% ÷ 1.066 -> 58.3%)
    'drawbox=x=60:y=616:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=616:w=912:h=142:color=#38bdf8@0.8:t=2',
    dt(FONT_BOLD, 'Share A', 88, 638, 25, '#ffffff'),
    dt(FONT_MONO, '62.1%   ÷   1.066   →   58.3%', 260, 634, 34, '#43f08a'),
    'drawbox=x=88:y=696:w=856:h=28:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=696:w=532:h=28:color=#38bdf8@0.35:t=fill',
    'drawbox=x=88:y=696:w=498:h=28:color=#43f08a@1.0:t=fill',

    // Row 2: Share B (27.8% ÷ 1.066 -> 26.1%)
    'drawbox=x=60:y=778:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=778:w=912:h=142:color=#43f08a@0.8:t=2',
    dt(FONT_BOLD, 'Share B', 88, 800, 25, '#ffffff'),
    dt(FONT_MONO, '27.8%   ÷   1.066   →   26.1%', 260, 796, 34, '#43f08a'),
    'drawbox=x=88:y=858:w=856:h=28:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=858:w=238:h=28:color=#38bdf8@0.35:t=fill',
    'drawbox=x=88:y=858:w=223:h=28:color=#43f08a@1.0:t=fill',

    // Row 3: Share C (16.7% ÷ 1.066 -> 15.6%)
    'drawbox=x=60:y=940:w=912:h=142:color=#0c1828@1.0:t=fill',
    'drawbox=x=60:y=940:w=912:h=142:color=#38bdf8@0.8:t=2',
    dt(FONT_BOLD, 'Share C', 88, 962, 25, '#ffffff'),
    dt(FONT_MONO, '16.7%   ÷   1.066   →   15.6%', 260, 958, 34, '#43f08a'),
    'drawbox=x=88:y=1020:w=856:h=28:color=#07101a@1.0:t=fill',
    'drawbox=x=88:y=1020:w=143:h=28:color=#38bdf8@0.35:t=fill',
    'drawbox=x=88:y=1020:w=134:h=28:color=#43f08a@1.0:t=fill'
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 3. Build Stage 3 (1032x1140 padded -> 2320x2564)
// Focus: Adjusted Baseline Distribution View (58.3% + 26.1% + 15.6% = 100.0% Level Baseline)
function buildStage3BaselineDistribution() {
  const stageOut = path.join(TMP_DIR, 'stage3_distribution_2320x2564.png');

  const drawCommands = [
    // Top Header Pill (y=24..92)
    'drawbox=x=32:y=24:w=968:h=64:color=#072118@1.0:t=fill',
    'drawbox=x=32:y=24:w=968:h=64:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'NORMALIZED BASELINE DISTRIBUTION  (SUM = 100.0%)', '(w-text_w)/2', 44, 22, '#43f08a'),

    // 3 Giant Normalized Distribution Cards (y=112..502)
    // Card 1: 58.3%
    'drawbox=x=32:y=112:w=308:h=390:color=#072118@1.0:t=fill',
    'drawbox=x=32:y=112:w=308:h=390:color=#43f08a@1.0:t=3',
    'drawbox=x=32:y=112:w=308:h=54:color=#0b2f22@1.0:t=fill',
    dt(FONT_MONO, 'NORMALIZED A', 60, 129, 20, '#43f08a'),
    dt(FONT_MONO, '58.3%', 54, 206, 72, '#ffffff'),
    dt(FONT_BOLD, 'Was 62.1% Raw', 60, 318, 24, '#94a3b8'),
    'drawbox=x=60:y=372:w=252:h=56:color=#051610@1.0:t=fill',
    'drawbox=x=60:y=372:w=252:h=56:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, '-3.8% Shift', 92, 386, 26, '#43f08a'),
    dt(FONT_MONO_REG, 'True Baseline Share', 60, 450, 18, '#a7f3d0'),

    // Card 2: 26.1%
    'drawbox=x=362:y=112:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=362:y=112:w=308:h=390:color=#38bdf8@0.9:t=3',
    'drawbox=x=362:y=112:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'NORMALIZED B', 390, 129, 20, '#38bdf8'),
    dt(FONT_MONO, '26.1%', 384, 206, 72, '#38bdf8'),
    dt(FONT_BOLD, 'Was 27.8% Raw', 390, 318, 24, '#94a3b8'),
    'drawbox=x=390:y=372:w=252:h=56:color=#061220@1.0:t=fill',
    'drawbox=x=390:y=372:w=252:h=56:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, '-1.7% Shift', 422, 386, 26, '#38bdf8'),
    dt(FONT_MONO_REG, 'True Baseline Share', 390, 450, 18, '#cbd5e1'),

    // Card 3: 15.6%
    'drawbox=x=692:y=112:w=308:h=390:color=#091524@1.0:t=fill',
    'drawbox=x=692:y=112:w=308:h=390:color=#38bdf8@0.9:t=3',
    'drawbox=x=692:y=112:w=308:h=54:color=#0e2036@1.0:t=fill',
    dt(FONT_MONO, 'NORMALIZED C', 720, 129, 20, '#38bdf8'),
    dt(FONT_MONO, '15.6%', 714, 206, 72, '#ffffff'),
    dt(FONT_BOLD, 'Was 16.7% Raw', 720, 318, 24, '#94a3b8'),
    'drawbox=x=720:y=372:w=252:h=56:color=#061220@1.0:t=fill',
    'drawbox=x=720:y=372:w=252:h=56:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, '-1.1% Shift', 752, 386, 26, '#38bdf8'),
    dt(FONT_MONO_REG, 'True Baseline Share', 720, 450, 18, '#cbd5e1'),

    // Bottom Comparison Panel: Unscaled vs. Normalized Baseline Bars (y=528..1112)
    'drawbox=x=32:y=528:w=968:h=584:color=#08131f@1.0:t=fill',
    'drawbox=x=32:y=528:w=968:h=584:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=528:w=968:h=58:color=#0b281d@1.0:t=fill',
    dt(FONT_MONO, 'BASELINE COMPARISON:  RAW SUM VS. NORMALIZED 100%', 64, 546, 21, '#43f08a'),

    // Bar 1: Raw Unscaled Distribution (106.6%)
    dt(FONT_BOLD, '1. Unscaled Raw Percentages (Inflated Baseline)', 68, 616, 23, '#94a3b8'),
    dt(FONT_MONO, '106.6%', 854, 614, 26, '#fbbf24'),
    'drawbox=x=68:y=658:w=896:h=64:color=#0d1826@1.0:t=fill',
    'drawbox=x=68:y=658:w=516:h=64:color=#38bdf8@0.65:t=fill',
    dt(FONT_MONO, '62.1%', 280, 676, 25, '#ffffff'),
    'drawbox=x=588:y=658:w=230:h=64:color=#43f08a@0.65:t=fill',
    dt(FONT_MONO, '27.8%', 664, 676, 25, '#ffffff'),
    'drawbox=x=822:y=658:w=142:h=64:color=#f59e0b@0.95:t=fill',
    dt(FONT_MONO, '16.7%', 828, 677, 21, '#050a12'),

    // Bar 2: Normalized 100.0% Distribution (stops cleanly at the 100% line x=904)
    dt(FONT_BOLD, '2. Proportional Normalized Distribution (Level Baseline)', 68, 764, 23, '#ffffff'),
    dt(FONT_MONO, '100.0%', 848, 762, 26, '#43f08a'),
    'drawbox=x=68:y=806:w=836:h=64:color=#0d1826@1.0:t=fill',
    'drawbox=x=68:y=806:w=486:h=64:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO, '58.3%', 272, 824, 26, '#050a12'),
    'drawbox=x=558:y=806:w=216:h=64:color=#38bdf8@1.0:t=fill',
    dt(FONT_MONO, '26.1%', 626, 824, 26, '#050a12'),
    'drawbox=x=778:y=806:w=126:h=64:color=#a7f3d0@1.0:t=fill',
    dt(FONT_MONO, '15.6%', 802, 824, 23, '#050a12'),

    // Vertical 100.0% Alignment Markers on Bar 1 and Bar 2 (without crossing the y=762 text row!)
    'drawbox=x=906:y=648:w=5:h=84:color=#ffffff@1.0:t=fill',
    'drawbox=x=904:y=798:w=5:h=80:color=#43f08a@1.0:t=fill',
    dt(FONT_MONO, '100.0% ALIGNED', 735, 892, 19, '#43f08a'),

    // Bottom Summary Box
    'drawbox=x=68:y=942:w=896:h=136:color=#061a13@1.0:t=fill',
    'drawbox=x=68:y=942:w=896:h=136:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, '58.3%   +   26.1%   +   15.6%   =   100.0% BASELINE', '(w-text_w)/2', 972, 27, '#ffffff'),
    dt(FONT_BOLD, 'Every share is scaled proportionally so distributions compare on equal terms', '(w-text_w)/2', 1026, 20, '#a7f3d0')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 4. Build Stage 4 (1032x1140 padded -> 2320x2564): Clean Minimal Closing Frame (00:25-00:28)
function buildStage4CleanClosing() {
  const stageOut = path.join(TMP_DIR, 'stage4_closing_2320x2564.png');

  const drawCommands = [
    // Top 3 Executive Summary Cards (y=36..316)
    'drawbox=x=32:y=36:w=308:h=260:color=#161209@1.0:t=fill',
    'drawbox=x=32:y=36:w=308:h=260:color=#fbbf24@0.85:t=2',
    dt(FONT_MONO, 'RAW PERCENT SUM', 58, 64, 19, '#fbbf24'),
    dt(FONT_MONO, '106.6%', 54, 118, 64, '#ffffff'),
    dt(FONT_BOLD, '+6.6% Above Baseline', 58, 222, 21, '#fde68a'),

    'drawbox=x=362:y=36:w=308:h=260:color=#0a1422@1.0:t=fill',
    'drawbox=x=362:y=36:w=308:h=260:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, 'SCALING DIVISOR', 388, 64, 19, '#38bdf8'),
    dt(FONT_MONO, '÷ 1.066', 384, 118, 60, '#38bdf8'),
    dt(FONT_BOLD, 'Proportional Scaling', 388, 222, 21, '#cbd5e1'),

    'drawbox=x=692:y=36:w=308:h=260:color=#072118@1.0:t=fill',
    'drawbox=x=692:y=36:w=308:h=260:color=#43f08a@1.0:t=3',
    dt(FONT_MONO, 'LEVEL BASELINE', 718, 64, 19, '#43f08a'),
    dt(FONT_MONO, '100.0%', 714, 118, 64, '#43f08a'),
    dt(FONT_BOLD, '58.3 | 26.1 | 15.6%', 718, 222, 21, '#ffffff'),

    // Center Minimal Hero Closing Card (y=332..1104)
    'drawbox=x=32:y=332:w=968:h=772:color=#07131e@1.0:t=fill',
    'drawbox=x=32:y=332:w=968:h=772:color=#43f08a@0.95:t=3',

    'drawbox=x=206:y=404:w=620:h=56:color=#0b281d@1.0:t=fill',
    'drawbox=x=206:y=404:w=620:h=56:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'PROBABILITY & PERCENTAGE MATH', '(w-text_w)/2', 420, 23, '#43f08a'),

    dt(FONT_MONO, '100.0% BASELINE', '(w-text_w)/2', 524, 82, '#ffffff'),
    'drawbox=x=216:y=642:w=600:h=4:color=#43f08a@0.9:t=fill',

    dt(FONT_BOLD, 'Compare Distributions on a Level Baseline', '(w-text_w)/2', 694, 33, '#cbd5e1'),
    dt(FONT_MONO_REG, 'Raw 62.1%   →   Normalized 58.3%   (-3.8% Shift)', '(w-text_w)/2', 756, 24, '#43f08a'),

    // 3 Minimal Takeaway Pills at Bottom
    'drawbox=x=68:y=852:w=280:h=168:color=#0b1828@1.0:t=fill',
    'drawbox=x=68:y=852:w=280:h=168:color=#38bdf8@0.75:t=2',
    dt(FONT_MONO, '1. CHECK SUM', 108, 892, 24, '#38bdf8'),
    dt(FONT_BOLD, 'Spot Totals > 100%', 100, 944, 20, '#ffffff'),

    'drawbox=x=376:y=852:w=280:h=168:color=#082219@1.0:t=fill',
    'drawbox=x=376:y=852:w=280:h=168:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, '2. NORMALIZE', 418, 892, 24, '#43f08a'),
    dt(FONT_BOLD, 'Scale Each Share', 418, 944, 20, '#ffffff'),

    'drawbox=x=684:y=852:w=280:h=168:color=#0b1828@1.0:t=fill',
    'drawbox=x=684:y=852:w=280:h=168:color=#38bdf8@0.75:t=2',
    dt(FONT_MONO, '3. COMPARE', 738, 892, 24, '#38bdf8'),
    dt(FONT_BOLD, 'Clean 100% Total', 728, 944, 20, '#ffffff')
  ];

  const filterComplex = `color=c=#060b13:s=1032x1140:d=1,${drawCommands.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos`;

  execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filterComplex, '-frames:v', '1', stageOut]);
  return stageOut;
}

// 5. Build Dedicated Editorial 9:16 Cover Image (1080x1920)
// Pure math & probability normalization cover — no scrubbers, no websites, no sports/gambling terms!
function buildEditorialCoverImage() {
  const drawCommands = [
    // Top Editorial Pill
    'drawbox=x=44:y=48:w=992:h=68:color=#0a1524@1.0:t=fill',
    'drawbox=x=44:y=48:w=992:h=68:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, '● PROBABILITY & PERCENTAGE MATH', 78, 70, 24, '#43f08a'),
    dt(FONT_MONO, 'BASELINE NORMALIZATION', 674, 72, 21, '#38bdf8'),

    // Bold Editorial Cover Title
    dt(FONT_BOLD, 'WHY PERCENTAGES', '(w-text_w)/2', 154, 62, '#ffffff'),
    dt(FONT_BOLD, 'PASS 100%', '(w-text_w)/2', 230, 68, '#43f08a'),
    dt(FONT_MONO, 'RAW PERCENTAGE SUMS VS. PROPORTIONAL SCALING', '(w-text_w)/2', 318, 22, '#38bdf8'),
    'drawbox=x=190:y=362:w=700:h=4:color=#43f08a@0.9:t=fill',

    // Two Giant Side-by-Side Comparison Cards (y=404..834)
    // Left Card: Raw Sum 106.6%
    'drawbox=x=56:y=404:w=468:h=420:color=#161209@1.0:t=fill',
    'drawbox=x=56:y=404:w=468:h=420:color=#fbbf24@0.95:t=3',
    'drawbox=x=56:y=404:w=468:h=58:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'RAW PERCENTAGE SUM', 88, 422, 22, '#fbbf24'),
    dt(FONT_MONO, '106.6%', 82, 502, 92, '#ffffff'),
    dt(FONT_BOLD, '+6.6% Above Baseline', 88, 636, 30, '#fbbf24'),
    'drawbox=x=88:y=698:w=404:h=2:color=#3a2e16@1.0:t=fill',
    dt(FONT_MONO_REG, '62.1% + 27.8% + 16.7%', 88, 732, 23, '#fde68a'),

    // Right Card: Normalized 100.0%
    'drawbox=x=556:y=404:w=468:h=420:color=#071e16@1.0:t=fill',
    'drawbox=x=556:y=404:w=468:h=420:color=#43f08a@1.0:t=3',
    'drawbox=x=556:y=404:w=468:h=58:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'NORMALIZED TOTAL', 588, 422, 22, '#43f08a'),
    dt(FONT_MONO, '100.0%', 582, 502, 92, '#43f08a'),
    dt(FONT_BOLD, 'Level 100% Baseline', 588, 636, 30, '#ffffff'),
    'drawbox=x=588:y=698:w=404:h=2:color=#174432@1.0:t=fill',
    dt(FONT_MONO_REG, '58.3% + 26.1% + 15.6%', 588, 732, 23, '#a7f3d0'),

    // Center Hero Proportional Scaling Card (y=860..1420)
    'drawbox=x=56:y=860:w=968:h=560:color=#081521@1.0:t=fill',
    'drawbox=x=56:y=860:w=968:h=560:color=#38bdf8@0.95:t=4',
    'drawbox=x=56:y=860:w=968:h=62:color=#0d2136@1.0:t=fill',
    dt(FONT_MONO, 'PROPORTIONAL NORMALIZATION  (VALUE ÷ 1.066)', '(w-text_w)/2', 879, 24, '#38bdf8'),

    // 3 Large Scaling Bars inside Hero Card
    'drawbox=x=92:y=956:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=956:w=896:h=118:color=#43f08a@0.85:t=2',
    dt(FONT_MONO, 'SHARE A:   62.1%   →   58.3%', 124, 976, 34, '#ffffff'),
    'drawbox=x=124:y=1028:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1028:w=485:h=24:color=#43f08a@1.0:t=fill',

    'drawbox=x=92:y=1098:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=1098:w=896:h=118:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'SHARE B:   27.8%   →   26.1%', 124, 1118, 34, '#38bdf8'),
    'drawbox=x=124:y=1170:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1170:w=217:h=24:color=#38bdf8@1.0:t=fill',

    'drawbox=x=92:y=1240:w=896:h=118:color=#0b1a2a@1.0:t=fill',
    'drawbox=x=92:y=1240:w=896:h=118:color=#38bdf8@0.85:t=2',
    dt(FONT_MONO, 'SHARE C:   16.7%   →   15.6%', 124, 1260, 34, '#ffffff'),
    'drawbox=x=124:y=1312:w=832:h=24:color=#06101a@1.0:t=fill',
    'drawbox=x=124:y=1312:w=130:h=24:color=#a7f3d0@1.0:t=fill',

    dt(FONT_MONO_REG, 'Proportional scaling preserves relative ratios on a clean 100% total', '(w-text_w)/2', 1378, 21, '#94a3b8'),

    // Bottom Formula & Baseline Banner (y=1456..1860)
    'drawbox=x=56:y=1456:w=968:h=210:color=#071d16@1.0:t=fill',
    'drawbox=x=56:y=1456:w=968:h=210:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, 'BASELINE SHIFT ON PRIMARY SHARE', '(w-text_w)/2', 1486, 23, '#43f08a'),
    dt(FONT_MONO, '62.1% RAW   →   58.3% NORMALIZED', '(w-text_w)/2', 1542, 40, '#ffffff'),
    dt(FONT_BOLD, 'Removing the +6.6% excess reveals the true 58.3% baseline weight', '(w-text_w)/2', 1612, 22, '#a7f3d0'),

    'drawbox=x=56:y=1698:w=968:h=162:color=#0a1320@1.0:t=fill',
    'drawbox=x=56:y=1698:w=968:h=162:color=#243954@1.0:t=2',
    dt(FONT_MONO, 'LEVEL BASELINE: 100.0%', '(w-text_w)/2', 1728, 42, '#ffffff'),
    dt(FONT_MONO_REG, 'RAW PERCENTAGES  •  PROPORTIONAL SCALING  •  CLEAN DISTRIBUTIONS', '(w-text_w)/2', 1802, 20, '#43f08a')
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

        // Clean Neutral Math Top Bar (no links, no sports, no timecodes!)
        'drawbox=x=36:y=36:w=1008:h=58:color=#0b1523@1.0:t=fill',
        'drawbox=x=36:y=36:w=1008:h=58:color=#1e3148@1.0:t=2',
        dt(FONT_MONO, '● PROBABILITY & PERCENTAGE MATH', 60, 55, 21, '#43f08a'),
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

        // Clean Neutral Math Footer Bar (y=1832..1890)
        dt(FONT_MONO, 'RAW PERCENTAGES (106.6%)  •  PROPORTIONAL SCALING  •  100.0% BASELINE', '(w-text_w)/2', 1848, 18, '#94a3b8')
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
  return parseFloat(out.trim()) || 4.0;
}

// 7. Synthesize the exact ~68-word script using our official main voice (en_uk_003 at crisp natural studio tempo 1.07x)
// Paced evenly across ~26.5 seconds so speech finishes cleanly with zero dead air!
async function synthesizeMainVoiceover() {
  const sentences = [
    {
      text: 'When raw percentages are added together, their sum can easily go past one hundred percent.',
      minStartSec: 0.18
    },
    {
      text: 'That extra share shifts the baseline before any real comparison happens.',
      minStartSec: 5.75
    },
    {
      text: 'Proportional normalization scales each value evenly, so the total returns to a clean one hundred percent.',
      minStartSec: 10.35
    },
    {
      text: 'Once normalized, the underlying distribution becomes much easier to read.',
      minStartSec: 17.45
    },
    {
      text: 'Keep the math clean, and compare distributions on a level baseline.',
      minStartSec: 22.55
    }
  ];

  const tracks = [];
  let prevEndSec = 0;

  for (let i = 0; i < sentences.length; i++) {
    const item = sentences[i];
    let buf = null;

    // Official main voice from our previous videos: Neural UK Studio Commentator (en_uk_003)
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
        '4.0',
        rawPath
      ]);
    }

    // Use the exact crisp studio cadence (atempo=1.07) of our main voice from the previous videos
    const pacedPath = path.join(TMP_DIR, `vo_paced_${i}.wav`);
    execFileSync('ffmpeg', [
      '-y',
      '-i',
      rawPath,
      '-af',
      'atempo=1.07,aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo',
      pacedPath
    ]);

    const dur = getAudioDurationSec(pacedPath);
    const actualStartSec = Math.max(item.minStartSec, prevEndSec + 0.32);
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
  const stage1 = buildStage1RawPercentages();
  const stage2 = buildStage2ProportionalScaling();
  const stage3 = buildStage3BaselineDistribution();
  const stage4 = buildStage4CleanClosing();

  console.log('Building dedicated 9:16 editorial math cover image...');
  buildEditorialCoverImage();

  // 7 active camera movements (every 3.0 to 4.0 seconds) totaling 28.0 seconds:
  // 00:00-00:04 (4.0s), 00:04-00:07.5 (3.5s), 00:07.5-00:11 (3.5s),
  // 00:11-00:15 (4.0s), 00:15-00:19 (4.0s), 00:19-00:25 (split 3.0s + 3.0s), 00:25-00:28 (3.0s)
  const segments = [
    // 00:00 - 00:04 (4.0s — Shot 1: Hook): Zoom onto percentage bar readout exceeding 100%
    {
      segIdx: 0,
      inputImg: stage1,
      durationSec: 4.0,
      zExpr: '1.08+0.14*(on/120)',
      xExpr: '90+120*(on/120)',
      yExpr: '80+120*(on/120)',
      sectionPill: 'PERCENTAGE DISTRIBUTIONS',
      topHeadline: 'WHY PERCENTAGES PASS 100%',
      topSub: 'RAW PERCENTAGE SUMS VS. 100% BASELINE',
      metricLeftTitle: 'RAW PERCENTAGE VALUES',
      metricLeftVal: '62.1% + 27.8% + 16.7%',
      metricRightTitle: 'UNSCALED TOTAL SUM',
      metricRightVal: '106.6%  (+6.6% Excess)',
      captionLine1: '"When raw percentages are added together,',
      captionLine2: 'their sum can easily go past 100%."'
    },
    // 00:04 - 00:07.5 (3.5s — Shot 2A): Zoom into individual raw percentage values (62.1%, 27.8%, 16.7%)
    {
      segIdx: 1,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.22+0.06*(on/105)',
      xExpr: '110+180*(on/105)',
      yExpr: '200+90*(on/105)',
      sectionPill: 'RAW PERCENTAGES',
      topHeadline: 'UNSCALED PERCENTAGE SHARES',
      topSub: 'SHARE A: 62.1%  •  SHARE B: 27.8%  •  SHARE C: 16.7%',
      metricLeftTitle: 'PRIMARY RAW SHARE (A)',
      metricLeftVal: '62.1%  (Unscaled)',
      metricRightTitle: 'COMBINED RAW TOTAL',
      metricRightVal: '106.6%  (Above 100%)',
      captionLine1: '"That extra share shifts the baseline',
      captionLine2: 'before any real comparison happens."'
    },
    // 00:07.5 - 00:11 (3.5s — Shot 2B): Pan down onto the 106.6% Sum & +6.6% Extra Share Above Baseline
    {
      segIdx: 2,
      inputImg: stage1,
      durationSec: 3.5,
      zExpr: '1.26-0.10*(on/105)',
      xExpr: '250-110*(on/105)',
      yExpr: '310+140*(on/105)',
      sectionPill: 'SUM ABOVE 100%',
      topHeadline: 'THE +6.6% BASELINE SHIFT',
      topSub: '106.6% RAW TOTAL  →  +6.6% EXTRA SHARE',
      metricLeftTitle: 'RAW DISTRIBUTION SUM',
      metricLeftVal: '106.6% Total',
      metricRightTitle: 'BASELINE INFLATION',
      metricRightVal: '+6.6% Extra Share',
      captionLine1: '"That extra share shifts the baseline',
      captionLine2: 'before any real comparison happens."'
    },
    // 00:11 - 00:15 (4.0s — Shot 3A): Zoom into Proportional Normalization (106.6% ÷ 1.066 -> 100.0% Baseline)
    {
      segIdx: 3,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.10+0.14*(on/120)',
      xExpr: '100+160*(on/120)',
      yExpr: '110+120*(on/120)',
      sectionPill: 'PROPORTIONAL SCALING',
      topHeadline: 'PROPORTIONAL NORMALIZATION',
      topSub: 'SCALING EACH VALUE EVENLY BY ÷ 1.066',
      metricLeftTitle: 'BEFORE NORMALIZATION',
      metricLeftVal: '106.6%  (Raw Sum)',
      metricRightTitle: 'AFTER NORMALIZATION',
      metricRightVal: '100.0%  (Clean Total)',
      captionLine1: '"Proportional normalization scales each',
      captionLine2: 'value evenly to a clean 100%."'
    },
    // 00:15 - 00:19 (4.0s — Shot 3B): Pan down across the proportional scaling rows (62.1% -> 58.3%, 27.8% -> 26.1%, 16.7% -> 15.6%)
    {
      segIdx: 4,
      inputImg: stage2,
      durationSec: 4.0,
      zExpr: '1.22-0.08*(on/120)',
      xExpr: '210-80*(on/120)',
      yExpr: '280+150*(on/120)',
      sectionPill: 'NORMALIZATION MATH',
      topHeadline: 'RETURNING TO A 100% TOTAL',
      topSub: '62.1% → 58.3%   •   27.8% → 26.1%   •   16.7% → 15.6%',
      metricLeftTitle: 'SHARE A NORMALIZED',
      metricLeftVal: '62.1%  →  58.3%',
      metricRightTitle: 'NORMALIZED SUM',
      metricRightVal: '58.3 + 26.1 + 15.6 = 100%',
      captionLine1: '"...so the total returns to',
      captionLine2: 'a clean one hundred percent."'
    },
    // 00:19 - 00:22 (3.0s — Shot 4A): Zoom onto the Adjusted Distribution View cards (58.3% | 26.1% | 15.6%)
    {
      segIdx: 5,
      inputImg: stage3,
      durationSec: 3.0,
      zExpr: '1.10+0.14*(on/90)',
      xExpr: '100+150*(on/90)',
      yExpr: '110+120*(on/90)',
      sectionPill: 'BASELINE DISTRIBUTION',
      topHeadline: 'ADJUSTED DISTRIBUTION VIEW',
      topSub: 'TRUE PROPORTIONAL SHARES ON A 100% SCALE',
      metricLeftTitle: 'NORMALIZED SHARE A',
      metricLeftVal: '58.3%  (-3.8% Shift)',
      metricRightTitle: 'NORMALIZED SHARES B & C',
      metricRightVal: '26.1%  &  15.6%',
      captionLine1: '"Once normalized, the underlying',
      captionLine2: 'distribution is much easier to read."'
    },
    // 00:22 - 00:25 (3.0s — Shot 4B): Pan down onto the aligned 100.0% distribution bars
    {
      segIdx: 6,
      inputImg: stage3,
      durationSec: 3.0,
      zExpr: '1.24-0.10*(on/90)',
      xExpr: '220-90*(on/90)',
      yExpr: '280+150*(on/90)',
      sectionPill: 'ALIGNED 100% SCALE',
      topHeadline: 'READING THE TRUE RATIOS',
      topSub: '106.6% INFLATED BAR  vs  100.0% ALIGNED BAR',
      metricLeftTitle: 'UNSCALED vs NORMALIZED',
      metricLeftVal: '106.6%  →  100.0%',
      metricRightTitle: 'LEVEL BASELINE RATIOS',
      metricRightVal: '58.3 : 26.1 : 15.6',
      captionLine1: '"Keep the math clean and compare',
      captionLine2: 'distributions on a level baseline."'
    },
    // 00:25 - 00:28 (3.0s — Shot 5: Closing Frame): Clean minimal closing frame with active pull-back zoom
    {
      segIdx: 7,
      inputImg: stage4,
      durationSec: 3.0,
      zExpr: '1.20-0.10*(on/90)',
      xExpr: '190-70*(on/90)',
      yExpr: '230-100*(on/90)',
      sectionPill: 'LEVEL BASELINE',
      topHeadline: 'CLEAN PERCENTAGE NORMALIZATION',
      topSub: 'RAW SUM > 100%  •  PROPORTIONAL SCALING  •  100% TOTAL',
      metricLeftTitle: 'SCALING FACTOR',
      metricLeftVal: 'Raw Value ÷ 1.066',
      metricRightTitle: 'NORMALIZED BASELINE',
      metricRightVal: '100.0% Clean Total',
      captionLine1: '"Keep the math clean and compare',
      captionLine2: 'distributions on a level baseline."'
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
  console.log('Successfully generated 28s 9:16 probability normalization MP4:', OUT_MP4, 'Size:', stat.size, 'bytes');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
