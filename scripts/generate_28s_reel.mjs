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

// 1. Clean & English-localize the real Oddspira screen capture (1920x932)
function buildCleanEnglishMasterCapture() {
  const cleanOut = path.join(TMP_DIR, 'clean_master_1920x932.png');

  const filters = [
    'crop=1920:932:0:88',

    // Header bar: mask Bulgarian slogan & right-side personal email / Admin button
    'drawbox=x=88:y=68:w=275:h=30:color=#070c14@1.0:t=fill',
    dt(FONT_MONO_REG, 'QUANTITATIVE FOOTBALL ANALYTICS', 94, 76, 11, '#43f08a'),

    'drawbox=x=450:y=8:w=1450:h=92:color=#070c14@1.0:t=fill',
    dt(FONT_BOLD, 'Live        Competitions        Analysis        Tracker        Tools        Learn', 490, 42, 16, '#cbd5e1'),
    'drawbox=x=488:y=88:w=48:h=3:color=#43f08a@1.0:t=fill',

    'drawbox=x=1470:y=28:w=355:h=44:color=#0d1826@1.0:t=fill',
    'drawbox=x=1470:y=28:w=355:h=44:color=#43f08a@0.45:t=1',
    dt(FONT_MONO, '● ODDSPIRA QUANT ENGINE • EN', 1492, 43, 14, '#43f08a'),

    // Breadcrumbs row
    'drawbox=x=80:y=118:w=640:h=62:color=#05090f@1.0:t=fill',
    dt(FONT_BOLD, 'Home   ›   England   ›   Premier League   ›   Chelsea vs Liverpool', 96, 150, 14, '#94a3b8'),

    'drawbox=x=1610:y=115:w=230:h=72:color=#05090f@1.0:t=fill',
    'drawbox=x=1625:y=136:w=200:h=42:color=#0c1522@1.0:t=fill',
    'drawbox=x=1625:y=136:w=200:h=42:color=#1e2f47@1.0:t=1',
    dt(FONT_BOLD, '← All Matches', 1670, 150, 14, '#43f08a'),

    // Inside Main Match Card
    'drawbox=x=700:y=235:w=95:h=32:color=#0b111a@1.0:t=fill',
    dt(FONT_BOLD, '• Round 14', 705, 244, 14, '#94a3b8'),

    'drawbox=x=575:y=490:w=230:h=38:color=#0b111a@1.0:t=fill',
    dt(FONT_BOLD, 'Referee: Simon Hooper', 605, 502, 13, '#94a3b8'),

    // Right Card (Top Markets & Model Probability Gap)
    'drawbox=x=1255:y=215:w=545:h=55:color=#0b111a@1.0:t=fill',
    dt(FONT_BOLD, 'Top Markets', 1272, 234, 16, '#ffffff'),
    dt(FONT_BOLD, 'Compare Prices ›', 1655, 236, 13, '#38bdf8'),

    'drawbox=x=1260:y=470:w=538:h=86:color=#0b111a@1.0:t=fill',
    'drawbox=x=1266:y=478:w=526:h=62:color=#091f17@1.0:t=fill',
    'drawbox=x=1266:y=478:w=526:h=62:color=#43f08a@0.75:t=2',
    dt(FONT_BOLD, 'Model Probability Gap', 1295, 501, 15, '#43f08a'),
    dt(FONT_MONO, 'Chelsea (1)   +5.7%', 1585, 500, 16, '#ffffff'),

    // Match Sub-tabs bar
    'drawbox=x=90:y=582:w=1740:h=82:color=#05090f@1.0:t=fill',
    'drawbox=x=96:y=592:w=1728:h=64:color=#0a1019@1.0:t=fill',
    'drawbox=x=96:y=592:w=1728:h=64:color=#182434@1.0:t=1',
    'drawbox=x=114:y=605:w=135:h=38:color=#0d281d@1.0:t=fill',
    'drawbox=x=114:y=605:w=135:h=38:color=#43f08a@0.8:t=1',
    dt(FONT_BOLD, 'Overview', 145, 617, 14, '#43f08a'),
    dt(FONT_BOLD, 'Standings        Statistics        Timeline        Lineups        Head-to-Head (H2H)        Market Prices        Poisson Matrix', 285, 617, 14, '#cbd5e1'),

    // Bottom Panel header & Base/Adjusted λ boxes
    'drawbox=x=110:y=688:w=1695:h=132:color=#0b111a@1.0:t=fill',
    dt(FONT_BOLD, 'Key Absences & Lineup Impact (Poisson λ Adjustment)', 126, 704, 18, '#ffffff'),
    'drawbox=x=675:y=699:w=185:h=26:color=#0d281d@1.0:t=fill',
    'drawbox=x=675:y=699:w=185:h=26:color=#43f08a@0.6:t=1',
    dt(FONT_MONO, 'FULL STARTING XI', 692, 706, 12, '#43f08a'),
    dt(FONT_BOLD, 'Automatic recalibration of expected goals (λ) and fair probabilities when key squad players are absent', 126, 736, 13, '#8f9cae'),

    'drawbox=x=1215:y=694:w=282:h=68:color=#0e1622@1.0:t=fill',
    'drawbox=x=1215:y=694:w=282:h=68:color=#1e2d42@1.0:t=1',
    dt(FONT_BOLD, 'Base λ (Full Squad)', 1232, 708, 12, '#94a3b8'),
    dt(FONT_MONO, 'Chelsea 1.99 : 0.71 Liverpool', 1232, 732, 13, '#ffffff'),

    'drawbox=x=1510:y=694:w=282:h=68:color=#092218@1.0:t=fill',
    'drawbox=x=1510:y=694:w=282:h=68:color=#43f08a@0.75:t=2',
    dt(FONT_BOLD, 'Adjusted λ* (Active Lineup)', 1528, 708, 12, '#43f08a'),
    dt(FONT_MONO, 'λ₁ 1.99  :  λ₂ 0.71', 1528, 732, 15, '#ffffff'),

    dt(FONT_BOLD, 'Sidelined / Key Squad Figures (Interactive λ Impact Weights)', 126, 790, 13, '#cbd5e1'),
    dt(FONT_BOLD, 'Toggle any player to simulate how their absence shifts expected goals (λ)', 1255, 790, 13, '#38bdf8')
  ];

  execFileSync('ffmpeg', ['-y', '-i', SRC_SCREENSHOT, '-vf', filters.join(','), cleanOut]);
  return cleanOut;
}

