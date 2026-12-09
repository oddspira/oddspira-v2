import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const WORKSPACE = process.cwd();
const SRC_VID = path.join(
  WORKSPACE,
  'public/assets/aistudio/gemini_generated_video_0754a81a_08e6a755.mp4'
);
const LOGO_SVG = path.join(WORKSPACE, 'public/oddspira-logo.svg');
const OUT_MP4 = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds.mp4');
const OUT_COVER = path.join(WORKSPACE, 'public/oddspira-28s-numbers-behind-the-odds-cover.png');
const TMP_DIR = '/tmp/oddspira_logo_overlay';

fs.mkdirSync(TMP_DIR, { recursive: true });
fs.mkdirSync(path.join(WORKSPACE, 'public'), { recursive: true });

function main() {
  const cleanSvgPath = path.join(TMP_DIR, 'oddspira_logo_transparent.svg');
  const logoPngPath = path.join(TMP_DIR, 'oddspira_logo_400.png');

  const rawSvg = fs.readFileSync(LOGO_SVG, 'utf8');
  const transparentSvg = rawSvg.replace(
    /<rect x="0" y="0" width="64" height="64"[^>]*\/>/,
    ''
  );
  fs.writeFileSync(cleanSvgPath, transparentSvg, 'utf8');

  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-i',
    cleanSvgPath,
    '-vf',
    'scale=400:400:flags=lanczos',
    '-frames:v',
    '1',
    logoPngPath,
  ]);

  const filterComplex = [
    `[0:v]scale=720:1280:flags=lanczos,` +
      `drawbox=x=212:y=62:w=30:h=30:color=#0B1821@1.0:t=fill[v_base]`,
    `[1:v]scale=34:34:flags=lanczos[logo_top]`,
    `[1:v]scale=220:220:flags=lanczos[logo_center]`,
    `[v_base][logo_top]overlay=210:60[v_top]`,
    `[v_top][logo_center]overlay=250:366:enable='between(t,7.96,10.04)+between(t,16.46,30.10)'[vout]`,
  ].join(';');

  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-i',
    SRC_VID,
    '-i',
    logoPngPath,
    '-filter_complex',
    filterComplex,
    '-map',
    '[vout]',
    '-map',
    '0:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'copy',
    '-movflags',
    '+faststart',
    OUT_MP4,
  ]);

  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-ss',
    '20.0',
    '-i',
    OUT_MP4,
    '-vf',
    'scale=1080:1920:flags=lanczos',
    '-frames:v',
    '1',
    OUT_COVER,
  ]);

  const stat = fs.statSync(OUT_MP4);
  console.log('Successfully generated logo-replaced video:', OUT_MP4, 'Size:', stat.size, 'bytes');
}

main();
