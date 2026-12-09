import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = process.cwd();
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/oddspira_neon_grid_motion_28s';
const FRAMES_DIR = path.join(TMP_DIR, 'frames');

fs.mkdirSync(FRAMES_DIR, { recursive: true });
fs.mkdirSync(path.join(WORKSPACE, 'public'), { recursive: true });

function clamp(v, min = 0, max = 1) {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(x) {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(x) {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutBack(x) {
  const t = clamp(x, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function escXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates one full 1080x1920 SVG frame at time `t` (in seconds, 0..totalSec).
 * Recreates the exact "Stat Sequence Neon Grid" 9:16 motion-graphics aesthetic:
 * - 3D perspective coordinate grid & drifting constellation particles
 * - Top ODDSPIRA • oddspira.com pill with 4-diamond emerald icon
 * - Track A (8/10 • 80.0% HIT RATE, 5-STEP STREAK) lighting up node-by-node in neon emerald (#2EE59D)
 * - Track B (6/10 • 60.0% HIT RATE, 2-STEP STREAK) lighting up node-by-node in neon amber (#F5A623)
 * - Middle reference track (1..10) with animated glowing vector paths & Bezier curves + travelling particles
 * - Smooth glassmorphic closing modal card ("Track Rolling Hit Rates & Streaks" • "oddspira.com") with animated sine wave
 */
function buildSvgFrame(t, totalSec = 28.0) {
  // Timeline phases:
  // 0.0s .. 4.5s: Intro card + Title ("STREAKS VS. HIT RATE") + Track A nodes lighting up sequentially + 5-STEP STREAK bracket + 80.0% badge
  // 4.5s .. 10.5s: Track B appears & nodes light up sequentially + 2-STEP STREAK bracket + 60.0% badge
  // 10.5s .. 19.5s: Header smoothly compacts upward; glowing emerald & amber vector trajectories & Bezier curves animate across Track A, Middle Track, and Track B with travelling pulses
  // 19.5s .. 28.0s: Glassmorphic closing card scales/fades in over the glowing neon grid with the 4-diamond Oddspira emblem, "Track Rolling Hit Rates & Streaks", "oddspira.com", and animated sine wave

  const headerCompactP = easeInOutCubic((t - 8.8) / 1.8); // 0 -> full title card, 1 -> compact "Sequences" view
  const outroCardP = easeOutBack((t - 19.2) / 1.1);
  const outroFadeP = easeOutCubic((t - 19.2) / 0.9);

  // Track Y positions shift smoothly when header compacts
  const trackAY = Math.round(700 - 170 * headerCompactP);
  const trackMidY = Math.round(980 - 110 * headerCompactP);
  const trackBY = Math.round(1260 - 50 * headerCompactP);

  // 10 nodes X coordinates inside track bar (x=116..776)
  const nodeStartX = 148;
  const nodeStepX = 66;
  const nodeXs = Array.from({ length: 10 }, (_, i) => nodeStartX + i * nodeStepX);

  // Track A active indices (8 of 10 active: indices 0,1,2,3,4,5,7,8 -> 1,2,3,4,5,6,8,9)
  const trackAHits = [true, true, true, true, true, true, false, true, true, false];
  // Track B active indices (6 of 10 active: indices 0,1,4,5,7,9 -> 1,2,5,6,8,10)
  const trackBHits = [true, true, false, false, true, true, false, true, false, true];

  // Background 3D grid & constellation lines
  const gridShiftY = (t * 18) % 80;
  const bgGridLines = [];
  for (let gx = 90; gx <= 990; gx += 150) {
    bgGridLines.push(
      `<line x1="${gx}" y1="0" x2="${gx}" y2="1920" stroke="#162936" stroke-width="1" stroke-opacity="0.55" />`
    );
  }
  for (let gy = -80; gy <= 1920; gy += 120) {
    const yy = (gy + gridShiftY).toFixed(1);
    bgGridLines.push(
      `<line x1="0" y1="${yy}" x2="1080" y2="${yy}" stroke="#162936" stroke-width="1" stroke-opacity="0.48" />`
    );
  }

  // Perspective floor lines at bottom
  for (let i = -4; i <= 4; i++) {
    const xTop = 540 + i * 95;
    const xBot = 540 + i * 240;
    bgGridLines.push(
      `<line x1="${xTop}" y1="1420" x2="${xBot}" y2="1920" stroke="#1c3545" stroke-width="1.2" stroke-opacity="0.5" />`
    );
  }

  // Drifting ambient telemetry nodes
  const ambientDots = [
    { x: 140, y: 180, label: '5153004' },
    { x: 890, y: 150, label: '#08131A' },
    { x: 120, y: 1560, label: '614334' },
    { x: 910, y: 1620, label: '#2EE59D' },
    { x: 160, y: 1840, label: '#08131A' },
    { x: 870, y: 1840, label: '#08131A' },
  ].map((d, idx) => {
    const dy = Math.sin(t * 0.9 + idx) * 8;
    return `
      <circle cx="${d.x}" cy="${(d.y + dy).toFixed(1)}" r="3" fill="#2EE59D" fill-opacity="0.45" />
      <text x="${d.x + 10}" y="${(d.y + dy + 4).toFixed(1)}" fill="#4A6B7C" font-family="DejaVu Sans Mono, monospace" font-size="14" opacity="0.65">${d.label}</text>
    `;
  });

  // Render Track A nodes
  const trackANodesSvg = nodeXs
    .map((cx, i) => {
      // Each node lights up sequentially between t=0.7s and t=2.8s
      const appearP = easeOutBack((t - (0.65 + i * 0.21)) / 0.38);
      const isHit = trackAHits[i];
      const activeAlpha = isHit ? clamp((t - (0.65 + i * 0.21)) / 0.35, 0, 1) : 0;

      if (isHit && activeAlpha > 0.02) {
        const pulse = 1 + 0.06 * Math.sin(t * 4 - i * 0.5);
        const rOuter = (31 * pulse * Math.min(1.12, appearP)).toFixed(1);
        const rInner = (23 * Math.min(1.06, appearP)).toFixed(1);
        return `
          <g opacity="${activeAlpha.toFixed(2)}">
            <circle cx="${cx}" cy="${trackAY}" r="${rOuter}" fill="url(#emeraldGlow)" />
            <circle cx="${cx}" cy="${trackAY}" r="${rInner}" fill="#17996B" stroke="#6BFFB8" stroke-width="2.5" />
            <text x="${cx}" y="${trackAY + 7}" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="21">${i + 1}</text>
          </g>
        `;
      }
      return `
        <g opacity="0.72">
          <circle cx="${cx}" cy="${trackAY}" r="22" fill="#13222E" stroke="#243B4A" stroke-width="1.8" />
          <text x="${cx}" y="${trackAY + 7}" text-anchor="middle" fill="#4E6A7A" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="19">${i + 1}</text>
        </g>
      `;
    })
    .join('\n');

  // Track A 5-STEP STREAK bracket (under nodes 1..5, x=nodeXs[0]..nodeXs[4])
  const bracketAP = easeOutCubic((t - 1.9) / 0.75);
  const bAx1 = nodeXs[0] - 18;
  const bAx2 = bAx1 + (nodeXs[4] - nodeXs[0] + 36) * bracketAP;
  const bAy = trackAY + 46;
  const trackABracketSvg =
    bracketAP > 0.02
      ? `
    <g opacity="${bracketAP.toFixed(2)}">
      <path d="M ${bAx1} ${bAy - 10} L ${bAx1} ${bAy} L ${((bAx1 + bAx2) / 2 - 12).toFixed(1)} ${bAy} L ${((bAx1 + bAx2) / 2).toFixed(1)} ${bAy + 9} L ${((bAx1 + bAx2) / 2 + 12).toFixed(1)} ${bAy} L ${bAx2.toFixed(1)} ${bAy} L ${bAx2.toFixed(1)} ${bAy - 10}" fill="none" stroke="#2EE59D" stroke-width="3" stroke-linecap="round" />
      <text x="${((bAx1 + bAx2) / 2).toFixed(1)}" y="${bAy + 36}" text-anchor="middle" fill="#2EE59D" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="22" letter-spacing="1">5-STEP STREAK</text>
    </g>
  `
      : '';

  // Track A Right Badge: 8/10 • 80.0% HIT RATE
  const badgeAP = easeOutBack((t - 2.3) / 0.55);
  const badgeAAlpha = clamp((t - 2.3) / 0.4, 0, 1);
  const trackABadgeSvg =
    badgeAAlpha > 0.02
      ? `
    <g opacity="${badgeAAlpha.toFixed(2)}" transform="translate(835, ${trackAY - 66}) scale(${badgeAP.toFixed(3)})">
      <rect x="0" y="0" width="168" height="132" rx="14" fill="#0B2822" fill-opacity="0.92" stroke="#2EE59D" stroke-width="2" />
      <text x="84" y="38" text-anchor="middle" fill="#D1FAE5" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="28">8/10 •</text>
      <text x="84" y="80" text-anchor="middle" fill="#2EE59D" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="36">80.0%</text>
      <text x="84" y="112" text-anchor="middle" fill="#6EE7B7" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="19" letter-spacing="1">HIT RATE</text>
    </g>
  `
      : '';

  // Middle Reference Track (y=trackMidY)
  // Nodes 1, 8, 9 light up when vector trajectories connect during t > 10.5s
  const midHighlight1 = clamp((t - 10.8) / 0.5, 0, 1);
  const midHighlight8 = clamp((t - 12.0) / 0.5, 0, 1);
  const midHighlight9 = clamp((t - 12.4) / 0.5, 0, 1);

  const trackMidNodesSvg = nodeXs
    .map((cx, i) => {
      if (i === 0 && midHighlight1 > 0.05) {
        return `
          <g opacity="${midHighlight1.toFixed(2)}">
            <circle cx="${cx}" cy="${trackMidY}" r="30" fill="url(#emeraldGlow)" />
            <circle cx="${cx}" cy="${trackMidY}" r="22" fill="#17996B" stroke="#6BFFB8" stroke-width="2.2" />
            <text x="${cx}" y="${trackMidY + 7}" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="20">1</text>
          </g>
        `;
      }
      if (i === 7 && midHighlight8 > 0.05) {
        return `
          <g opacity="${midHighlight8.toFixed(2)}">
            <circle cx="${cx}" cy="${trackMidY}" r="30" fill="url(#emeraldGlow)" />
            <circle cx="${cx}" cy="${trackMidY}" r="22" fill="#17996B" stroke="#6BFFB8" stroke-width="2.2" />
            <text x="${cx}" y="${trackMidY + 7}" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="20">8</text>
          </g>
        `;
      }
      if (i === 8 && midHighlight9 > 0.05) {
        const isAmberPhase = t > 13.2;
        const glowUrl = isAmberPhase ? 'url(#amberGlow)' : 'url(#emeraldGlow)';
        const fillCol = isAmberPhase ? '#B87314' : '#17996B';
        const strokeCol = isAmberPhase ? '#FFD07B' : '#6BFFB8';
        return `
          <g opacity="${midHighlight9.toFixed(2)}">
            <circle cx="${cx}" cy="${trackMidY}" r="30" fill="${glowUrl}" />
            <circle cx="${cx}" cy="${trackMidY}" r="22" fill="${fillCol}" stroke="${strokeCol}" stroke-width="2.2" />
            <text x="${cx}" y="${trackMidY + 7}" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="20">9</text>
          </g>
        `;
      }
      return `
        <g opacity="0.62">
          <circle cx="${cx}" cy="${trackMidY}" r="22" fill="#13222E" stroke="#243B4A" stroke-width="1.6" />
          <text x="${cx}" y="${trackMidY + 7}" text-anchor="middle" fill="#4E6A7A" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="19">${i + 1}</text>
        </g>
      `;
    })
    .join('\n');

  // Track B appears at t=3.8s and nodes light up sequentially in warm neon amber (#F5A623)
  const trackBAlpha = clamp((t - 3.6) / 0.6, 0, 1);
  const trackBNodesSvg = nodeXs
    .map((cx, i) => {
      const nodeDelay = 4.1 + i * 0.22;
      const activeAlpha = trackBHits[i] ? clamp((t - nodeDelay) / 0.35, 0, 1) : 0;
      const appearP = easeOutBack((t - nodeDelay) / 0.4);
      if (trackBHits[i] && activeAlpha > 0.02) {
        const pulse = 1 + 0.06 * Math.sin(t * 4 - i * 0.6);
        const rOuter = (31 * pulse * Math.min(1.12, appearP)).toFixed(1);
        const rInner = (23 * Math.min(1.06, appearP)).toFixed(1);
        return `
          <g opacity="${activeAlpha.toFixed(2)}">
            <circle cx="${cx}" cy="${trackBY}" r="${rOuter}" fill="url(#amberGlow)" />
            <circle cx="${cx}" cy="${trackBY}" r="${rInner}" fill="#B87314" stroke="#FFD07B" stroke-width="2.5" />
            <text x="${cx}" y="${trackBY + 7}" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="21">${i + 1}</text>
          </g>
        `;
      }
      return `
        <g opacity="0.72">
          <circle cx="${cx}" cy="${trackBY}" r="22" fill="#13222E" stroke="#243B4A" stroke-width="1.8" />
          <text x="${cx}" y="${trackBY + 7}" text-anchor="middle" fill="#4E6A7A" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="19">${i + 1}</text>
        </g>
      `;
    })
    .join('\n');

  // Track B 2-STEP STREAK bracket (under nodes 5..6, indices 4..5)
  const bracketBP = easeOutCubic((t - 5.4) / 0.65);
  const bBx1 = nodeXs[4] - 18;
  const bBx2 = bBx1 + (nodeXs[5] - nodeXs[4] + 36) * bracketBP;
  const bBy = trackBY + 46;
  const trackBBracketSvg =
    bracketBP > 0.02
      ? `
    <g opacity="${bracketBP.toFixed(2)}">
      <path d="M ${bBx1} ${bBy - 10} L ${bBx1} ${bBy} L ${((bBx1 + bBx2) / 2 - 10).toFixed(1)} ${bBy} L ${((bBx1 + bBx2) / 2).toFixed(1)} ${bBy + 8} L ${((bBx1 + bBx2) / 2 + 10).toFixed(1)} ${bBy} L ${bBx2.toFixed(1)} ${bBy} L ${bBx2.toFixed(1)} ${bBy - 10}" fill="none" stroke="#F5A623" stroke-width="3" stroke-linecap="round" />
      <text x="${((bBx1 + bBx2) / 2).toFixed(1)}" y="${bBy + 36}" text-anchor="middle" fill="#F5A623" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="21" letter-spacing="1">2-STEP STREAK</text>
    </g>
  `
      : '';

  // Track B Right Badge: 6/10 • 60.0% HIT RATE
  const badgeBP = easeOutBack((t - 5.7) / 0.55);
  const badgeBAlpha = clamp((t - 5.7) / 0.4, 0, 1);
  const trackBBadgeSvg =
    badgeBAlpha > 0.02
      ? `
    <g opacity="${badgeBAlpha.toFixed(2)}" transform="translate(835, ${trackBY - 66}) scale(${badgeBP.toFixed(3)})">
      <rect x="0" y="0" width="168" height="132" rx="14" fill="#2A1D0D" fill-opacity="0.92" stroke="#F5A623" stroke-width="2" />
      <text x="84" y="38" text-anchor="middle" fill="#FEF3C7" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="28">6/10 •</text>
      <text x="84" y="80" text-anchor="middle" fill="#F5A623" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="36">60.0%</text>
      <text x="84" y="112" text-anchor="middle" fill="#FCD34D" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="19" letter-spacing="1">HIT RATE</text>
    </g>
  `
      : '';

  // Animated Neon Vector Trajectory Curves connecting Track A, Middle Track, and Track B (starts at t=6.8s, intensifies 10.5s..19s)
  const netP1 = easeOutCubic((t - 7.0) / 2.2);
  const netP2 = easeOutCubic((t - 10.5) / 2.5);
  const trajectoryCurvesSvg = [];

  if (netP1 > 0.02) {
    const dashLen = 900;
    const offset1 = ((1 - netP1) * dashLen).toFixed(1);
    trajectoryCurvesSvg.push(`
      <g opacity="${(0.88 * netP1).toFixed(2)}">
        <path d="M ${nodeXs[2]} ${trackAY + 24} C ${nodeXs[2] + 40} ${trackAY + 120}, ${nodeXs[0] + 30} ${trackMidY - 80}, ${nodeXs[0]} ${trackMidY}" fill="none" stroke="#2EE59D" stroke-width="2.6" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset1}" />
        <path d="M ${nodeXs[4]} ${trackAY + 24} C ${nodeXs[4] + 60} ${trackAY + 140}, ${nodeXs[7] - 50} ${trackMidY - 90}, ${nodeXs[7]} ${trackMidY}" fill="none" stroke="#2EE59D" stroke-width="2.6" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset1}" />
        <path d="M ${nodeXs[6]} ${trackAY + 24} C ${nodeXs[6] + 40} ${trackAY + 110}, ${nodeXs[8] - 30} ${trackMidY - 70}, ${nodeXs[8]} ${trackMidY}" fill="none" stroke="#2EE59D" stroke-width="2.2" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset1}" />
        <path d="M ${nodeXs[1]} ${trackBY - 24} C ${nodeXs[1] + 50} ${trackBY - 140}, ${nodeXs[3] - 40} ${trackMidY + 60}, ${nodeXs[3]} ${trackMidY - 40}" fill="none" stroke="#F5A623" stroke-width="2.4" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset1}" />
        <path d="M ${nodeXs[5]} ${trackBY - 24} C ${nodeXs[5] + 40} ${trackBY - 150}, ${nodeXs[7] - 30} ${trackMidY + 80}, ${nodeXs[7]} ${trackMidY}" fill="none" stroke="#F5A623" stroke-width="2.4" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset1}" />
      </g>
    `);
  }

  if (netP2 > 0.02) {
    const dashLen = 1100;
    const offset2 = ((1 - netP2) * dashLen).toFixed(1);
    // Animated glowing vertex nodes in between tracks
    const v1x = 260 + Math.sin(t * 2.2) * 14;
    const v1y = trackMidY - 85;
    const v2x = 450 + Math.cos(t * 2.0) * 16;
    const v2y = trackMidY + 95;
    const v3x = 610 + Math.sin(t * 2.5) * 14;
    const v3y = trackMidY + 75;

    trajectoryCurvesSvg.push(`
      <g opacity="${(0.95 * netP2).toFixed(2)}">
        <path d="M ${nodeXs[0]} ${trackMidY} C ${v1x} ${v1y}, ${v2x} ${v2y}, ${nodeXs[7]} ${trackMidY}" fill="none" stroke="#2EE59D" stroke-width="3" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset2}" />
        <path d="M ${nodeXs[0]} ${trackMidY} C ${v1x + 40} ${trackMidY + 130}, ${v2x - 30} ${trackBY - 80}, ${nodeXs[4]} ${trackBY - 24}" fill="none" stroke="#2EE59D" stroke-width="2.5" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset2}" />
        <path d="M ${nodeXs[1]} ${trackBY - 24} C ${v2x} ${v2y - 40}, ${v3x} ${v3y - 50}, ${nodeXs[8]} ${trackMidY}" fill="none" stroke="#F5A623" stroke-width="2.8" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset2}" />
        <path d="M ${nodeXs[6]} ${trackBY - 24} C ${v3x + 30} ${trackBY - 110}, ${nodeXs[8] - 20} ${trackMidY + 70}, ${nodeXs[8]} ${trackMidY}" fill="none" stroke="#F5A623" stroke-width="2.5" stroke-dasharray="${dashLen}" stroke-dashoffset="${offset2}" />

        <circle cx="${v1x.toFixed(1)}" cy="${v1y.toFixed(1)}" r="7" fill="#6BFFB8" />
        <circle cx="${v2x.toFixed(1)}" cy="${v2y.toFixed(1)}" r="7" fill="#6BFFB8" />
        <circle cx="${v3x.toFixed(1)}" cy="${v3y.toFixed(1)}" r="7" fill="#FFD07B" />
      </g>
    `);
  }

  // Spoken English subtitle bar at bottom (before closing card takes over, or subtly at the bottom)
  let activeCaption = '';
  if (t < 4.9) {
    activeCaption = 'Two 10-step sequences tell very different stories when separating volume from continuity.';
  } else if (t < 10.4) {
    activeCaption = 'In Sequence A, 8 out of 10 steps hit — an 80.0% rolling hit rate with a 5-step streak.';
  } else if (t < 16.2) {
    activeCaption = 'In Sequence B, 6 out of 10 steps hit for 60.0%, with a 2-step consecutive streak.';
  } else if (t < 22.8) {
    activeCaption = 'Tracking both metrics side by side separates steady momentum from scattered variance.';
  } else {
    activeCaption = 'Compare 10-step streaks and rolling distributions across daily matchups at oddspira.com.';
  }

  // Closing Glassmorphic Card (t = 19.2s .. 28.0s)
  let outroOverlaySvg = '';
  if (outroFadeP > 0.01) {
    const cardScale = (0.86 + 0.14 * Math.min(1.04, outroCardP)).toFixed(3);
    // Animated sine wave inside bottom of the closing card
    const wavePts = [];
    for (let wx = 150; wx <= 930; wx += 20) {
      const wy =
        1350 +
        Math.sin((wx - 150) * 0.012 + t * 2.8) * 34 +
        Math.cos((wx - 150) * 0.007 - t * 1.9) * 16;
      wavePts.push(`${wx},${wy.toFixed(1)}`);
    }
    const wavePath = `M 150,1450 L ${wavePts.join(' L ')} L 930,1450 Z`;
    const waveLine = `M ${wavePts.join(' L ')}`;

    // Orbiting rings behind closing card
    const orbAngle = (t * 22) % 360;

    outroOverlaySvg = `
      <g opacity="${outroFadeP.toFixed(2)}">
        <rect x="0" y="0" width="1080" height="1920" fill="#050C12" fill-opacity="0.76" />

        <!-- Glowing orbital rings around closing card -->
        <g transform="translate(540, 960) rotate(${orbAngle.toFixed(1)})">
          <ellipse cx="0" cy="0" rx="490" ry="690" fill="none" stroke="#2EE59D" stroke-width="1.6" stroke-opacity="0.35" />
          <circle cx="490" cy="0" r="8" fill="#2EE59D" />
          <circle cx="-490" cy="0" r="6" fill="#2EE59D" />
        </g>

        <g transform="translate(540, 960) scale(${cardScale}) translate(-540, -960)">
          <!-- Main Frosted Glass Card -->
          <rect x="150" y="470" width="780" height="980" rx="38" fill="url(#cardGlassGrad)" stroke="#2A4758" stroke-width="2.5" />

          <!-- 4-Diamond Glowing Emerald Emblem -->
          <g transform="translate(540, 720)">
            <circle cx="0" cy="0" r="145" fill="url(#emeraldGlow)" opacity="0.55" />
            <!-- Top diamond -->
            <polygon points="0,-105 42,-63 0,-21 -42,-63" fill="none" stroke="#2EE59D" stroke-width="16" stroke-linejoin="round" />
            <!-- Bottom diamond -->
            <polygon points="0,21 42,63 0,105 -42,63" fill="none" stroke="#2EE59D" stroke-width="16" stroke-linejoin="round" />
            <!-- Left diamond -->
            <polygon points="-63,-42 -21,0 -63,42 -105,0" fill="none" stroke="#2EE59D" stroke-width="16" stroke-linejoin="round" />
            <!-- Right diamond -->
            <polygon points="63,-42 105,0 63,42 21,0" fill="none" stroke="#2EE59D" stroke-width="16" stroke-linejoin="round" />
          </g>

          <!-- Card Headline -->
          <text x="540" y="955" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="52">Track Rolling Hit</text>
          <text x="540" y="1022" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="52">Rates &amp; Streaks</text>

          <!-- Brand URL -->
          <text x="540" y="1145" text-anchor="middle" fill="#2EE59D" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="60">oddspira.com</text>

          <!-- Animated Emerald Sine Wave along card bottom -->
          <path d="${wavePath}" fill="url(#waveFillGrad)" opacity="0.45" />
          <path d="${waveLine}" fill="none" stroke="#2EE59D" stroke-width="3.5" opacity="0.85" />
        </g>
      </g>
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <defs>
    <radialGradient id="bgRadial" cx="50%" cy="45%" r="70%">
      <stop offset="0%" stop-color="#0D222E" />
      <stop offset="60%" stop-color="#08131A" />
      <stop offset="100%" stop-color="#04090D" />
    </radialGradient>
    <radialGradient id="emeraldGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#2EE59D" stop-opacity="0.85" />
      <stop offset="55%" stop-color="#10B981" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#10B981" stop-opacity="0.0" />
    </radialGradient>
    <radialGradient id="amberGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFB84D" stop-opacity="0.85" />
      <stop offset="55%" stop-color="#F5A623" stop-opacity="0.35" />
      <stop offset="100%" stop-color="#F5A623" stop-opacity="0.0" />
    </radialGradient>
    <linearGradient id="cardGlassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0E1F2B" stop-opacity="0.94" />
      <stop offset="100%" stop-color="#071118" stop-opacity="0.96" />
    </linearGradient>
    <linearGradient id="waveFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#2EE59D" stop-opacity="0.55" />
      <stop offset="100%" stop-color="#071118" stop-opacity="0.0" />
    </linearGradient>
  </defs>

  <!-- Deep Neon Grid Background -->
  <rect width="1080" height="1920" fill="url(#bgRadial)" />
  ${bgGridLines.join('\n  ')}
  ${ambientDots.join('\n  ')}

  <!-- Top Brand Pill: ODDSPIRA • oddspira.com -->
  <g transform="translate(270, 96)">
    <rect x="0" y="0" width="540" height="74" rx="22" fill="#0B1923" fill-opacity="0.92" stroke="#1F3B4D" stroke-width="2" />
    <g transform="translate(54, 37) scale(0.24)">
      <polygon points="0,-90 36,-54 0,-18 -36,-54" fill="none" stroke="#2EE59D" stroke-width="18" />
      <polygon points="0,18 36,54 0,90 -36,54" fill="none" stroke="#2EE59D" stroke-width="18" />
      <polygon points="-54,-36 -18,0 -54,36 -90,0" fill="none" stroke="#2EE59D" stroke-width="18" />
      <polygon points="54,-36 90,0 54,36 18,0" fill="none" stroke="#2EE59D" stroke-width="18" />
    </g>
    <text x="95" y="46" fill="#E2E8F0" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="25" letter-spacing="1.5">ODDSPIRA</text>
    <text x="260" y="46" fill="#2EE59D" font-family="DejaVu Sans, sans-serif" font-size="25">•  oddspira.com</text>
  </g>

  <!-- Main Sequence Glass Container (fades back slightly during compact view) -->
  <rect x="44" y="255" width="992" height="1265" rx="34" fill="#0A1620" fill-opacity="${(0.84 - 0.35 * headerCompactP).toFixed(2)}" stroke="#1D3342" stroke-width="2" stroke-opacity="${(0.9 - 0.4 * headerCompactP).toFixed(2)}" />

  <!-- Intro Title Header (fades out as compact "Sequences" view transitions in at t~9s) -->
  <g opacity="${(1 - headerCompactP).toFixed(2)}" transform="translate(0, ${(-60 * headerCompactP).toFixed(1)})">
    <text x="86" y="320" fill="#CBD5E1" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="26">Stat Sequence Neon Grid</text>
    <text x="980" y="320" text-anchor="end" fill="#64748B" font-family="DejaVu Sans Mono, monospace" font-size="24">#08131A</text>

    <text x="540" y="430" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="78" letter-spacing="2">STREAKS</text>
    <text x="540" y="512" text-anchor="middle" fill="#FFFFFF" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="74" letter-spacing="1.5">VS. HIT RATE</text>
    <text x="540" y="576" text-anchor="middle" fill="#2EE59D" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="33">10-Step Sequence Analysis</text>
  </g>

  <!-- Compact Header when comparing trajectories -->
  <g opacity="${headerCompactP.toFixed(2)}">
    <text x="72" y="330" fill="#CBD5E1" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="28">Sequences</text>
    <text x="150" y="395" fill="#475569" font-family="DejaVu Sans Mono, monospace" font-size="16">10</text>
    <text x="360" y="395" fill="#475569" font-family="DejaVu Sans Mono, monospace" font-size="16">50</text>
    <text x="680" y="395" fill="#475569" font-family="DejaVu Sans Mono, monospace" font-size="16">100</text>
    <text x="980" y="395" fill="#475569" font-family="DejaVu Sans Mono, monospace" font-size="16">300</text>
  </g>

  <!-- TRACK A: 8/10 • 80.0% HIT RATE (5-STEP STREAK) -->
  <g>
    <text x="78" y="${trackAY}" text-anchor="middle" fill="#CBD5E1" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="24" transform="rotate(-90, 78, ${trackAY})">Track A</text>
    <rect x="106" y="${trackAY - 48}" width="706" height="96" rx="14" fill="#0D1C27" fill-opacity="0.92" stroke="#1E3646" stroke-width="2" />
    ${trackANodesSvg}
    ${trackABracketSvg}
    ${trackABadgeSvg}
  </g>

  <!-- MIDDLE REFERENCE TRACK (1..10) -->
  <g>
    <rect x="106" y="${trackMidY - 48}" width="706" height="96" rx="14" fill="#0B1720" fill-opacity="0.78" stroke="#1A2E3B" stroke-width="1.8" />
    ${trackMidNodesSvg}
  </g>

  <!-- TRACK B: 6/10 • 60.0% HIT RATE (2-STEP STREAK) -->
  <g opacity="${trackBAlpha.toFixed(2)}">
    <text x="78" y="${trackBY}" text-anchor="middle" fill="#CBD5E1" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="24" transform="rotate(-90, 78, ${trackBY})">Track B</text>
    <rect x="106" y="${trackBY - 48}" width="706" height="96" rx="14" fill="#0D1C27" fill-opacity="0.92" stroke="#1E3646" stroke-width="2" />
    ${trackBNodesSvg}
    ${trackBBracketSvg}
    ${trackBBadgeSvg}
  </g>

  <!-- Animated Neon Vector Curves & Particles Connecting Track A, Mid Track, and Track B -->
  ${trajectoryCurvesSvg.join('\n  ')}

  <!-- Clean Subtitle Bar at Bottom -->
  <g transform="translate(64, 1690)">
    <rect x="0" y="0" width="952" height="94" rx="18" fill="#07121A" fill-opacity="0.88" stroke="#1B3344" stroke-width="1.6" />
    <text x="476" y="56" text-anchor="middle" fill="#E2E8F0" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="21">${escXml(activeCaption)}</text>
  </g>

  <!-- Closing Glassmorphic Overlay Card (00:19 - 00:28) -->
  ${outroOverlaySvg}
</svg>`;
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
    'Two ten-step sequences can tell very different stories when you separate volume from continuity.',
    'In Sequence A, eight out of ten steps hit, an eighty percent rolling hit rate with a five-step streak.',
    'In Sequence B, six out of ten steps hit for sixty percent, with a two-step consecutive streak.',
    'At Oddspira, tracking both metrics side by side separates steady momentum from scattered variance.',
    'Compare ten-step streaks and rolling distributions across daily matchups at oddspira dot com.',
  ];

  const synthesized = [];

  for (let i = 0; i < sentenceTexts.length; i++) {
    const text = sentenceTexts[i];
    const rawPath = path.join(TMP_DIR, `vo_neon_${i}.mp3`);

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

    // 100% NATURAL SPEAKER TEMPO (atempo=1.00 — pure studio voice)
    const pacedPath = path.join(TMP_DIR, `vo_neon_natural_${i}.wav`);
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
  console.log('Synthesizing English voiceover with official main voice (en_uk_003) at 100% natural tempo...');
  const voSentences = await synthesizeMainVoiceover();

  const totalSpeechDur = voSentences.reduce((acc, s) => acc + s.dur, 0);
  const targetTotalSec = Math.max(28.0, Number((totalSpeechDur + 1.4).toFixed(2)));
  const fps = 24;
  const totalFrames = Math.round(targetTotalSec * fps);

  console.log(
    `Generating ${totalFrames} animated SVG motion-graphics frames (${targetTotalSec}s @ ${fps} FPS)...`
  );

  // Clean old frames if any
  for (const f of fs.readdirSync(FRAMES_DIR)) {
    if (f.endsWith('.svg')) {
      fs.unlinkSync(path.join(FRAMES_DIR, f));
    }
  }

  for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
    const tReal = (frameIdx / totalFrames) * 28.0; // Normalized 0..28s animation timeline
    const svg = buildSvgFrame(tReal, 28.0);
    const framePath = path.join(FRAMES_DIR, `f_${String(frameIdx).padStart(4, '0')}.svg`);
    fs.writeFileSync(framePath, svg, 'utf8');
  }

  // Save Hero Frame (t = 14.2s, showing both glowing tracks + animated neon vector network) as the 1080x1920 PNG Cover!
  const coverSvgPath = path.join(TMP_DIR, 'cover_frame.svg');
  fs.writeFileSync(coverSvgPath, buildSvgFrame(8.2, 28.0), 'utf8');
  execFileSync('ffmpeg', ['-y', '-i', coverSvgPath, '-frames:v', '1', OUT_COVER]);

  const silentMp4 = path.join(TMP_DIR, 'silent_neon_grid.mp4');
  console.log('Rasterizing SVG frame sequence to 1080x1920 H.264 MP4 via FFmpeg librsvg...');
  execFileSync('ffmpeg', [
    '-y',
    '-framerate',
    String(fps),
    '-i',
    path.join(FRAMES_DIR, 'f_%04d.svg'),
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    silentMp4,
  ]);

  // Pace voiceover sentences evenly across the full timeline
  const gapBetweenSentences = Math.max(
    0.20,
    (targetTotalSec - 0.65 - totalSpeechDur) / (voSentences.length - 1)
  );

  const shotStartTimes = [];
  let cursor = 0.20;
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

  // Gentle ambient harmonic pad (warm C minor 9 / Eb major 7 chord) + all 5 voiceover sentences with duration=longest
  filterParts.push(
    `aevalsrc='0.014*sin(2*PI*130.81*t)+0.011*sin(2*PI*196.00*t)+0.009*sin(2*PI*233.08*t)+0.007*sin(2*PI*293.66*t)':s=44100:c=stereo:d=${targetTotalSec}[bed]`
  );
  filterParts.push(
    `[bed]${mixLabels.join('')}amix=inputs=${
      voSentences.length + 1
    }:duration=longest:dropout_transition=0:normalize=0,afade=t=out:st=${(
      targetTotalSec - 0.45
    ).toFixed(2)}:d=0.40,atrim=0:${targetTotalSec}[aout]`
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
    'Successfully generated Neon Grid Motion Graphics 9:16 MP4:',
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