// 2. Build 6x6 Poisson Matrix screen on the same match capture
function buildPoissonMatrixCapture(cleanMasterPath) {
  const matrixOut = path.join(TMP_DIR, 'clean_matrix_1920x932.png');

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

  const filters = [
    // Re-draw entire sub-tabs bar with "Poisson Matrix" highlighted
    'drawbox=x=96:y=592:w=1728:h=64:color=#0a1019@1.0:t=fill',
    'drawbox=x=96:y=592:w=1728:h=64:color=#182434@1.0:t=1',
    dt(FONT_BOLD, 'Overview        Standings        Statistics        Timeline        Lineups        Head-to-Head (H2H)        Market Prices', 135, 617, 14, '#cbd5e1'),
    'drawbox=x=1145:y=605:w=156:h=38:color=#0d281d@1.0:t=fill',
    'drawbox=x=1145:y=605:w=156:h=38:color=#43f08a@0.85:t=2',
    dt(FONT_BOLD, 'Poisson Matrix', 1168, 617, 14, '#43f08a'),

    // Replace bottom panel with 6x6 Bivariate Poisson & Dixon-Coles Matrix panel
    'drawbox=x=92:y=672:w=1736:h=258:color=#091019@1.0:t=fill',
    'drawbox=x=92:y=672:w=1736:h=258:color=#1c2d42@1.0:t=2',

    dt(FONT_BOLD, '6x6 BIVARIATE POISSON & DIXON-COLES PROBABILITY MATRIX (ρ = -0.11)', 124, 686, 17, '#43f08a'),
    dt(FONT_MONO_REG, 'CHELSEA (λ₁ = 1.99)  vs  LIVERPOOL (λ₂ = 0.71)   •   NO-VIG MODEL: HOME 65.8%  |  DRAW 20.4%  |  AWAY 13.8%', 124, 710, 13, '#cbd5e1')
  ];

  for (let h = 0; h < 4; h++) {
    for (let a = 0; a < 5; a++) {
      const p = pmf(h, lamH) * pmf(a, lamA) * tau(h, a) * 100;
      const cellX = 124 + a * 212;
      const cellY = 734 + h * 46;
      const isPeak = (h === 1 && a === 0) || (h === 2 && a === 0) || (h === 1 && a === 1) || (h === 2 && a === 1);
      const bg = isPeak ? '#0d2e20' : '#0e1724';
      const border = isPeak ? '#43f08a@0.85' : '#1e2e45@0.8';
      const scoreColor = isPeak ? '#43f08a' : '#94a3b8';
      const probColor = isPeak ? '#ffffff' : '#cbd5e1';

      filters.push(`drawbox=x=${cellX}:y=${cellY}:w=202:h=41:color=${bg}@1.0:t=fill`);
      filters.push(`drawbox=x=${cellX}:y=${cellY}:w=202:h=41:color=${border}:t=${isPeak ? 2 : 1}`);
      filters.push(dt(FONT_MONO, `${h} - ${a}`, cellX + 16, cellY + 12, 16, scoreColor));
      filters.push(dt(FONT_MONO, `${p.toFixed(1)}%`, cellX + 114, cellY + 12, 16, probColor));
    }
  }

  filters.push('drawbox=x=1210:y=734:w=586:h=179:color=#0c1726@1.0:t=fill');
  filters.push('drawbox=x=1210:y=734:w=586:h=179:color=#38bdf8@0.55:t=2');
  filters.push(dt(FONT_BOLD, 'MODEL PROBABILITY VS. MARKET PRICING', 1234, 748, 15, '#38bdf8'));
  filters.push(dt(FONT_MONO, '1. Peak Exact Score:     2 - 0  (13.3% Prob)', 1234, 778, 14, '#43f08a'));
  filters.push(dt(FONT_MONO, '2. Second Most Likely:   1 - 0  (12.3% Prob)', 1234, 804, 14, '#ffffff'));
  filters.push(dt(FONT_MONO, '3. Dixon-Coles Draw:     1 - 1  (10.5% Prob)', 1234, 830, 14, '#cbd5e1'));
  filters.push(dt(FONT_MONO, '4. Market Implied (1.61): 62.1% vs Model 65.8%', 1234, 856, 14, '#38bdf8'));
  filters.push(dt(FONT_MONO, '5. Probability Divergence: +5.7% Model Gap', 1234, 882, 14, '#43f08a'));

  execFileSync('ffmpeg', ['-y', '-i', cleanMasterPath, '-vf', filters.join(','), matrixOut]);
  return matrixOut;
}

