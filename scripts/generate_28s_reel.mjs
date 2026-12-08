import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = '/app/applet';
const IMG_OVER25 = path.join(WORKSPACE, 'public/assets/aistudio/image_6c97aa85.png');
const IMG_BTTS = path.join(WORKSPACE, 'public/assets/aistudio/image_fd8d81cf.png');
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/oddspira_top6_picks_reel';

fs.mkdirSync(TMP_DIR, { recursive: true });

const FONT_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const FONT_MONO = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-ExtraBold.ttf';
const FONT_MONO_REG = '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf';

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

function tenDotsDraw(startX, y, greenCount) {
  const cmds = [];
  for (let i = 0; i < 10; i++) {
    const cx = startX + i * 24;
    const col = i < greenCount ? '#43f08a@1.0' : '#ef4444@0.95';
    cmds.push(`drawbox=x=${cx}:y=${y}:w=16:h=16:color=${col}:t=fill`);
  }
  return cmds;
}

// 1. Stage 1 (Hook 00:00-00:04): Real Screenshot Crop of Oddspira Radar Tabs + Top 6 Picks Overview
function buildStage1Hook() {
  const stageOut = path.join(TMP_DIR, 'stage1_hook_2320x2564.png');

  const overlayDraws = [
    // Frame around top real screenshot (x=32, y=24, w=968, h=500)
    'drawbox=x=28:y=20:w=976:h=508:color=#43f08a@0.95:t=3',
    // Highlight box around the 7 radar tabs inside the real screenshot (y=130..182)
    'drawbox=x=54:y=128:w=916:h=54:color=#43f08a@0.95:t=3',

    // Zoomed Crop Frame of the Radar Tabs Bar (x=32, y=546, w=968, h=110)
    'drawbox=x=28:y=542:w=976:h=118:color=#38bdf8@0.95:t=3',

    // Bottom Summary Grid: Today's 6 Highest-Probability Picks across the 4 Tabs (y=680..1116)
    'drawbox=x=32:y=680:w=968:h=436:color=#07131f@1.0:t=fill',
    'drawbox=x=32:y=680:w=968:h=436:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=680:w=968:h=54:color=#0b281d@1.0:t=fill',
    dt(FONT_MONO, 'TODAY’S TOP 6 PICKS BY POISSON MODEL PROBABILITY', 58, 697, 21, '#43f08a'),

    // Card 1: 1st Half Goal (1 Pick)
    'drawbox=x=54:y=752:w=450:h=164:color=#081f17@1.0:t=fill',
    'drawbox=x=54:y=752:w=450:h=164:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, '1. 1ST HALF GOAL (1 PICK)', 74, 772, 18, '#43f08a'),
    dt(FONT_BOLD, 'Swansea vs Bolton (Today 21:45)', 74, 808, 22, '#ffffff'),
    dt(FONT_MONO, '88.7% Model  •  10/10 (100%)', 74, 848, 22, '#43f08a'),
    dt(FONT_MONO_REG, 'Avg 1H Goals: 1.79', 74, 882, 17, '#a7f3d0'),

    // Card 2: Over 9.5 Corners (1 Pick)
    'drawbox=x=526:y=752:w=450:h=164:color=#091728@1.0:t=fill',
    'drawbox=x=526:y=752:w=450:h=164:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, '2. OVER 9.5 CORNERS (1 PICK)', 546, 772, 18, '#38bdf8'),
    dt(FONT_BOLD, 'Swansea vs Bolton (Today 21:45)', 546, 808, 22, '#ffffff'),
    dt(FONT_MONO, '88.0% Model  •  10/10 (100%)', 546, 848, 22, '#38bdf8'),
    dt(FONT_MONO_REG, 'Avg Corners/Match: 12.0', 546, 882, 17, '#bae6fd'),

    // Card 3: Over 2.5 Goals (2 Picks)
    'drawbox=x=54:y=932:w=450:h=164:color=#081f17@1.0:t=fill',
    'drawbox=x=54:y=932:w=450:h=164:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, '3. OVER 2.5 GOALS (2 PICKS)', 74, 952, 18, '#43f08a'),
    dt(FONT_BOLD, 'Swansea vs Bolton  (77.8% • 9/10)', 74, 988, 20, '#ffffff'),
    dt(FONT_BOLD, 'West Brom vs Cardiff (72.9% • 8/10)', 74, 1024, 20, '#ffffff'),
    dt(FONT_MONO_REG, 'Avg Goals: 3.9 & 3.8 Goals/Match', 74, 1062, 17, '#a7f3d0'),

    // Card 4: BTTS Yes (2 Picks)
    'drawbox=x=526:y=932:w=450:h=164:color=#161209@1.0:t=fill',
    'drawbox=x=526:y=932:w=450:h=164:color=#fbbf24@0.9:t=2',
    dt(FONT_MONO, '4. BTTS YES (2 PICKS)', 546, 952, 18, '#fbbf24'),
    dt(FONT_BOLD, 'Swansea vs Bolton  (77.9% • 9/10)', 546, 988, 20, '#ffffff'),
    dt(FONT_BOLD, 'Ascoli vs Juve Stabia (66.2% • 7/10)', 546, 1024, 20, '#ffffff'),
    dt(FONT_MONO_REG, 'Today 21:45 & Today 18:15 Kickoffs', 546, 1062, 17, '#fde68a'),
  ];

  const fc = [
    `color=c=#060b13:s=1032x1140:d=1[base]`,
    // Real screenshot 1 cropped without browser top chrome (x=16, y=54, w=992, h=480) -> scaled to 968x500
    `[0:v]crop=992:480:16:54,scale=968:500:flags=lanczos[ss_full]`,
    // Real screenshot radar tabs bar crop (x=54, y=144, w=916, h=46) -> scaled to 968x110
    `[0:v]crop=916:46:54:144,scale=968:110:flags=lanczos[ss_tabs]`,
    `[base][ss_full]overlay=32:24[tmp1]`,
    `[tmp1][ss_tabs]overlay=32:546[tmp2]`,
    `[tmp2]${overlayDraws.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    IMG_OVER25,
    '-filter_complex',
    fc,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut,
  ]);
  return stageOut;
}

// 2. Stage 2 (00:04-00:10): 1st Half Goal Pick — Swansea vs Bolton (Today 21:45) — 88.7% Poisson, 10/10 (100%), Avg 1.79 1H Goals
function buildStage2FirstHalfGoal() {
  const stageOut = path.join(TMP_DIR, 'stage2_1h_goal_2320x2564.png');

  const overlayDraws = [
    // Top Real Screenshot Context Frame (x=32, y=24, w=968, h=310)
    'drawbox=x=28:y=20:w=976:h=318:color=#43f08a@0.9:t=3',
    // Highlight active tab "1st Half Goal" on the real screenshot tab bar
    'drawbox=x=330:y=118:w=114:h=36:color=#43f08a@1.0:t=3',

    // Enlarged Real Swansea vs Bolton Matchup Crop Frame (x=32, y=354, w=450, h=124)
    'drawbox=x=28:y=350:w=458:h=132:color=#43f08a@0.95:t=3',

    // Right badge next to enlarged team crop (x=504, y=354, w=496, h=124)
    'drawbox=x=504:y=354:w=496:h=124:color=#071f17@1.0:t=fill',
    'drawbox=x=504:y=354:w=496:h=124:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, 'PICK #1  •  1ST HALF GOAL', 528, 376, 22, '#43f08a'),
    dt(FONT_BOLD, 'Swansea vs Bolton  (Today 21:45)', 528, 412, 23, '#ffffff'),
    dt(FONT_MONO_REG, 'Championship  •  1H Over 0.5 Goals', 528, 446, 18, '#a7f3d0'),

    // Hero Pick Breakdown Panel (y=502..1114)
    'drawbox=x=32:y=502:w=968:h=612:color=#07131f@1.0:t=fill',
    'drawbox=x=32:y=502:w=968:h=612:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=502:w=968:h=58:color=#0b281d@1.0:t=fill',
    dt(FONT_MONO, '1ST HALF GOAL PICK  •  SWANSEA VS BOLTON (TODAY 21:45)', 58, 520, 21, '#43f08a'),

    // Authentic Oddspira Row Readout Card inside Hero Panel (y=582..736)
    'drawbox=x=56:y=582:w=920:h=154:color=#0b1522@1.0:t=fill',
    'drawbox=x=56:y=582:w=920:h=154:color=#43f08a@0.9:t=2',
    ...tenDotsDraw(84, 610, 10),
    dt(FONT_MONO, '10/10 Matches (100%)', 348, 608, 23, '#43f08a'),
    dt(FONT_MONO_REG, 'Avg 1H Goals: 1.79  •  HT Over 0.5', 84, 654, 21, '#cbd5e1'),
    'drawbox=x=84:y=690:w=240:h=32:color=#0a281e@1.0:t=fill',
    dt(FONT_MONO, '1H Over 0.5 Goals', 98, 697, 17, '#43f08a'),

    // Right Poisson Model Readout Box inside Row Card
    'drawbox=x=630:y=598:w=324:h=122:color=#07101a@1.0:t=fill',
    'drawbox=x=630:y=598:w=324:h=122:color=#38bdf8@0.9:t=2',
    dt(FONT_MONO, 'POISSON MODEL', 654, 616, 18, '#94a3b8'),
    dt(FONT_MONO, '88.7%', 652, 648, 52, '#38bdf8'),

    // 3 Analytical Reason Cards (Why this pick was chosen) (y=762..1090)
    'drawbox=x=56:y=762:w=292:h=324:color=#071e16@1.0:t=fill',
    'drawbox=x=56:y=762:w=292:h=324:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, 'POISSON PROBABILITY', 76, 788, 18, '#43f08a'),
    dt(FONT_MONO, '88.7%', 74, 842, 64, '#43f08a'),
    dt(FONT_BOLD, 'Highest 1H Model', 76, 940, 22, '#ffffff'),
    dt(FONT_MONO_REG, 'Bivariate Poisson', 76, 982, 18, '#a7f3d0'),
    dt(FONT_MONO_REG, 'Today 21:45 Kickoff', 76, 1016, 18, '#a7f3d0'),

    'drawbox=x=370:y=762:w=292:h=324:color=#091626@1.0:t=fill',
    'drawbox=x=370:y=762:w=292:h=324:color=#38bdf8@0.95:t=2',
    dt(FONT_MONO, 'LAST-10 STREAK', 390, 788, 18, '#38bdf8'),
    dt(FONT_MONO, '10/10', 388, 842, 64, '#ffffff'),
    dt(FONT_BOLD, '100% Consistency', 390, 940, 22, '#38bdf8'),
    dt(FONT_MONO_REG, 'Every Recent FT Match', 390, 982, 18, '#cbd5e1'),
    dt(FONT_MONO_REG, 'Had a 1st Half Goal', 390, 1016, 18, '#cbd5e1'),

    'drawbox=x=684:y=762:w=292:h=324:color=#161209@1.0:t=fill',
    'drawbox=x=684:y=762:w=292:h=324:color=#fbbf24@0.95:t=2',
    dt(FONT_MONO, '1ST HALF PACE', 704, 788, 18, '#fbbf24'),
    dt(FONT_MONO, '1.79', 702, 842, 64, '#fbbf24'),
    dt(FONT_BOLD, 'Avg 1H Goals/Match', 704, 940, 22, '#ffffff'),
    dt(FONT_MONO_REG, 'Fast Early Scoring', 704, 982, 18, '#fde68a'),
    dt(FONT_MONO_REG, 'Swansea vs Bolton', 704, 1016, 18, '#fde68a'),
  ];

  const fc = [
    `color=c=#060b13:s=1032x1140:d=1[base]`,
    `[0:v]crop=992:215:16:54,scale=968:310:flags=lanczos[ss_top]`,
    // Exact crop of #1 Swansea vs Bolton team crests + Today 21:45 Championship badge from real screenshot
    `[0:v]crop=260:66:64:194,scale=450:124:flags=lanczos[swansea_team]`,
    `[base][ss_top]overlay=32:24[tmp1]`,
    `[tmp1][swansea_team]overlay=32:354[tmp2]`,
    `[tmp2]${overlayDraws.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    IMG_OVER25,
    '-filter_complex',
    fc,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut,
  ]);
  return stageOut;
}

// 3. Stage 3 (00:10-00:16): Over 9.5 Corners Pick — Swansea vs Bolton (Today 21:45) — 88.0% Poisson, 10/10 (100%), Avg 12.0 Corners
function buildStage3Corners() {
  const stageOut = path.join(TMP_DIR, 'stage3_corners_2320x2564.png');

  const overlayDraws = [
    // Top Real Screenshot Context Frame (x=32, y=24, w=968, h=310)
    'drawbox=x=28:y=20:w=976:h=318:color=#38bdf8@0.9:t=3',
    // Highlight active tab "Over 9.5 Corners" on the real screenshot tab bar
    'drawbox=x=448:y=118:w=134:h=36:color=#43f08a@1.0:t=3',

    // Enlarged Real Swansea vs Bolton Matchup Crop Frame (x=32, y=354, w=450, h=124)
    'drawbox=x=28:y=350:w=458:h=132:color=#38bdf8@0.95:t=3',

    // Right badge next to enlarged team crop (x=504, y=354, w=496, h=124)
    'drawbox=x=504:y=354:w=496:h=124:color=#081828@1.0:t=fill',
    'drawbox=x=504:y=354:w=496:h=124:color=#38bdf8@0.95:t=3',
    dt(FONT_MONO, 'PICK #2  •  OVER 9.5 CORNERS', 528, 376, 22, '#38bdf8'),
    dt(FONT_BOLD, 'Swansea vs Bolton  (Today 21:45)', 528, 412, 23, '#ffffff'),
    dt(FONT_MONO_REG, 'Championship  •  12.0 Avg Corners', 528, 446, 18, '#bae6fd'),

    // Hero Pick Breakdown Panel (y=502..1114)
    'drawbox=x=32:y=502:w=968:h=612:color=#07131f@1.0:t=fill',
    'drawbox=x=32:y=502:w=968:h=612:color=#38bdf8@0.95:t=3',
    'drawbox=x=32:y=502:w=968:h=58:color=#0c2238@1.0:t=fill',
    dt(FONT_MONO, 'OVER 9.5 CORNERS PICK  •  SWANSEA VS BOLTON (TODAY 21:45)', 58, 520, 20, '#38bdf8'),

    // Authentic Oddspira Row Readout Card inside Hero Panel (y=582..736)
    'drawbox=x=56:y=582:w=920:h=154:color=#0b1522@1.0:t=fill',
    'drawbox=x=56:y=582:w=920:h=154:color=#43f08a@0.9:t=2',
    ...tenDotsDraw(84, 610, 10),
    dt(FONT_MONO, '10/10 Matches (100%)', 348, 608, 23, '#43f08a'),
    dt(FONT_MONO_REG, 'Avg Corners/Match: 12.0', 84, 654, 22, '#cbd5e1'),
    'drawbox=x=84:y=690:w=230:h=32:color=#0a281e@1.0:t=fill',
    dt(FONT_MONO, 'Over 9.5 Corners', 98, 697, 17, '#43f08a'),

    // Right Poisson Model Readout Box inside Row Card
    'drawbox=x=630:y=598:w=324:h=122:color=#07101a@1.0:t=fill',
    'drawbox=x=630:y=598:w=324:h=122:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, 'POISSON MODEL', 654, 616, 18, '#94a3b8'),
    dt(FONT_MONO, '88.0%', 652, 648, 52, '#43f08a'),

    // 3 Analytical Reason Cards (y=762..1090)
    'drawbox=x=56:y=762:w=292:h=324:color=#071e16@1.0:t=fill',
    'drawbox=x=56:y=762:w=292:h=324:color=#43f08a@0.95:t=2',
    dt(FONT_MONO, 'POISSON MODEL', 76, 788, 18, '#43f08a'),
    dt(FONT_MONO, '88.0%', 74, 842, 64, '#43f08a'),
    dt(FONT_BOLD, 'Top Corner Probability', 76, 940, 21, '#ffffff'),
    dt(FONT_MONO_REG, 'Over 9.5 Corners Line', 76, 982, 18, '#a7f3d0'),
    dt(FONT_MONO_REG, 'Today 21:45 Kickoff', 76, 1016, 18, '#a7f3d0'),

    'drawbox=x=370:y=762:w=292:h=324:color=#091626@1.0:t=fill',
    'drawbox=x=370:y=762:w=292:h=324:color=#38bdf8@0.95:t=2',
    dt(FONT_MONO, 'HIT RATE STREAK', 390, 788, 18, '#38bdf8'),
    dt(FONT_MONO, '10/10', 388, 842, 64, '#ffffff'),
    dt(FONT_BOLD, '100% Corner Trend', 390, 940, 22, '#38bdf8'),
    dt(FONT_MONO_REG, '10 of Last 10 Matches', 390, 982, 18, '#cbd5e1'),
    dt(FONT_MONO_REG, 'Cleared 9.5 Corners', 390, 1016, 18, '#cbd5e1'),

    'drawbox=x=684:y=762:w=292:h=324:color=#161209@1.0:t=fill',
    'drawbox=x=684:y=762:w=292:h=324:color=#fbbf24@0.95:t=2',
    dt(FONT_MONO, 'CORNER VOLUME', 704, 788, 18, '#fbbf24'),
    dt(FONT_MONO, '12.0', 702, 842, 64, '#fbbf24'),
    dt(FONT_BOLD, 'Avg Corners/Match', 704, 940, 22, '#ffffff'),
    dt(FONT_MONO_REG, '+2.5 Above 9.5 Line', 704, 982, 18, '#fde68a'),
    dt(FONT_MONO_REG, 'Swansea vs Bolton', 704, 1016, 18, '#fde68a'),
  ];

  const fc = [
    `color=c=#060b13:s=1032x1140:d=1[base]`,
    `[0:v]crop=992:215:16:54,scale=968:310:flags=lanczos[ss_top]`,
    `[0:v]crop=260:66:64:194,scale=450:124:flags=lanczos[swansea_team]`,
    `[base][ss_top]overlay=32:24[tmp1]`,
    `[tmp1][swansea_team]overlay=32:354[tmp2]`,
    `[tmp2]${overlayDraws.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    IMG_OVER25,
    '-filter_complex',
    fc,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut,
  ]);
  return stageOut;
}

// 4. Stage 4 (00:16-00:22): Over 2.5 Goals (2 Picks from Screenshot 1: Swansea vs Bolton 77.8% & West Brom vs Cardiff 72.9%)
function buildStage4Over25Goals() {
  const stageOut = path.join(TMP_DIR, 'stage4_over25_2320x2564.png');

  const overlayDraws = [
    // Frame around exact Over 2.5 Goals screenshot crop (tabs + Row #1 + Row #2) (x=32, y=24, w=968, h=380)
    'drawbox=x=28:y=20:w=976:h=388:color=#43f08a@0.95:t=3',

    // Zoomed Crop Frame of Row #1 (Swansea vs Bolton) (x=32, y=424, w=968, h=110)
    'drawbox=x=28:y=420:w=976:h=118:color=#43f08a@1.0:t=3',

    // Zoomed Crop Frame of Row #2 (West Brom vs Cardiff) (x=32, y=552, w=968, h=110)
    'drawbox=x=28:y=548:w=976:h=118:color=#38bdf8@1.0:t=3',

    // Two Large Side-by-Side Pick Breakdown Cards below the real screenshot crops (y=684..1112)
    // Left Card: Pick #3 — Swansea vs Bolton (77.8%, 9/10, 3.9 Avg Goals)
    'drawbox=x=32:y=684:w=472:h=428:color=#071e16@1.0:t=fill',
    'drawbox=x=32:y=684:w=472:h=428:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=684:w=472:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'PICK #3 • OVER 2.5 GOALS (#1 ROW)', 54, 701, 19, '#43f08a'),
    dt(FONT_BOLD, 'Swansea vs Bolton', 56, 756, 30, '#ffffff'),
    dt(FONT_MONO_REG, 'Today 21:45  •  Championship', 56, 796, 18, '#a7f3d0'),
    dt(FONT_MONO, '77.8%', 54, 842, 68, '#43f08a'),
    dt(FONT_MONO, '9/10 Matches (90%)', 56, 940, 25, '#ffffff'),
    dt(FONT_MONO_REG, 'Avg Goals/Match: 3.9  •  3.52 xG', 56, 984, 19, '#43f08a'),
    dt(FONT_BOLD, 'Why: 90% strike rate & 3.9 goal avg', 56, 1042, 19, '#cbd5e1'),

    // Right Card: Pick #4 — West Brom vs Cardiff (72.9%, 8/10, 3.8 Avg Goals)
    'drawbox=x=528:y=684:w=472:h=428:color=#081626@1.0:t=fill',
    'drawbox=x=528:y=684:w=472:h=428:color=#38bdf8@0.95:t=3',
    'drawbox=x=528:y=684:w=472:h=54:color=#0d233a@1.0:t=fill',
    dt(FONT_MONO, 'PICK #4 • OVER 2.5 GOALS (#2 ROW)', 550, 701, 19, '#38bdf8'),
    dt(FONT_BOLD, 'West Brom vs Cardiff', 552, 756, 30, '#ffffff'),
    dt(FONT_MONO_REG, 'Today 21:45  •  Championship', 552, 796, 18, '#bae6fd'),
    dt(FONT_MONO, '72.9%', 550, 842, 68, '#38bdf8'),
    dt(FONT_MONO, '8/10 Matches (80%)', 552, 940, 25, '#ffffff'),
    dt(FONT_MONO_REG, 'Avg Goals/Match: 3.8  •  3.48 xG', 552, 984, 19, '#38bdf8'),
    dt(FONT_BOLD, 'Why: 80% recent trend & 3.8 goal avg', 552, 1042, 19, '#cbd5e1'),
  ];

  const fc = [
    `color=c=#060b13:s=1032x1140:d=1[base]`,
    // Crop Over 2.5 Goals tabs + top 2 rows from IMG_OVER25 (x=48, y=136, w=900, h=202) -> scaled to 968x380
    `[0:v]crop=900:202:48:136,scale=968:380:flags=lanczos[ss_o25]`,
    // Direct zoomed crop of Row #1 Swansea vs Bolton (x=60, y=192, w=880, h=66) -> scaled to 968x110
    `[0:v]crop=880:66:60:192,scale=968:110:flags=lanczos[row1_swansea]`,
    // Direct zoomed crop of Row #2 West Brom vs Cardiff (x=60, y=262, w=880, h=66) -> scaled to 968x110
    `[0:v]crop=880:66:60:262,scale=968:110:flags=lanczos[row2_westbrom]`,
    `[base][ss_o25]overlay=32:24[tmp1]`,
    `[tmp1][row1_swansea]overlay=32:424[tmp2]`,
    `[tmp2][row2_westbrom]overlay=32:552[tmp3]`,
    `[tmp3]${overlayDraws.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    IMG_OVER25,
    '-filter_complex',
    fc,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut,
  ]);
  return stageOut;
}

// 5. Stage 5 (00:22-00:29): BTTS Yes (2 Picks from Screenshot 2: Swansea vs Bolton 77.9% & Ascoli vs Juve Stabia 66.2%)
function buildStage5BttsYes() {
  const stageOut = path.join(TMP_DIR, 'stage5_btts_2320x2564.png');

  const overlayDraws = [
    // Frame around exact BTTS Yes screenshot crop (tabs + rows #1..#3) (x=32, y=24, w=968, h=380)
    'drawbox=x=28:y=20:w=976:h=388:color=#43f08a@0.95:t=3',

    // Zoomed Crop Frame of Row #1 (Swansea vs Bolton — 77.9%, 9/10) (x=32, y=424, w=968, h=110)
    'drawbox=x=28:y=420:w=976:h=118:color=#43f08a@1.0:t=3',

    // Zoomed Crop Frame of Row #3 (Ascoli vs Juve Stabia — Today 18:15, 66.2%, 7/10) (x=32, y=552, w=968, h=110)
    'drawbox=x=28:y=548:w=976:h=118:color=#fbbf24@1.0:t=3',

    // Two Large Side-by-Side Pick Breakdown Cards below the real screenshot crops (y=684..1112)
    // Left Card: Pick #5 — Swansea vs Bolton (77.9%, 9/10, 3.9 Avg Goals)
    'drawbox=x=32:y=684:w=472:h=428:color=#071e16@1.0:t=fill',
    'drawbox=x=32:y=684:w=472:h=428:color=#43f08a@0.95:t=3',
    'drawbox=x=32:y=684:w=472:h=54:color=#0b2e21@1.0:t=fill',
    dt(FONT_MONO, 'PICK #5 • BTTS YES (#1 ROW)', 54, 701, 19, '#43f08a'),
    dt(FONT_BOLD, 'Swansea vs Bolton', 56, 756, 30, '#ffffff'),
    dt(FONT_MONO_REG, 'Today 21:45  •  Championship', 56, 796, 18, '#a7f3d0'),
    dt(FONT_MONO, '77.9%', 54, 842, 68, '#43f08a'),
    dt(FONT_MONO, '9/10 Matches (90%)', 56, 940, 25, '#ffffff'),
    dt(FONT_MONO_REG, 'BTTS: 90%  •  Avg Goals/Match: 3.9', 56, 984, 19, '#43f08a'),
    dt(FONT_BOLD, 'Why: 90% BTTS frequency & 3.9 pace', 56, 1042, 19, '#cbd5e1'),

    // Right Card: Pick #6 — Ascoli vs Juve Stabia (Today 18:15, 66.2%, 7/10, 3.2 Avg Goals)
    'drawbox=x=528:y=684:w=472:h=428:color=#161209@1.0:t=fill',
    'drawbox=x=528:y=684:w=472:h=428:color=#fbbf24@0.95:t=3',
    'drawbox=x=528:y=684:w=472:h=54:color=#241c0d@1.0:t=fill',
    dt(FONT_MONO, 'PICK #6 • BTTS YES (TODAY 18:15)', 550, 701, 19, '#fbbf24'),
    dt(FONT_BOLD, 'Ascoli vs Juve Stabia', 552, 756, 29, '#ffffff'),
    dt(FONT_MONO_REG, 'Today 18:15  •  Serie B', 552, 796, 18, '#fde68a'),
    dt(FONT_MONO, '66.2%', 550, 842, 68, '#fbbf24'),
    dt(FONT_MONO, '7/10 Matches (70%)', 552, 940, 25, '#ffffff'),
    dt(FONT_MONO_REG, 'BTTS: 70%  •  Avg Goals/Match: 3.2', 552, 984, 19, '#fbbf24'),
    dt(FONT_BOLD, 'Why: 70% consistency & 18:15 kickoff', 552, 1042, 19, '#cbd5e1'),
  ];

  const fc = [
    `color=c=#060b13:s=1032x1140:d=1[base]`,
    // Crop BTTS Yes tabs + rows #1..#3 from IMG_BTTS (x=48, y=136, w=900, h=266) -> scaled to 968x380
    `[0:v]crop=900:266:48:136,scale=968:380:flags=lanczos[ss_btts]`,
    // Direct zoomed crop of Row #1 Swansea vs Bolton in BTTS tab (x=60, y=192, w=880, h=66) -> scaled to 968x110
    `[0:v]crop=880:66:60:192,scale=968:110:flags=lanczos[row1_swansea_btts]`,
    // Direct zoomed crop of Row #3 Ascoli vs Juve Stabia in BTTS tab (x=60, y=330, w=880, h=66) -> scaled to 968x110
    `[0:v]crop=880:66:60:330,scale=968:110:flags=lanczos[row3_ascoli_btts]`,
    `[base][ss_btts]overlay=32:24[tmp1]`,
    `[tmp1][row1_swansea_btts]overlay=32:424[tmp2]`,
    `[tmp2][row3_ascoli_btts]overlay=32:552[tmp3]`,
    `[tmp3]${overlayDraws.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    IMG_BTTS,
    '-filter_complex',
    fc,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut,
  ]);
  return stageOut;
}

// 6. Stage 6 (00:29-00:34): Branded Oddspira Closing Frame ("Full breakdown on oddspira.com")
function buildStage6Closing() {
  const stageOut = path.join(TMP_DIR, 'stage6_closing_2320x2564.png');

  const overlayDraws = [
    // Real Oddspira Header & Tabs Crop at Top (x=32, y=24, w=968, h=220)
    'drawbox=x=28:y=20:w=976:h=228:color=#43f08a@0.95:t=3',

    // All 6 Picks Complete Recap Board (y=266..730)
    'drawbox=x=32:y=266:w=968:h=464:color=#071420@1.0:t=fill',
    'drawbox=x=32:y=266:w=968:h=464:color=#38bdf8@0.95:t=3',
    'drawbox=x=32:y=266:w=968:h=52:color=#0c2136@1.0:t=fill',
    dt(FONT_MONO, 'TODAY’S TOP 6 HIGHEST-PROBABILITY PICKS  •  RECAP', 58, 282, 20, '#38bdf8'),

    dt(FONT_MONO, '1. 1ST HALF GOAL:', 58, 338, 20, '#43f08a'),
    dt(FONT_BOLD, 'Swansea vs Bolton (Today 21:45) — 88.7% Model | 10/10 (100%) | 1.79 1H Avg', 278, 338, 18, '#ffffff'),

    dt(FONT_MONO, '2. OVER 9.5 CORNERS:', 58, 396, 20, '#38bdf8'),
    dt(FONT_BOLD, 'Swansea vs Bolton (Today 21:45) — 88.0% Model | 10/10 (100%) | 12.0 Corners', 310, 396, 18, '#ffffff'),

    dt(FONT_MONO, '3. OVER 2.5 GOALS #1:', 58, 454, 20, '#43f08a'),
    dt(FONT_BOLD, 'Swansea vs Bolton (Today 21:45) — 77.8% Model | 9/10 (90%) | 3.9 Goals Avg', 320, 454, 18, '#ffffff'),

    dt(FONT_MONO, '4. OVER 2.5 GOALS #2:', 58, 512, 20, '#43f08a'),
    dt(FONT_BOLD, 'West Brom vs Cardiff (Today 21:45) — 72.9% Model | 8/10 (80%) | 3.8 Goals Avg', 320, 512, 18, '#ffffff'),

    dt(FONT_MONO, '5. BTTS YES #1:', 58, 570, 20, '#fbbf24'),
    dt(FONT_BOLD, 'Swansea vs Bolton (Today 21:45) — 77.9% Model | 9/10 (90%) | 3.9 Goals Avg', 260, 570, 18, '#ffffff'),

    dt(FONT_MONO, '6. BTTS YES #2:', 58, 628, 20, '#fbbf24'),
    dt(FONT_BOLD, 'Ascoli vs Juve Stabia (Today 18:15) — 66.2% Model | 7/10 (70%) | 3.2 Goals Avg', 260, 628, 18, '#ffffff'),

    dt(FONT_MONO_REG, 'All 6 picks selected from real last-10 FT match streaks & Bivariate Poisson probabilities', 58, 686, 17, '#a7f3d0'),

    // Branded Oddspira Closing Hero Card (y=752..1112)
    'drawbox=x=32:y=752:w=968:h=360:color=#071e16@1.0:t=fill',
    'drawbox=x=32:y=752:w=968:h=360:color=#43f08a@1.0:t=3',
    dt(FONT_MONO, '48-HOUR QUICK RADAR  •  POISSON MODEL ANALYTICS', '(w-text_w)/2', 788, 21, '#43f08a'),
    dt(FONT_MONO, 'ODDSPIRA.COM', '(w-text_w)/2', 852, 78, '#ffffff'),
    'drawbox=x=216:y=958:w=600:h=4:color=#43f08a@0.95:t=fill',
    dt(FONT_BOLD, 'Full breakdown on oddspira.com', '(w-text_w)/2', 992, 34, '#43f08a'),
    dt(FONT_MONO_REG, '1st Half Goal  •  Over 9.5 Corners  •  Over 2.5 Goals  •  BTTS Yes', '(w-text_w)/2', 1054, 19, '#cbd5e1'),
  ];

  const fc = [
    `color=c=#060b13:s=1032x1140:d=1[base]`,
    `[0:v]crop=992:140:16:54,scale=968:220:flags=lanczos[ss_hdr]`,
    `[base][ss_hdr]overlay=32:24[tmp1]`,
    `[tmp1]${overlayDraws.join(',')},pad=1160:1282:64:71:color=#060b13,scale=2320:2564:flags=lanczos[out]`,
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    IMG_OVER25,
    '-filter_complex',
    fc,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    stageOut,
  ]);
  return stageOut;
}