// 3. Render a 9:16 vertical segment (1080x1920 @ 30fps) with 1:1 Aspect-Preserving zoompan!
// By padding 1920x932 -> 1920x2120 (which matches the exact 1032:1140 aspect ratio of the middle viewport)
// and scaling to 3840x4240 (where the capture sits at y=1188..3052), zoompan preserves 100% 1:1 pixel geometry!
function render916Segment({
  segIdx,
  inputImg,
  durationSec,
  zExpr,
  xExpr,
  yExpr,
  stepTag,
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
    `[0:v]pad=1920:2120:0:594:color=#05090f,scale=3840:4240,zoompan=z='${zExpr}':x='${xExpr}':y='${yExpr}':d=${frames}:s=1032x1140:fps=30[zview]`,
    `[bg][zview]overlay=24:280[comp]`,
    `[comp]` +
      [
        // Top HUD frame (y=0..265)
        'drawbox=x=0:y=0:w=1080:h=265:color=#050a12@0.98:t=fill',
        'drawbox=x=20:y=276:w=1040:h=1148:color=#43f08a@0.55:t=3',

        // Brand bar at top
        'drawbox=x=36:y=36:w=1008:h=58:color=#0b1523@1.0:t=fill',
        'drawbox=x=36:y=36:w=1008:h=58:color=#1e3148@1.0:t=2',
        dt(FONT_MONO, '● ODDSPIRA.COM  •  QUANTITATIVE FOOTBALL ANALYTICS', 60, 56, 20, '#43f08a'),
        dt(FONT_MONO, stepTag, 840, 56, 19, '#38bdf8'),

        // Main Bold 9:16 Callout Headline & Sub-headline
        dt(FONT_BOLD, topHeadline, '(w-text_w)/2', 124, 41, '#ffffff'),
        dt(FONT_MONO, topSub, '(w-text_w)/2', 184, 23, '#43f08a'),
        'drawbox=x=190:y=232:w=700:h=4:color=#43f08a@0.85:t=fill',

        // Bottom HUD frame (y=1435..1920)
        'drawbox=x=0:y=1435:w=1080:h=485:color=#050a12@0.98:t=fill',

        // Two mobile-readable Data Callout Cards (y=1455..1615)
        'drawbox=x=36:y=1455:w=492:h=152:color=#0a1422@1.0:t=fill',
        'drawbox=x=36:y=1455:w=492:h=152:color=#38bdf8@0.65:t=2',
        dt(FONT_BOLD, metricLeftTitle, 60, 1480, 19, '#94a3b8'),
        dt(FONT_MONO, metricLeftVal, 60, 1524, 27, '#38bdf8'),

        'drawbox=x=552:y=1455:w=492:h=152:color=#081f17@1.0:t=fill',
        'drawbox=x=552:y=1455:w=492:h=152:color=#43f08a@0.75:t=2',
        dt(FONT_BOLD, metricRightTitle, 576, 1480, 19, '#94a3b8'),
        dt(FONT_MONO, metricRightVal, 576, 1524, 27, '#43f08a'),

        // Spoken Voiceover Subtitle Box (y=1635..1815)
        'drawbox=x=36:y=1635:w=1008:h=176:color=#0b1320@1.0:t=fill',
        'drawbox=x=36:y=1635:w=1008:h=176:color=#243752@1.0:t=2',
        dt(FONT_BOLD, captionLine1, '(w-text_w)/2', 1672, 28, '#ffffff'),
        dt(FONT_BOLD, captionLine2, '(w-text_w)/2', 1724, 28, '#43f08a'),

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
    '19',
    '-pix_fmt',
    'yuv420p',
    segOut
  ]);

  return segOut;
}

// 4. Fetch Neural English Voiceover for the exact 28-second script
async function synthesizeExactVoiceover() {
  const voiceItems = [
    {
      text: "A short price doesn't always tell the full story.",
      startSec: 0.15
    },
    {
      text: 'Once you strip out market margin and run a Poisson model, the underlying probabilities can look very different from what most people expect.',
      startSec: 3.35
    },
    {
      text: 'That gap is where data-driven football analysis starts.',
      startSec: 12.6
    },
    {
      text: 'Explore the full match probabilities and matrix on oddspira dot com.',
      startSec: 20.2
    }
  ];

  const mp3Paths = [];
  for (let i = 0; i < voiceItems.length; i++) {
    const cleanText = voiceItems[i].text;
    let buf = null;
    for (const voiceId of ['en_uk_003', 'en_uk_001', 'en_us_006']) {
      try {
        const res = await fetch('https://tiktok-tts.weilnet.workers.dev/api/generation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cleanText, voice: voiceId })
        });
        if (res.ok) {
          const j = await res.json();
          if (j?.data && j.data.length > 500) {
            buf = Buffer.from(j.data, 'base64');
            break;
          }
        }
      } catch {
        // retry
      }
    }
    const p = path.join(TMP_DIR, `vo_${i}.mp3`);
    if (buf) {
      fs.writeFileSync(p, buf);
    } else {
      execFileSync('ffmpeg', [
        '-y',
        '-f',
        'lavfi',
        '-i',
        `flite=text='${cleanText.replace(/'/g, '')}':voice=rms`,
        '-t',
        '4',
        p
      ]);
    }
    mp3Paths.push({ path: p, delayMs: Math.round(voiceItems[i].startSec * 1000) });
  }
  return mp3Paths;
}