// 7. Dedicated 9:16 Editorial Cover Image (1080x1920) featuring the real attached screenshot + Top 6 Picks
function buildEditorialCoverImage() {
  const overlayDraws = [
    // Top Brand Header
    'drawbox=x=44:y=44:w=992:h=64:color=#0a1524@1.0:t=fill',
    'drawbox=x=44:y=44:w=992:h=64:color=#43f08a@0.9:t=2',
    dt(FONT_MONO, '● ODDSPIRA.COM', 74, 64, 25, '#43f08a'),
    dt(FONT_MONO, '48-HOUR QUICK RADAR', 660, 66, 21, '#38bdf8'),

    dt(FONT_BOLD, 'TODAY’S TOP 6 PICKS', '(w-text_w)/2', 142, 54, '#ffffff'),
    dt(FONT_BOLD, 'BY POISSON PROBABILITY', '(w-text_w)/2', 214, 50, '#43f08a'),

    // Frame around embedded real screenshot (x=44, y=296, w=992, h=480)
    'drawbox=x=40:y=292:w=1000:h=488:color=#43f08a@0.95:t=3',

    // 4 Market Category Cards Below Screenshot (y=808..1640)
    // 1. 1st Half Goal
    'drawbox=x=44:y=808:w=480:h=390:color=#071e16@1.0:t=fill',
    'drawbox=x=44:y=808:w=480:h=390:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, '1ST HALF GOAL (1 PICK)', 72, 836, 21, '#43f08a'),
    dt(FONT_BOLD, 'Swansea vs Bolton', 72, 886, 28, '#ffffff'),
    dt(FONT_MONO, '88.7%', 70, 946, 72, '#43f08a'),
    dt(FONT_MONO, '10/10 Matches (100%)', 72, 1054, 23, '#ffffff'),
    dt(FONT_MONO_REG, 'Avg 1H Goals: 1.79 • Today 21:45', 72, 1104, 18, '#a7f3d0'),

    // 2. Over 9.5 Corners
    'drawbox=x=556:y=808:w=480:h=390:color=#081626@1.0:t=fill',
    'drawbox=x=556:y=808:w=480:h=390:color=#38bdf8@0.95:t=3',
    dt(FONT_MONO, 'OVER 9.5 CORNERS (1 PICK)', 584, 836, 21, '#38bdf8'),
    dt(FONT_BOLD, 'Swansea vs Bolton', 584, 886, 28, '#ffffff'),
    dt(FONT_MONO, '88.0%', 582, 946, 72, '#38bdf8'),
    dt(FONT_MONO, '10/10 Matches (100%)', 584, 1054, 23, '#ffffff'),
    dt(FONT_MONO_REG, 'Avg Corners: 12.0 • Today 21:45', 584, 1104, 18, '#bae6fd'),

    // 3. Over 2.5 Goals (2 Picks)
    'drawbox=x=44:y=1224:w=480:h=410:color=#071e16@1.0:t=fill',
    'drawbox=x=44:y=1224:w=480:h=410:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, 'OVER 2.5 GOALS (2 PICKS)', 72, 1252, 21, '#43f08a'),
    dt(FONT_BOLD, '1. Swansea vs Bolton', 72, 1304, 24, '#ffffff'),
    dt(FONT_MONO, '77.8%  •  9/10 (90%)  •  3.9 Avg', 72, 1344, 20, '#43f08a'),
    dt(FONT_BOLD, '2. West Brom vs Cardiff', 72, 1412, 24, '#ffffff'),
    dt(FONT_MONO, '72.9%  •  8/10 (80%)  •  3.8 Avg', 72, 1452, 20, '#38bdf8'),
    dt(FONT_MONO_REG, 'Both Championship • Today 21:45', 72, 1528, 18, '#a7f3d0'),

    // 4. BTTS Yes (2 Picks)
    'drawbox=x=556:y=1224:w=480:h=410:color=#161209@1.0:t=fill',
    'drawbox=x=556:y=1224:w=480:h=410:color=#fbbf24@0.95:t=3',
    dt(FONT_MONO, 'BTTS YES (2 PICKS)', 584, 1252, 21, '#fbbf24'),
    dt(FONT_BOLD, '1. Swansea vs Bolton', 584, 1304, 24, '#ffffff'),
    dt(FONT_MONO, '77.9%  •  9/10 (90%)  •  3.9 Avg', 584, 1344, 20, '#43f08a'),
    dt(FONT_BOLD, '2. Ascoli vs Juve Stabia', 584, 1412, 24, '#ffffff'),
    dt(FONT_MONO, '66.2%  •  7/10 (70%)  •  3.2 Avg', 584, 1452, 20, '#fbbf24'),
    dt(FONT_MONO_REG, 'Today 21:45 & Today 18:15 Kickoffs', 584, 1528, 18, '#fde68a'),

    // Footer Banner
    'drawbox=x=44:y=1668:w=992:h=196:color=#081523@1.0:t=fill',
    'drawbox=x=44:y=1668:w=992:h=196:color=#43f08a@0.95:t=3',
    dt(FONT_MONO, 'ODDSPIRA.COM', '(w-text_w)/2', 1702, 54, '#ffffff'),
    dt(FONT_MONO_REG, 'FULL BREAKDOWN ON ODDSPIRA.COM', '(w-text_w)/2', 1788, 24, '#43f08a'),
  ];

  const fc = [
    `color=c=#050a12:s=1080x1920:d=1[bg]`,
    `[0:v]crop=992:480:16:54,scale=992:480:flags=lanczos[ss]`,
    `[bg][ss]overlay=44:296[tmp]`,
    `[tmp]${overlayDraws.join(',')}[out]`,
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-i',
    IMG_OVER25,
    '-filter_complex',
    fc,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    OUT_COVER,
  ]);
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
        'drawbox=x=20:y=276:w=1040:h=1148:color=#43f08a@0.75:t=3',

        // Branded Oddspira Top Bar
        'drawbox=x=36:y=36:w=1008:h=58:color=#0b1523@1.0:t=fill',
        'drawbox=x=36:y=36:w=1008:h=58:color=#1e3148@1.0:t=2',
        dt(FONT_MONO, '● ODDSPIRA.COM', 60, 55, 22, '#43f08a'),
        dt(FONT_MONO, sectionPill, 1020 - sectionPill.length * 12, 56, 19, '#38bdf8'),

        // Main Bold 9:16 Callout Headline & Sub-headline
        dt(FONT_BOLD, topHeadline, '(w-text_w)/2', 122, 36, '#ffffff'),
        dt(FONT_MONO, topSub, '(w-text_w)/2', 184, 21, '#43f08a'),
        'drawbox=x=190:y=232:w=700:h=4:color=#43f08a@0.85:t=fill',

        // Bottom HUD frame (y=1435..1920)
        'drawbox=x=0:y=1435:w=1080:h=485:color=#050a12@0.98:t=fill',

        // Two mobile-readable Data Callout Cards (y=1455..1615)
        'drawbox=x=36:y=1455:w=492:h=152:color=#0a1422@1.0:t=fill',
        'drawbox=x=36:y=1455:w=492:h=152:color=#38bdf8@0.75:t=2',
        dt(FONT_BOLD, metricLeftTitle, 60, 1480, 18, '#94a3b8'),
        dt(FONT_MONO, metricLeftVal, 60, 1522, 26, '#38bdf8'),

        'drawbox=x=552:y=1455:w=492:h=152:color=#081f17@1.0:t=fill',
        'drawbox=x=552:y=1455:w=492:h=152:color=#43f08a@0.85:t=2',
        dt(FONT_BOLD, metricRightTitle, 576, 1480, 18, '#94a3b8'),
        dt(FONT_MONO, metricRightVal, 576, 1522, 26, '#43f08a'),

        // Spoken Voiceover Subtitle Box (y=1635..1815)
        'drawbox=x=36:y=1635:w=1008:h=176:color=#0b1320@1.0:t=fill',
        'drawbox=x=36:y=1635:w=1008:h=176:color=#243752@1.0:t=2',
        dt(FONT_BOLD, captionLine1, '(w-text_w)/2', 1672, 26, '#ffffff'),
        dt(FONT_BOLD, captionLine2, '(w-text_w)/2', 1726, 26, '#43f08a'),

        // Branded Analytical Footer Bar
        dt(
          FONT_MONO,
          '48-HOUR QUICK RADAR  •  POISSON MODEL PROBABILITIES  •  ODDSPIRA.COM',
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
    "Here are today's top six highest-probability picks from the attached Oddspira screenshots.",
    'For first-half goal, Swansea versus Bolton leads at eighty-eight point seven percent with ten from ten and one point seven-nine first-half goals on average.',
    'For Over nine point five corners, Swansea versus Bolton tops the board at eighty-eight percent with ten from ten and twelve corners per match.',
    'For Over two point five goals, we select Swansea versus Bolton at seventy-seven point eight percent and West Brom versus Cardiff at seventy-two point nine percent for their strong recent rates and high goal averages.',
    'And for BTTS Yes, Swansea versus Bolton at seventy-seven point nine percent and Ascoli versus Juve Stabia at sixty-six point two percent stand out on solid scoring trends.',
    'Explore more on oddspira dot com.',
  ];

  const synthesized = [];

  const targetSlotDurations = [3.75, 5.75, 5.75, 6.25, 7.65, 1.95];

  for (let i = 0; i < sentenceTexts.length; i++) {
    const text = sentenceTexts[i];
    const rawPath = path.join(TMP_DIR, `vo_raw_${i}.mp3`);

    if (!fs.existsSync(rawPath) || fs.statSync(rawPath).size < 500) {
      let buf = null;
      // Official main voice chosen with the user: Neural UK Studio Commentator (en_uk_003)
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

    // First trim redundant leading/trailing/internal pauses
    const trimmedPath = path.join(TMP_DIR, `vo_trimmed_${i}.wav`);
    execFileSync('ffmpeg', [
      '-y',
      '-i',
      rawPath,
      '-af',
      'silenceremove=start_periods=1:start_silence=0.04:start_threshold=-42dB:stop_periods=-1:stop_duration=0.14:stop_threshold=-42dB',
      trimmedPath,
    ]);

    const trimmedDur = getAudioDurationSec(trimmedPath);
    const targetDur = targetSlotDurations[i];
    const ratio = Math.min(1.92, Math.max(1.0, trimmedDur / targetDur));

    const pacedPath = path.join(TMP_DIR, `vo_paced_${i}.wav`);
    execFileSync('ffmpeg', [
      '-y',
      '-i',
      trimmedPath,
      '-af',
      `atempo=${ratio.toFixed(3)},aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo`,
      pacedPath,
    ]);

    const dur = getAudioDurationSec(pacedPath);
    synthesized.push({ path: pacedPath, dur, text });
  }

  return synthesized;
}