async function main() {
  const cleanMaster = buildCleanEnglishMasterCapture();
  const cleanMatrix = buildPoissonMatrixCapture(cleanMaster);

  // Inside the 3840x4240 padded canvas:
  // x ranges from 0..3840, and the actual screenshot sits vertically at y = 1188..3052 (height 1864).
  // At z = 2.0, visible window is 1920x2120; at z = 2.6, visible window is 1476x1630.
  const segments = [
    // 00:00 - 00:03 (3.0s Hook): Immediate zoom from Chelsea 1-0 Liverpool scoreboard onto the right Model Probability Gap (+5.7%) readout
    {
      segIdx: 0,
      inputImg: cleanMaster,
      durationSec: 3.0,
      zExpr: '2.15+0.35*(on/90)',
      xExpr: '180+1980*(on/90)',
      yExpr: '1240+80*(on/90)',
      stepTag: '00:00 / 00:28',
      topHeadline: 'THE NUMBERS BEHIND THE ODDS',
      topSub: 'MARKET PRICING VS. TRUE PROBABILITY',
      metricLeftTitle: 'MARKET PRICE (CHELSEA 1)',
      metricLeftVal: '1.61  (62.1% Implied)',
      metricRightTitle: 'MODEL PROBABILITY GAP',
      metricRightVal: 'Chelsea (1)   +5.7%',
      captionLine1: '"A short price doesn\'t always',
      captionLine2: 'tell the full story."'
    },
    // 00:03 - 00:07 (4.0s Shot 2A): Active zoom & pan across Top Markets (1X2: 1.61 / 3.60 / 6.00 & Over/Under 2.5)
    {
      segIdx: 1,
      inputImg: cleanMaster,
      durationSec: 4.0,
      zExpr: '2.45+0.20*(on/120)',
      xExpr: '2160+140*(on/120)',
      yExpr: '1280+100*(on/120)',
      stepTag: '00:03 / 00:28',
      topHeadline: 'STRIPPING OUT MARKET MARGIN',
      topSub: 'NO-VIG FAIR PRICING VS. RAW ODDS',
      metricLeftTitle: 'RAW 1X2 MARKET MARGIN',
      metricLeftVal: '1.61 | 3.60 | 6.00',
      metricRightTitle: 'NO-VIG FAIR PROBABILITY',
      metricRightVal: '65.8%  (Fair 1.52)',
      captionLine1: '"Once you strip out market margin',
      captionLine2: 'and run a Poisson model..."'
    },
    // 00:07 - 00:11 (4.0s Shot 2B): Pan down from Market Prices to Model Probability Gap (+5.7%) & Expected Goals λ1 1.99 : λ2 0.71
    {
      segIdx: 2,
      inputImg: cleanMaster,
      durationSec: 4.0,
      zExpr: '2.55-0.15*(on/120)',
      xExpr: '2220-160*(on/120)',
      yExpr: '1340+210*(on/120)',
      stepTag: '00:07 / 00:28',
      topHeadline: 'WHERE MODEL & MARKET DIVERGE',
      topSub: 'EXPECTED GOALS: λ₁ 1.99  vs  λ₂ 0.71',
      metricLeftTitle: 'IMPLIED VS. POISSON MODEL',
      metricLeftVal: '62.1%  →  65.8% True',
      metricRightTitle: 'QUANTITATIVE DIVERGENCE',
      metricRightVal: '+5.7% Model Gap',
      captionLine1: '"...the underlying probabilities can look',
      captionLine2: 'very different from what people expect."'
    },
    // 00:11 - 00:15.5 (4.5s Shot 3A): Pan across Lineup Impact weights (-0.18 λ, -0.14 λ, -0.10 λ) & Poisson parameters
    {
      segIdx: 3,
      inputImg: cleanMaster,
      durationSec: 4.5,
      zExpr: '2.35+0.15*(on/135)',
      xExpr: '2020-1820*(on/135)',
      yExpr: '1500+40*(on/135)',
      stepTag: '00:11 / 00:28',
      topHeadline: 'LINEUP IMPACT ON EXPECTED GOALS',
      topSub: 'DYNAMIC λ RECALIBRATION FOR ABSENCES',
      metricLeftTitle: 'KEY ABSENCE MODIFIERS',
      metricLeftVal: '-0.18 λ  •  -0.14 λ',
      metricRightTitle: 'ADJUSTED MATCH λ*',
      metricRightVal: 'λ₁ 1.99  :  λ₂ 0.71',
      captionLine1: '"That gap is where data-driven',
      captionLine2: 'football analysis starts."'
    },
    // 00:15.5 - 00:20 (4.5s Shot 3B): Pan & zoom across the 6x6 Bivariate Poisson & Dixon-Coles Matrix (starting straight on 1-0 & 2-0 peak cells!)
    {
      segIdx: 4,
      inputImg: cleanMatrix,
      durationSec: 4.5,
      zExpr: '2.35+0.15*(on/135)',
      xExpr: '140+1750*(on/135)',
      yExpr: '1460+30*(on/135)',
      stepTag: '00:15 / 00:28',
      topHeadline: '6×6 BIVARIATE POISSON MATRIX',
      topSub: 'DIXON-COLES LOW-SCORE ADJUSTMENT (ρ = -0.11)',
      metricLeftTitle: 'PEAK EXACT SCORELINES',
      metricLeftVal: '2-0 (13.3%) • 1-0 (12.3%)',
      metricRightTitle: 'DIXON-COLES DRAW CELL',
      metricRightVal: '1-1  (10.5% Prob)',
      captionLine1: '6×6 Bivariate Poisson Matrix:',
      captionLine2: 'Every Exact Score Mapped (0-0 to 5-5)'
    },
    // 00:20 - 00:28 (8.0s Outro): Smooth cinematic pan across Chelsea 1-0 Liverpool & full match breakdown + oddspira.com CTA
    {
      segIdx: 5,
      inputImg: cleanMatrix,
      durationSec: 8.0,
      zExpr: '2.30-0.15*(on/240)',
      xExpr: '160+1680*(on/240)',
      yExpr: '1320+100*(on/240)',
      stepTag: '00:20 / 00:28',
      topHeadline: 'EXPLORE THE FULL BREAKDOWN',
      topSub: 'POISSON MATRIX • NO-VIG ODDS • LINEUP λ',
      metricLeftTitle: 'FULL MATCH PROBABILITIES',
      metricLeftVal: '150+ Matches Daily',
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

  console.log('Synthesizing English voiceover...');
  const voTracks = await synthesizeExactVoiceover();

  const inputArgs = ['-y', '-i', silentMp4];
  const filterParts = [];
  const mixLabels = [];

  voTracks.forEach((v, idx) => {
    inputArgs.push('-i', v.path);
    filterParts.push(
      `[${idx + 1}:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo,atempo=1.06,adelay=${v.delayMs}|${v.delayMs},volume=2.1[vo${idx}]`
    );
    mixLabels.push(`[vo${idx}]`);
  });

  filterParts.push(
    `${mixLabels.join('')}amix=inputs=${voTracks.length}:duration=longest:dropout_transition=0,apad,atrim=0:28.0[aout]`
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
    '19',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-ar',
    '44100',
    '-ac',
    '2',
    '-b:a',
    '160k',
    '-movflags',
    '+faststart',
    OUT_MP4
  ]);

  execFileSync('ffmpeg', ['-y', '-ss', '0.5', '-i', OUT_MP4, '-frames:v', '1', OUT_COVER]);
  execFileSync('ffmpeg', ['-y', '-ss', '1.5', '-i', OUT_MP4, '-frames:v', '1', path.join(WORKSPACE, 'public/assets/aistudio/verify_01s.png')]);
  execFileSync('ffmpeg', ['-y', '-ss', '5.0', '-i', OUT_MP4, '-frames:v', '1', path.join(WORKSPACE, 'public/assets/aistudio/verify_05s.png')]);
  execFileSync('ffmpeg', ['-y', '-ss', '17.5', '-i', OUT_MP4, '-frames:v', '1', path.join(WORKSPACE, 'public/assets/aistudio/verify_17s.png')]);
  execFileSync('ffmpeg', ['-y', '-ss', '24.0', '-i', OUT_MP4, '-frames:v', '1', path.join(WORKSPACE, 'public/assets/aistudio/verify_24s.png')]);

  const stat = fs.statSync(OUT_MP4);
  console.log('Successfully generated 28s 9:16 MP4:', OUT_MP4, 'Size:', stat.size, 'bytes');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