async function main() {
  console.log('Preparing 6 stages from the real attached Oddspira screenshots...');
  const stage1 = fs.existsSync(path.join(TMP_DIR, 'stage1_hook_2320x2564.png'))
    ? path.join(TMP_DIR, 'stage1_hook_2320x2564.png')
    : buildStage1Hook();
  const stage2 = fs.existsSync(path.join(TMP_DIR, 'stage2_1h_goal_2320x2564.png'))
    ? path.join(TMP_DIR, 'stage2_1h_goal_2320x2564.png')
    : buildStage2FirstHalfGoal();
  const stage3 = fs.existsSync(path.join(TMP_DIR, 'stage3_corners_2320x2564.png'))
    ? path.join(TMP_DIR, 'stage3_corners_2320x2564.png')
    : buildStage3Corners();
  const stage4 = fs.existsSync(path.join(TMP_DIR, 'stage4_over25_2320x2564.png'))
    ? path.join(TMP_DIR, 'stage4_over25_2320x2564.png')
    : buildStage4Over25Goals();
  const stage5 = fs.existsSync(path.join(TMP_DIR, 'stage5_btts_2320x2564.png'))
    ? path.join(TMP_DIR, 'stage5_btts_2320x2564.png')
    : buildStage5BttsYes();
  const stage6 = fs.existsSync(path.join(TMP_DIR, 'stage6_closing_2320x2564.png'))
    ? path.join(TMP_DIR, 'stage6_closing_2320x2564.png')
    : buildStage6Closing();

  if (!fs.existsSync(OUT_COVER)) {
    buildEditorialCoverImage();
  }

  console.log('Synthesizing English voiceover with official main voice (en_uk_003)...');
  const voSentences = await synthesizeMainVoiceover();

  // Exact 34.0s Shot Plan:
  // 00:00–00:04 (4.0s): Hook
  // 00:04–00:10 (6.0s = 3.0s + 3.0s): 1st Half Goal pick (Swansea vs Bolton 88.7%, 10/10, 1.79 avg 1H)
  // 00:10–00:16 (6.0s = 3.0s + 3.0s): Over 9.5 Corners pick (Swansea vs Bolton 88.0%, 10/10, 12.0 corners)
  // 00:16–00:22 (6.0s = 3.0s + 3.0s): Over 2.5 Goals picks (Swansea vs Bolton 77.8% & West Brom vs Cardiff 72.9%)
  // 00:22–00:29 (7.0s = 3.5s + 3.5s): BTTS Yes picks (Swansea vs Bolton 77.9% & Ascoli vs Juve Stabia 66.2%)
  // 00:29–00:34 (5.0s): Branded Oddspira closing frame ("Full breakdown on oddspira.com")
  const d0 = 4.0;
  const d1A = 3.0;
  const d1B = 3.0;
  const d2A = 3.0;
  const d2B = 3.0;
  const d3A = 3.0;
  const d3B = 3.0;
  const d4A = 3.5;
  const d4B = 3.5;
  const d5 = 5.0;
  const totalVideoSec = 34.0;
  console.log('Exact Shot Plan total video duration:', totalVideoSec, 'seconds');

  const segments = [
    // Shot 1: Hook (zooming onto Oddspira radar tabs from attached screenshots)
    {
      segIdx: 0,
      inputImg: stage1,
      durationSec: d0,
      zExpr: `1.06+0.14*(on/${Math.round(d0 * 30)})`,
      xExpr: `80+120*(on/${Math.round(d0 * 30)})`,
      yExpr: `60+90*(on/${Math.round(d0 * 30)})`,
      sectionPill: '48-HOUR QUICK RADAR',
      topHeadline: 'TODAY’S TOP 6 PICKS BY PROBABILITY',
      topSub: '1ST HALF GOAL • CORNERS • OVER 2.5 • BTTS YES',
      metricLeftTitle: 'RADAR MARKETS',
      metricLeftVal: '4 Tabs  •  6 Top Picks',
      metricRightTitle: 'POISSON MODEL',
      metricRightVal: 'Up to 88.7% Probability',
      captionLine1: '"Here are today’s top six highest-probability',
      captionLine2: 'picks from the attached Oddspira screenshots."',
    },
    // Shot 2A: 1st Half Goal — Swansea vs Bolton (88.7%, 10/10)
    {
      segIdx: 1,
      inputImg: stage2,
      durationSec: d1A,
      zExpr: `1.10+0.12*(on/${Math.round(d1A * 30)})`,
      xExpr: `90+140*(on/${Math.round(d1A * 30)})`,
      yExpr: `120+110*(on/${Math.round(d1A * 30)})`,
      sectionPill: 'PICK #1 • 1ST HALF GOAL',
      topHeadline: 'SWANSEA VS BOLTON: 88.7% MODEL',
      topSub: 'TODAY 21:45 • CHAMPIONSHIP • 1ST HALF GOAL',
      metricLeftTitle: 'POISSON MODEL',
      metricLeftVal: '88.7%  (1H Over 0.5)',
      metricRightTitle: 'LAST-10 STREAK',
      metricRightVal: '10/10 Matches (100%)',
      captionLine1: '"For first-half goal, Swansea versus Bolton leads',
      captionLine2: 'at eighty-eight point seven percent..."',
    },
    // Shot 2B: 1st Half Goal — Pan to 10/10 streak & 1.79 avg 1H goals reason
    {
      segIdx: 2,
      inputImg: stage2,
      durationSec: d1B,
      zExpr: `1.22-0.08*(on/${Math.round(d1B * 30)})`,
      xExpr: `210-80*(on/${Math.round(d1B * 30)})`,
      yExpr: `260+130*(on/${Math.round(d1B * 30)})`,
      sectionPill: 'WHY IT WAS CHOSEN',
      topHeadline: '10/10 STREAK & 1.79 AVG 1H GOALS',
      topSub: '100% LAST-10 CONSISTENCY BACKS AN EARLY GOAL',
      metricLeftTitle: 'RECENT HIT RATE',
      metricLeftVal: '10/10 Matches (100%)',
      metricRightTitle: '1ST HALF AVERAGE',
      metricRightVal: '1.79 1H Goals/Match',
      captionLine1: '"...with ten from ten and one point seven-nine',
      captionLine2: 'first-half goals on average."',
    },
    // Shot 3A: Over 9.5 Corners — Swansea vs Bolton (88.0%, 10/10)
    {
      segIdx: 3,
      inputImg: stage3,
      durationSec: d2A,
      zExpr: `1.08+0.14*(on/${Math.round(d2A * 30)})`,
      xExpr: `90+150*(on/${Math.round(d2A * 30)})`,
      yExpr: `120+110*(on/${Math.round(d2A * 30)})`,
      sectionPill: 'PICK #2 • OVER 9.5 CORNERS',
      topHeadline: 'SWANSEA VS BOLTON: 88.0% MODEL',
      topSub: 'TODAY 21:45 • OVER 9.5 CORNERS LEADER',
      metricLeftTitle: 'POISSON MODEL',
      metricLeftVal: '88.0%  (Over 9.5)',
      metricRightTitle: 'CORNER STREAK',
      metricRightVal: '10/10 Matches (100%)',
      captionLine1: '"For Over nine point five corners, Swansea versus',
      captionLine2: 'Bolton tops the board at eighty-eight percent..."',
    },
    // Shot 3B: Over 9.5 Corners — Pan to 10/10 & 12.0 corners/match reason
    {
      segIdx: 4,
      inputImg: stage3,
      durationSec: d2B,
      zExpr: `1.22-0.08*(on/${Math.round(d2B * 30)})`,
      xExpr: `220-90*(on/${Math.round(d2B * 30)})`,
      yExpr: `260+130*(on/${Math.round(d2B * 30)})`,
      sectionPill: 'CORNER CONSISTENCY',
      topHeadline: '10/10 MATCHES & 12.0 AVG CORNERS',
      topSub: 'WHY 100% CONSISTENCY & 12.0 CORNERS STAND OUT',
      metricLeftTitle: 'HIT RATE',
      metricLeftVal: '10/10 Matches (100%)',
      metricRightTitle: 'CORNER AVERAGE',
      metricRightVal: '12.0 Corners/Match',
      captionLine1: '"...with ten from ten and twelve',
      captionLine2: 'corners per match."',
    },
    // Shot 4A: Over 2.5 Goals Pick #1 — Swansea vs Bolton (77.8%, 9/10, 3.9 avg goals)
    {
      segIdx: 5,
      inputImg: stage4,
      durationSec: d3A,
      zExpr: `1.10+0.14*(on/${Math.round(d3A * 30)})`,
      xExpr: `80+110*(on/${Math.round(d3A * 30)})`,
      yExpr: `110+120*(on/${Math.round(d3A * 30)})`,
      sectionPill: 'PICKS #3 & #4 • OVER 2.5 GOALS',
      topHeadline: 'SWANSEA VS BOLTON: 77.8% (9/10)',
      topSub: '90% RECENT STRIKE RATE • 3.9 AVG GOALS/MATCH',
      metricLeftTitle: 'PICK #3: SWANSEA vs BOLTON',
      metricLeftVal: '77.8% • 9/10 (3.9 Avg)',
      metricRightTitle: 'PICK #4: WEST BROM vs CARDIFF',
      metricRightVal: '72.9% • 8/10 (3.8 Avg)',
      captionLine1: '"For Over two point five goals, we select Swansea',
      captionLine2: 'versus Bolton at seventy-seven point eight percent..."',
    },
    // Shot 4B: Over 2.5 Goals Pick #2 — West Brom vs Cardiff (72.9%, 8/10, 3.8 avg goals)
    {
      segIdx: 6,
      inputImg: stage4,
      durationSec: d3B,
      zExpr: `1.22-0.08*(on/${Math.round(d3B * 30)})`,
      xExpr: `230-70*(on/${Math.round(d3B * 30)})`,
      yExpr: `260+140*(on/${Math.round(d3B * 30)})`,
      sectionPill: 'OVER 2.5 GOALS REASONS',
      topHeadline: 'WEST BROM VS CARDIFF: 72.9% (8/10)',
      topSub: '90% & 80% RECENT RATES • 3.9 & 3.8 GOAL AVERAGES',
      metricLeftTitle: 'SWANSEA vs BOLTON',
      metricLeftVal: '9/10 (90%) • 3.9 Goals',
      metricRightTitle: 'WEST BROM vs CARDIFF',
      metricRightVal: '8/10 (80%) • 3.8 Goals',
      captionLine1: '"...and West Brom versus Cardiff at seventy-two point',
      captionLine2: 'nine percent for strong rates and goal averages."',
    },
    // Shot 5A: BTTS Yes Pick #1 — Swansea vs Bolton (77.9%, 9/10, 3.9 avg goals)
    {
      segIdx: 7,
      inputImg: stage5,
      durationSec: d4A,
      zExpr: `1.10+0.14*(on/${Math.round(d4A * 30)})`,
      xExpr: `80+110*(on/${Math.round(d4A * 30)})`,
      yExpr: `110+120*(on/${Math.round(d4A * 30)})`,
      sectionPill: 'PICKS #5 & #6 • BTTS YES',
      topHeadline: 'SWANSEA VS BOLTON: 77.9% BTTS',
      topSub: '9/10 MATCHES (90%) • 3.9 AVG GOALS/MATCH',
      metricLeftTitle: 'PICK #5: SWANSEA vs BOLTON',
      metricLeftVal: '77.9% • 9/10 (90%)',
      metricRightTitle: 'PICK #6: ASCOLI vs JUVE STABIA',
      metricRightVal: '66.2% • 7/10 (70%)',
      captionLine1: '"And for BTTS Yes, Swansea versus Bolton',
      captionLine2: 'at seventy-seven point nine percent..."',
    },
    // Shot 5B: BTTS Yes Pick #2 — Ascoli vs Juve Stabia (Today 18:15, 66.2%, 7/10, 3.2 avg goals)
    {
      segIdx: 8,
      inputImg: stage5,
      durationSec: d4B,
      zExpr: `1.22-0.08*(on/${Math.round(d4B * 30)})`,
      xExpr: `230-70*(on/${Math.round(d4B * 30)})`,
      yExpr: `260+140*(on/${Math.round(d4B * 30)})`,
      sectionPill: 'BTTS YES • TODAY 18:15 & 21:45',
      topHeadline: 'ASCOLI VS JUVE STABIA: 66.2% (7/10)',
      topSub: 'TODAY 18:15 SERIE B • 70% BTTS • 3.2 AVG GOALS',
      metricLeftTitle: 'ASCOLI vs JUVE STABIA',
      metricLeftVal: '66.2% • Today 18:15',
      metricRightTitle: 'SCORING TREND',
      metricRightVal: '7/10 (70%) • 3.2 Goals',
      captionLine1: '"...and Ascoli versus Juve Stabia at sixty-six point',
      captionLine2: 'two percent stand out on solid scoring trends."',
    },
    // Shot 6: Branded Oddspira Closing Frame
    {
      segIdx: 9,
      inputImg: stage6,
      durationSec: d5,
      zExpr: `1.18-0.10*(on/${Math.round(d5 * 30)})`,
      xExpr: `180-70*(on/${Math.round(d5 * 30)})`,
      yExpr: `220-90*(on/${Math.round(d5 * 30)})`,
      sectionPill: 'ODDSPIRA ANALYTICS',
      topHeadline: 'FULL BREAKDOWN ON ODDSPIRA.COM',
      topSub: 'ALL 6 PICKS • LAST-10 STREAKS • POISSON MODEL',
      metricLeftTitle: 'TOP 6 PICKS READY',
      metricLeftVal: '1H • Corners • O2.5 • BTTS',
      metricRightTitle: 'EXPLORE MORE',
      metricRightVal: 'oddspira.com',
      captionLine1: '"Explore more on',
      captionLine2: 'oddspira.com."',
    },
  ];

  const silentMp4 = path.join(TMP_DIR, 'silent_top6.mp4');
  if (!fs.existsSync(silentMp4) || fs.statSync(silentMp4).size < 100000) {
    const segFiles = [];
    for (const seg of segments) {
      console.log('Rendering segment', seg.segIdx, seg.topHeadline, `(${seg.durationSec}s)`);
      segFiles.push(render916Segment(seg));
    }

    const concatTxt = path.join(TMP_DIR, 'segments.txt');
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
  }

  // Align each voiceover sentence to its shot window and ensure zero overlap & zero dead air in 00:32-00:34
  const nominalStarts = [0.1, 4.02, 9.95, 15.88, 22.25, 31.55];
  const shotStartTimes = [];
  let prevEnd = 0;
  for (let i = 0; i < voSentences.length; i++) {
    const startSec = Math.max(nominalStarts[i], prevEnd + 0.14);
    shotStartTimes.push(startSec);
    prevEnd = startSec + voSentences[i].dur;
  }

  const inputArgs = ['-y', '-i', silentMp4];
  const filterParts = [];
  const mixLabels = [];

  voSentences.forEach((v, idx) => {
    const startSec = shotStartTimes[idx];
    const delayMs = Math.round(startSec * 1000);
    console.log(
      `Voiceover sentence ${idx}: start=${startSec.toFixed(2)}s, dur=${v.dur.toFixed(2)}s, end=${(
        startSec + v.dur
      ).toFixed(2)}s`
    );
    inputArgs.push('-i', v.path);
    filterParts.push(`[${idx + 1}:a]adelay=${delayMs}|${delayMs},volume=2.2[vo${idx}]`);
    mixLabels.push(`[vo${idx}]`);
  });

  filterParts.push(
    `${mixLabels.join('')}amix=inputs=${voSentences.length}:duration=longest:dropout_transition=0:normalize=0,apad,atrim=0:${totalVideoSec}[aout]`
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
    totalVideoSec.toFixed(2),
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
    'Successfully generated Top 6 Picks 9:16 MP4:',
    OUT_MP4,
    'Duration:',
    totalVideoSec,
    's, Size:',
    stat.size,
    'bytes'
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
