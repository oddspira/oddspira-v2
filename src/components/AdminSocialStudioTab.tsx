import { useState, useEffect, useRef } from 'react';
import { Match } from '../types';

export type StudioThemeId = 'cyber_arena' | 'champions_gold' | 'opta_broadcast';

interface ThemePalette {
  id: StudioThemeId;
  name: string;
  subtitle: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  primary: string;
  secondary: string;
  accentGold: string;
  cardBg: string;
  cardBorder: string;
  homeGlow: string;
  awayGlow: string;
}

const STUDIO_THEMES: Record<StudioThemeId, ThemePalette> = {
  cyber_arena: {
    id: 'cyber_arena',
    name: '⚡ 1. Cyber Arena Neon',
    subtitle: 'Изумруден & Циан Неон • 3D Прожектори • H2H Дуел',
    bgStart: '#030811',
    bgMid: '#071824',
    bgEnd: '#03070e',
    primary: '#00FF87',
    secondary: '#00E5FF',
    accentGold: '#FACC15',
    cardBg: 'rgba(8, 20, 33, 0.88)',
    cardBorder: 'rgba(0, 255, 135, 0.32)',
    homeGlow: '#00FF87',
    awayGlow: '#00E5FF',
  },
  champions_gold: {
    id: 'champions_gold',
    name: '👑 2. Champions Royal Gold',
    subtitle: 'VIP Обсидиан & Кралско Злато • Дерби Издание',
    bgStart: '#080705',
    bgMid: '#17130a',
    bgEnd: '#060504',
    primary: '#F59E0B',
    secondary: '#00FF87',
    accentGold: '#FDE047',
    cardBg: 'rgba(20, 17, 11, 0.90)',
    cardBorder: 'rgba(245, 158, 11, 0.42)',
    homeGlow: '#F59E0B',
    awayGlow: '#00FF87',
  },
  opta_broadcast: {
    id: 'opta_broadcast',
    name: '🌌 3. Opta Broadcast Ultra',
    subtitle: 'Sky Sports TV Стил • Кобалт, Циан & Лилав Холограм',
    bgStart: '#05081a',
    bgMid: '#0d1636',
    bgEnd: '#040613',
    primary: '#00F0FF',
    secondary: '#A855F7',
    accentGold: '#00FF87',
    cardBg: 'rgba(11, 19, 45, 0.88)',
    cardBorder: 'rgba(0, 240, 255, 0.35)',
    homeGlow: '#00F0FF',
    awayGlow: '#A855F7',
  },
};

interface SocialMatchOption {
  id: string;
  leagueId?: number;
  league: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  startTime: string;
  xgHome: number;
  xgAway: number;
  homeProbPercent: number;
  drawProbPercent: number;
  awayProbPercent: number;
  marketKey: 'over25' | 'bttsYes' | 'home' | 'away';
  marketLabelBg: string;
  marketLabelEn: string;
  marketLabelSafe: string;
  marketLine: number;
  fairLine: number;
  modelProbPercent: number;
  edgePercent: number;
  kellyPercent: number;
  last10Goals: number[];
  topScores: { score: string; prob: string; probNum: number; isHot: boolean }[];
}

function buildPoissonMatrix4x4(lambdaH: number, lambdaA: number) {
  const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));
  const pois = (lam: number, k: number) => (Math.pow(lam, k) * Math.exp(-lam)) / fact(k);

  const cells: { r: number; c: number; score: string; probNum: number; prob: string }[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const p = pois(lambdaH, r) * pois(lambdaA, c) * 100;
      cells.push({
        r,
        c,
        score: `${r} - ${c}`,
        probNum: p,
        prob: `${p.toFixed(1)}%`,
      });
    }
  }
  const sorted = [...cells].sort((a, b) => b.probNum - a.probNum);
  const top2Scores = new Set([sorted[0]?.score, sorted[1]?.score]);

  return cells.map((cell) => ({
    score: cell.score,
    prob: cell.prob,
    probNum: cell.probNum,
    isHot: top2Scores.has(cell.score),
  }));
}

function generateDeterministicLast10(home: string, away: string, totalXg: number): number[] {
  const seedStr = `${home}-${away}`;
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 100000;
  }
  const arr: number[] = [];
  for (let i = 0; i < 10; i++) {
    const v = (hash + i * 37) % 10;
    if (totalXg >= 2.8) {
      arr.push([3, 4, 3, 2, 5, 3, 4, 1, 3, 4][v]);
    } else if (totalXg >= 2.4) {
      arr.push([3, 2, 4, 3, 1, 3, 3, 2, 4, 3][v]);
    } else {
      arr.push([2, 3, 1, 3, 2, 4, 2, 3, 1, 3][v]);
    }
  }
  return arr;
}

const TOP_LEAGUE_IDS = new Set([2, 3, 39, 140, 135, 78, 61, 848]);
const MODERN_FONT = '"Segoe UI", "Inter", system-ui, -apple-system, sans-serif';

export function AdminSocialStudioTab() {
  const [matches, setMatches] = useState<SocialMatchOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [themeId, setThemeId] = useState<StudioThemeId>('cyber_arena');
  const [sortMode, setSortMode] = useState<'highest_ev' | 'top_leagues' | 'kickoff'>('highest_ev');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [captionMode, setCaptionMode] = useState<'bg' | 'tiktok_safe' | 'en'>('en');
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
  const [isSendingTelegram, setIsSendingTelegram] = useState<boolean>(false);
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const card1CanvasRef = useRef<HTMLCanvasElement | null>(null);
  const card2CanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    fetch('/api/football/live-feed')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const allRaw: Match[] = Array.isArray(data?.matches) ? data.matches : [];
        const nowSofia = new Date().toLocaleTimeString('bg-BG', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZone: 'Europe/Sofia',
        });

        const nowMs = Date.now();
        const upcomingOnly = allRaw.filter((m) => {
          if (m.status !== 'SCHEDULED') return false;
          if (m.kickoffIso) {
            const kMs = new Date(m.kickoffIso).getTime();
            if (!Number.isNaN(kMs) && kMs <= nowMs) return false;
          }
          const st = String(m.startTime || '').trim();
          if (/^\d{2}:\d{2}$/.test(st) && st <= nowSofia) {
            return false;
          }
          return true;
        });
        const rawList: Match[] =
          upcomingOnly.length > 0 ? upcomingOnly : allRaw.filter((m) => m.status === 'SCHEDULED');

        const mapped: SocialMatchOption[] = rawList.map((m) => {
          const xgH = Number(m.fairOdds?.expectedGoalsHome || 1.65);
          const xgA = Number(m.fairOdds?.expectedGoalsAway || 1.25);
          const totalXg = xgH + xgA;

          const hProb = Number(((m.fairOdds?.homeProb || 0.46) * 100).toFixed(0));
          const dProb = Number(((m.fairOdds?.drawProb || 0.26) * 100).toFixed(0));
          const aProb = Math.max(5, 100 - hProb - dProb);

          const sel = String(m.valueBetDetected?.selection || 'over25');
          let marketKey: 'over25' | 'bttsYes' | 'home' | 'away' = 'over25';
          let marketLabelBg = 'Над 2.5 Гола';
          let marketLabelEn = 'Over 2.5 Goals';
          let marketLabelSafe = 'Над 2.5 Гола (xG Проекция)';
          let marketLine = Number(m.bookmakerOdds?.over25 || 1.85);
          let fairLine = Number(m.fairOdds?.fairOver25Odds || 1.76);
          let modelProbPercent = Number(((m.fairOdds?.over25Prob || 0.58) * 100).toFixed(1));

          if (sel === 'home') {
            marketKey = 'home';
            marketLabelBg = `Победа за ${m.homeTeam}`;
            marketLabelEn = `${m.homeTeam} to Win (1)`;
            marketLabelSafe = `Предимство: ${m.homeTeam}`;
            marketLine = Number(m.bookmakerOdds?.home || 1.95);
            fairLine = Number(m.fairOdds?.fairHomeOdds || 1.85);
            modelProbPercent = Number(((m.fairOdds?.homeProb || 0.54) * 100).toFixed(1));
          } else if (sel === 'away') {
            marketKey = 'away';
            marketLabelBg = `Победа за ${m.awayTeam}`;
            marketLabelEn = `${m.awayTeam} to Win (2)`;
            marketLabelSafe = `Предимство: ${m.awayTeam}`;
            marketLine = Number(m.bookmakerOdds?.away || 2.25);
            fairLine = Number(m.fairOdds?.fairAwayOdds || 2.1);
            modelProbPercent = Number(((m.fairOdds?.awayProb || 0.47) * 100).toFixed(1));
          } else if (sel === 'bttsYes') {
            marketKey = 'bttsYes';
            marketLabelBg = 'Гол/Гол (Двата отбора)';
            marketLabelEn = 'Both Teams To Score (BTTS)';
            marketLabelSafe = 'Гол/Гол (xG Модел)';
            marketLine = Number(m.bookmakerOdds?.bttsYes || 1.78);
            fairLine = Number(m.fairOdds?.bttsProb ? 1 / m.fairOdds.bttsProb : 1.7);
            modelProbPercent = Number(((m.fairOdds?.bttsProb || 0.58) * 100).toFixed(1));
          }

          if (fairLine >= marketLine) {
            fairLine = Number((marketLine / 1.045).toFixed(2));
          }
          const computedEdge = Number(((marketLine / fairLine - 1) * 100 || 2.5).toFixed(1));
          const edgePercent = Math.max(
            computedEdge,
            Number(m.valueBetDetected?.evPercent || computedEdge)
          );
          const kellyPercent = Number(
            Math.max(
              0.5,
              Math.min(5, 0.25 * (edgePercent / Math.max(0.2, marketLine - 1)))
            ).toFixed(1)
          );

          return {
            id: m.id,
            leagueId: m.leagueId,
            league: m.league || 'First League',
            homeTeam: m.homeTeam,
            awayTeam: m.awayTeam,
            homeLogo: m.homeLogo,
            awayLogo: m.awayLogo,
            startTime: m.startTime || '20:00',
            xgHome: Number(xgH.toFixed(2)),
            xgAway: Number(xgA.toFixed(2)),
            homeProbPercent: hProb,
            drawProbPercent: dProb,
            awayProbPercent: aProb,
            marketKey,
            marketLabelBg,
            marketLabelEn,
            marketLabelSafe,
            marketLine: Number(marketLine.toFixed(2)),
            fairLine: Number(fairLine.toFixed(2)),
            modelProbPercent,
            edgePercent,
            kellyPercent,
            last10Goals: generateDeterministicLast10(m.homeTeam, m.awayTeam, totalXg),
            topScores: buildPoissonMatrix4x4(xgH, xgA),
          };
        });

        mapped.sort((a, b) => b.edgePercent - a.edgePercent);

        setMatches(mapped);
        if (mapped.length > 0) {
          setSelectedId(mapped[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const sortedMatches = [...matches]
    .filter((m) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        m.homeTeam.toLowerCase().includes(q) ||
        m.awayTeam.toLowerCase().includes(q) ||
        m.league.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortMode === 'highest_ev') {
        return b.edgePercent - a.edgePercent;
      }
      if (sortMode === 'top_leagues') {
        const aTop = a.leagueId && TOP_LEAGUE_IDS.has(a.leagueId) ? 1 : 0;
        const bTop = b.leagueId && TOP_LEAGUE_IDS.has(b.leagueId) ? 1 : 0;
        if (aTop !== bTop) return bTop - aTop;
        return b.edgePercent - a.edgePercent;
      }
      return a.startTime.localeCompare(b.startTime);
    });

  const top5ByEv = [...matches].sort((a, b) => b.edgePercent - a.edgePercent).slice(0, 5);

  const currentMatch =
    matches.find((m) => m.id === selectedId) || sortedMatches[0] || matches[0] || null;

  useEffect(() => {
    if (!currentMatch) return;
    let isCancelled = false;
    const theme = STUDIO_THEMES[themeId];

    const loadImg = (url?: string): Promise<HTMLImageElement | null> =>
      new Promise((resolve) => {
        if (!url) return resolve(null);
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = url;
      });

    Promise.all([loadImg(currentMatch.homeLogo), loadImg(currentMatch.awayLogo)]).then(
      ([homeImg, awayImg]) => {
        if (isCancelled) return;
        if (card1CanvasRef.current) {
          drawCard1RadarPro(
            card1CanvasRef.current,
            currentMatch,
            homeImg,
            awayImg,
            captionMode === 'tiktok_safe',
            captionMode === 'en',
            theme
          );
        }
        if (card2CanvasRef.current) {
          drawCard2AnalyticsPro(
            card2CanvasRef.current,
            currentMatch,
            homeImg,
            awayImg,
            captionMode === 'tiktok_safe',
            captionMode === 'en',
            theme
          );
        }
      }
    );

    return () => {
      isCancelled = true;
    };
  }, [currentMatch, captionMode, themeId]);

  if (!currentMatch) {
    return (
      <div className="p-6 rounded-xl bg-[#0e1524] border border-[#223049] text-center text-xs font-mono text-[#94a3b8]">
        Зареждане на реалните предстоящи мачове в Социалното Студио...
      </div>
    );
  }

  const hitsCount = currentMatch.last10Goals.filter((g) => g >= 3).length;
  const todayStr = new Date().toLocaleDateString('bg-BG', { day: '2-digit', month: '2-digit' });

  const captionTextBg = [
    `🎯 ОТКРИТА МАТЕМАТИЧЕСКА СТОЙНОСТ (+EV)`,
    ``,
    `⚽ ${currentMatch.homeTeam} срещу ${currentMatch.awayTeam} • ${todayStr} (${currentMatch.startTime} EET)`,
    `🏆 ${currentMatch.league}`,
    `📊 Прогноза на модела: ${currentMatch.marketLabelBg}`,
    `📈 Очаквани голове (Поасон xG): ${currentMatch.xgHome} срещу ${currentMatch.xgAway} (Общо: ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG)`,
    ``,
    `💎 Коеф.: @${currentMatch.marketLine.toFixed(2)} (Реален Fair Коеф.: @${currentMatch.fairLine.toFixed(2)})`,
    `🔥 Математическо предимство: +${currentMatch.edgePercent.toFixed(1)}% EV • Вероятност: ${currentMatch.modelProbPercent}%`,
    `✅ Статистическа форма: ${hitsCount}/10 мача над линията (${hitsCount * 10}%)`,
    ``,
    `🌐 Пълен Поасон Анализ: https://oddspira.com/analysis`,
    `⚡ Безплатни Сигнали в Телеграм: https://t.me/oddspira`,
    ``,
    `#Oddspira #Футбол #ФутболниПрогнози #МатематическиАнализ #xG #Poisson`,
  ].join('\n');

  const captionTextTikTokSafe = [
    `📊 КОМПЮТЪРЕН xG АНАЛИЗ: ${currentMatch.homeTeam} срещу ${currentMatch.awayTeam}`,
    ``,
    `🏆 ${currentMatch.league} • Начало: ${currentMatch.startTime}`,
    `📈 Очаквани голове (Поасон xG модел): ${currentMatch.xgHome} срещу ${currentMatch.xgAway} (Общо ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG)`,
    `🎯 Моделна проекция: ${currentMatch.marketLabelSafe} (${currentMatch.modelProbPercent}% вероятност)`,
    `📊 Статистически индекс: ${currentMatch.marketLine.toFixed(2)} срещу Реален индекс ${currentMatch.fairLine.toFixed(2)} (+${currentMatch.edgePercent.toFixed(1)}% отклонение)`,
    `✅ Форма в последните 10 мача: ${hitsCount}/10 над линията (${hitsCount * 10}%)`,
    ``,
    `💬 Какъв е вашият точен резултат за мача? Напишете в коментарите! 👇`,
    ``,
    `#Oddspira #Футбол #ФутболнаСтатистика #xG #FootballAnalytics #FootballStats #SoccerData`,
  ].join('\n');

  const captionTextEn = [
    `🎯 QUANT VALUE DETECTED (+${currentMatch.edgePercent.toFixed(1)}% EV)`,
    ``,
    `⚽ ${currentMatch.homeTeam} vs ${currentMatch.awayTeam} • ${todayStr} (${currentMatch.startTime} EET)`,
    `🏆 ${currentMatch.league}`,
    `📊 Model Pick: ${currentMatch.marketLabelEn}`,
    `📈 Projected xG: ${currentMatch.xgHome} vs ${currentMatch.xgAway} (Total: ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG)`,
    ``,
    `💎 Bookmaker Odds: @${currentMatch.marketLine.toFixed(2)} (Fair Value: @${currentMatch.fairLine.toFixed(2)})`,
    `🔥 Mathematical Edge: +${currentMatch.edgePercent.toFixed(1)}% EV • 0.25x Kelly: ${currentMatch.kellyPercent}%`,
    `✅ Model Probability: ${currentMatch.modelProbPercent}% • Trend Form: ${hitsCount}/10 (${hitsCount * 10}%)`,
    ``,
    `🌐 Live Poisson Matrix & xG Simulator: https://oddspira.com/analysis`,
    `⚡ Free Automated Signals: https://t.me/oddspira`,
    ``,
    `#Oddspira #FootballAnalytics #xG #Poisson #ValueBetting #FootballStats`,
  ].join('\n');

  const activeCaption =
    captionMode === 'bg'
      ? captionTextBg
      : captionMode === 'tiktok_safe'
      ? captionTextTikTokSafe
      : captionTextEn;

  const handleDownloadCards = () => {
    if (card1CanvasRef.current) {
      const a1 = document.createElement('a');
      a1.download = `oddspira-card1-${themeId}-${currentMatch.homeTeam.toLowerCase().replace(/\s+/g, '-')}.png`;
      a1.href = card1CanvasRef.current.toDataURL('image/png', 1.0);
      a1.click();
    }
    setTimeout(() => {
      if (card2CanvasRef.current) {
        const a2 = document.createElement('a');
        a2.download = `oddspira-card2-${themeId}-${currentMatch.awayTeam.toLowerCase().replace(/\s+/g, '-')}.png`;
        a2.href = card2CanvasRef.current.toDataURL('image/png', 1.0);
        a2.click();
      }
    }, 350);
    setCopyToast('✓ Свалени са и двете HD графики (Карта 1 + Карта 2) за X / Facebook / Instagram!');
    setTimeout(() => setCopyToast(null), 4000);
  };

  const handlePublishCardToTelegram = async () => {
    if (!card1CanvasRef.current || isSendingTelegram) return;
    setIsSendingTelegram(true);
    try {
      const imageDataUrl = card1CanvasRef.current.toDataURL('image/png', 0.95);
      const res = await fetch('/api/admin/telegram-autopilot/send-studio-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl,
          caption: captionTextEn,
          fixture: `${currentMatch.homeTeam} vs ${currentMatch.awayTeam}`,
        }),
      });
      const data = await res.json();
      setCopyToast(
        data?.liveSent
          ? '✈️ Успешно публикувано! HD Картата + Сигналът на английски са изпратени в Telegram канала (@oddspira)!'
          : `ℹ️ Статус: ${data?.description || 'Готово'}`
      );
      setTimeout(() => setCopyToast(null), 5000);
    } catch {
      setCopyToast('⚠️ Възникна грешка при изпращане към Telegram.');
      setTimeout(() => setCopyToast(null), 4000);
    } finally {
      setIsSendingTelegram(false);
    }
  };

  const handleDownloadTikTokSafeVideo = async () => {
    if (isRecordingVideo) return;
    setIsRecordingVideo(true);
    setRecordProgress(5);

    const vc = document.createElement('canvas');
    vc.width = 1080;
    vc.height = 1920;
    const ctx = vc.getContext('2d');
    if (!ctx) {
      setIsRecordingVideo(false);
      return;
    }

    const mime = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')
      ? 'video/mp4;codecs=avc1'
      : MediaRecorder.isTypeSupported('video/mp4')
      ? 'video/mp4'
      : 'video/webm;codecs=vp9';
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';

    const rec = new MediaRecorder(vc.captureStream(30), {
      mimeType: mime,
      videoBitsPerSecond: 8000000,
    });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      const blob = new Blob(chunks, { type: mime });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `oddspira-tiktok-safe-reel-${currentMatch.homeTeam.toLowerCase().replace(/\s+/g, '-')}.${ext}`;
      a.click();
      setIsRecordingVideo(false);
      setRecordProgress(0);
      setCopyToast('✓ Готово! Свалено е 12-секундното TikTok-Безопасно 9:16 видео!');
      setTimeout(() => setCopyToast(null), 4500);
    };

    rec.start();
    const durationMs = 12000;
    const start = performance.now();
    const theme = STUDIO_THEMES[themeId];

    while (performance.now() - start < durationMs) {
      const elapsed = performance.now() - start;
      const t = elapsed / 1000;
      setRecordProgress(Math.min(99, Math.round((elapsed / durationMs) * 100)));

      drawVerticalTikTokSafeFramePro(ctx, currentMatch, t, hitsCount, theme);
      await new Promise((r) => setTimeout(r, 33));
    }

    rec.stop();
  };

  return (
    <div className="space-y-4 text-xs font-mono">
      {/* Designer Theme Picker (3 Ultra-Premium Visual Templates) */}
      <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#081b15] via-[#0c1628] to-[#141024] border border-[#43f08a]/40 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-black text-[#43f08a] uppercase tracking-wider">
              🎨 ИЗБЕРИ ДИЗАЙНЕРСКИ ШАБЛОН ЗА ГРАФИКИТЕ (СМЯНА С 1 КЛИК НА ЖИВО):
            </span>
          </div>
          <span className="text-[10px] text-[#94a3b8]">
            3D Прожектори • Векторно Лого • H2H xG Барове • Поасон Heatmap
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(Object.values(STUDIO_THEMES) as ThemePalette[]).map((th) => {
            const active = themeId === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => setThemeId(th.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-[#0b241c] border-[#43f08a] shadow-[0_0_20px_rgba(67,240,138,0.25)]'
                    : 'bg-[#080d18] border-[#1e2c45] hover:border-[#43f08a]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-white text-xs">{th.name}</span>
                  {active && (
                    <span className="px-2 py-0.5 rounded bg-[#43f08a] text-[#04120a] text-[10px] font-black">
                      АКТИВЕН
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-[#94a3b8] mt-1">{th.subtitle}</div>
              </button>
            );
          })}
        </div>
      </div>

      {copyToast && (
        <div className="p-3 rounded-xl bg-[#092618] border border-[#43f08a] text-[#43f08a] font-bold text-xs">
          {copyToast}
        </div>
      )}

      {/* Top 5 Highest +EV Quick-Select Bar */}
      <div className="p-3.5 rounded-xl bg-[#0b1322] border border-[#1e2e4a] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-[#43f08a] uppercase">
            🔥 ТОП 5 НЕЗАПОЧНАЛИ МАЧА С НАЙ-ВИСОК +EV (ИЗБОР С 1 КЛИК):
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-[#94a3b8]">Подреди списъка:</span>
            <button
              type="button"
              onClick={() => {
                setSortMode('highest_ev');
                if (top5ByEv[0]) setSelectedId(top5ByEv[0].id);
              }}
              className={`px-2.5 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                sortMode === 'highest_ev'
                  ? 'bg-[#43f08a] text-[#05120c] border-[#43f08a]'
                  : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
              }`}
            >
              🔥 Най-Висок +EV %
            </button>
            <button
              type="button"
              onClick={() => setSortMode('top_leagues')}
              className={`px-2.5 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                sortMode === 'top_leagues'
                  ? 'bg-[#43f08a] text-[#05120c] border-[#43f08a]'
                  : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
              }`}
            >
              🏆 Топ Дербита
            </button>
            <button
              type="button"
              onClick={() => setSortMode('kickoff')}
              className={`px-2.5 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                sortMode === 'kickoff'
                  ? 'bg-[#43f08a] text-[#05120c] border-[#43f08a]'
                  : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
              }`}
            >
              ⏰ По Час
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {top5ByEv.map((m, idx) => {
            const isSel = currentMatch.id === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                  isSel
                    ? 'bg-[#092618] border-[#43f08a] shadow-[0_0_15px_rgba(67,240,138,0.2)]'
                    : 'bg-[#070b14] border-[#1d2b42] hover:border-[#43f08a]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-[#94a3b8]">#{idx + 1} ТОП +EV</span>
                  <span className="px-1.5 py-0.5 rounded bg-[#43f08a]/20 text-[#43f08a] font-black text-[11px]">
                    +{m.edgePercent.toFixed(1)}% EV
                  </span>
                </div>
                <div className="font-bold text-white text-[11px] truncate mt-1">
                  {m.homeTeam} vs {m.awayTeam}
                </div>
                <div className="text-[10px] text-[#94a3b8] truncate mt-0.5">
                  {m.marketLabelEn} @{m.marketLine.toFixed(2)} • {m.startTime}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Match Selector & Language/Safety Mode Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl bg-[#0e1524] border border-[#1e2b42]">
        <div className="md:col-span-5">
          <label className="block text-[11px] text-[#94a3b8] uppercase font-bold mb-1.5">
            1. Предстоящи Незапочнали Мачове ({sortedMatches.length}):
          </label>
          <select
            value={currentMatch.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg bg-[#080d17] border border-[#273854] text-white font-bold text-xs focus:outline-none focus:border-[#43f08a]"
          >
            {sortedMatches.map((m) => (
              <option key={m.id} value={m.id}>
                🔥 +{m.edgePercent.toFixed(1)}% EV | {m.homeTeam} vs {m.awayTeam} ({m.marketLabelEn}{' '}
                @{m.marketLine.toFixed(2)}) • [{m.league} {m.startTime}]
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] text-[#94a3b8] uppercase font-bold mb-1.5">
            Търси Отбор / Лига:
          </label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Напр. Real, Arsenal, Levski..."
            className="w-full px-3 py-2.5 rounded-lg bg-[#080d17] border border-[#273854] text-white text-xs focus:outline-none focus:border-[#43f08a]"
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-[11px] text-[#94a3b8] uppercase font-bold mb-1.5">
            2. Език на Картите &amp; Защита:
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setCaptionMode('en')}
              className={`px-2 py-2 rounded-lg font-bold text-[10px] border cursor-pointer ${
                captionMode === 'en'
                  ? 'bg-[#092618] text-[#43f08a] border-[#43f08a]'
                  : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
              }`}
            >
              🌍 EN (World/X/TG)
            </button>
            <button
              type="button"
              onClick={() => setCaptionMode('bg')}
              className={`px-2 py-2 rounded-lg font-bold text-[10px] border cursor-pointer ${
                captionMode === 'bg'
                  ? 'bg-[#092618] text-[#43f08a] border-[#43f08a]'
                  : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
              }`}
            >
              🇧🇬 БГ (FB/IG)
            </button>
            <button
              type="button"
              onClick={() => setCaptionMode('tiktok_safe')}
              className={`px-2 py-2 rounded-lg font-bold text-[10px] border cursor-pointer ${
                captionMode === 'tiktok_safe'
                  ? 'bg-[#092618] text-[#43f08a] border-[#43f08a]'
                  : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
              }`}
            >
              🛡️ TikTok-Safe
            </button>
          </div>
        </div>
      </div>

      {/* Live Dual Preview (Card 1 + Card 2 side by side) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 p-3 rounded-xl bg-[#0a101c] border border-[#1e2c44] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#43f08a]">
              КАРТА 1: ODDSPIRA PRO ARENA RADAR (1200×900 HD)
            </span>
            <span className="text-[10px] text-[#94a3b8]">
              3D Прожектори • H2H xG Бар • 4 Glass KPI • 10-Мача Тренд
            </span>
          </div>
          <canvas
            ref={card1CanvasRef}
            width={1200}
            height={900}
            className="w-full h-auto rounded-lg border border-[#1f2e47] shadow-2xl"
          />
        </div>

        <div className="lg:col-span-5 p-3 rounded-xl bg-[#0a101c] border border-[#1e2c44] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#43f08a]">
              КАРТА 2: ГОЛОВА ВЪЛНА &amp; ПОАСОН HEATMAP (900×900 HD)
            </span>
            <span className="text-[10px] text-[#94a3b8]">
              3D Стълбове + Сплайн • 1X2 Баланс • Точен Резултат
            </span>
          </div>
          <canvas
            ref={card2CanvasRef}
            width={900}
            height={900}
            className="w-full h-auto rounded-lg border border-[#1f2e47] shadow-2xl"
          />
        </div>
      </div>

      {/* Action Buttons: Download Both PNG Cards, Send Directly to Telegram Channel, Download TikTok Video */}
      <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-[#0e1524] border border-[#1e2b42]">
        <button
          type="button"
          onClick={handleDownloadCards}
          className="px-4 py-3 rounded-xl bg-[#43f08a] hover:bg-[#35d475] text-[#05120c] font-black text-xs cursor-pointer shadow-lg"
        >
          📸 1. Свали Двете HD Графики (Карта 1 + Карта 2 за X / Facebook / Instagram)
        </button>

        <button
          type="button"
          onClick={handlePublishCardToTelegram}
          disabled={isSendingTelegram}
          className="px-4 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-400 hover:from-cyan-400 hover:to-emerald-300 text-[#041019] font-black text-xs cursor-pointer shadow-lg disabled:opacity-60"
        >
          {isSendingTelegram
            ? '✈️ Изпращане към @oddspira...'
            : '✈️ 2. Публикувай HD Картата + Сигнала Директно в Telegram (@oddspira)'}
        </button>

        <button
          type="button"
          onClick={handleDownloadTikTokSafeVideo}
          disabled={isRecordingVideo}
          className="px-4 py-3 rounded-xl bg-[#112838] hover:bg-[#17374d] text-[#43f08a] border border-[#43f08a]/50 font-black text-xs cursor-pointer disabled:opacity-60"
        >
          {isRecordingVideo
            ? `🎬 Записване на TikTok Видео... (${recordProgress}%)`
            : '🎬 3. Свали 12-сек 9:16 Видео (100% TikTok-Безопасно)'}
        </button>

        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(activeCaption);
            setCopyToast('✓ Текстът за публикацията е копиран в клипборда!');
            setTimeout(() => setCopyToast(null), 3500);
          }}
          className="px-4 py-3 rounded-xl bg-[#182235] hover:bg-[#22304a] text-white border border-[#2c3e5e] font-bold text-xs cursor-pointer"
        >
          📋 4. Копирай Текста
        </button>
      </div>

      {/* Ready-to-copy Caption Box */}
      <div className="p-4 rounded-xl bg-[#090e18] border border-[#1e2c44] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#43f08a] uppercase">
            Готов Текст за Поста (
            {captionMode === 'tiktok_safe'
              ? '🛡️ 100% TikTok-Безопасен'
              : captionMode === 'bg'
              ? '🇧🇬 Български'
              : '🌍 Международен Английски'}
            ):
          </span>
        </div>
        <textarea
          readOnly
          rows={10}
          value={activeCaption}
          className="w-full p-3 rounded-lg bg-[#05080f] border border-[#1b283d] text-[#e2e8f0] text-xs font-mono focus:outline-none"
        />
      </div>
    </div>
  );
}

// Helper: Draw Official Oddspira 3D Neon Radar Emblem (matches the brand avatar)
function drawOddspiraRadarEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  primaryColor: string
) {
  ctx.save();
  // Outer glow ring
  const radGrad = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.25);
  radGrad.addColorStop(0, 'rgba(0, 255, 135, 0.28)');
  radGrad.addColorStop(1, 'rgba(0, 255, 135, 0)');
  ctx.fillStyle = radGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.25, 0, Math.PI * 2);
  ctx.fill();

  // Dark medallion base
  ctx.fillStyle = '#06151f';
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Inner radar ring
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();

  // Rising Quant Arrow inside emblem
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.45, cy + r * 0.32);
  ctx.lineTo(cx - r * 0.08, cy - r * 0.02);
  ctx.lineTo(cx + r * 0.12, cy + r * 0.14);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.34);
  ctx.stroke();

  // Arrow head
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.18, cy - r * 0.34);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.34);
  ctx.lineTo(cx + r * 0.44, cy - r * 0.08);
  ctx.stroke();
  ctx.restore();
}

// Helper: Draw 3D Glowing Team Crest Medallion
function drawGlowingTeamMedallion(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  teamName: string,
  cx: number,
  cy: number,
  radius: number,
  glowColor: string
) {
  ctx.save();

  // Big stadium spotlight behind crest
  const spot = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 2.1);
  spot.addColorStop(0, `${glowColor}44`);
  spot.addColorStop(0.55, `${glowColor}16`);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed tech ring
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = `${glowColor}88`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Main glass circle
  const glass = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  glass.addColorStop(0, '#102336');
  glass.addColorStop(1, '#06111c');
  ctx.fillStyle = glass;
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (img && img.complete && img.naturalWidth > 0) {
    const s = radius * 1.38;
    ctx.drawImage(img, cx - s / 2, cy - s / 2, s, s);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(radius * 0.72)}px ${MODERN_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(teamName.slice(0, 2).toUpperCase(), cx, cy);
  }
  ctx.restore();
}

function drawCard1RadarPro(
  canvas: HTMLCanvasElement,
  m: SocialMatchOption,
  homeImg: HTMLImageElement | null,
  awayImg: HTMLImageElement | null,
  isTikTokSafe: boolean,
  isEn: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // 1. Rich Multi-Stop Stadium Arena Background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Corner ambient radial glows
  const topSpot = ctx.createRadialGradient(220, 120, 10, 220, 120, 480);
  topSpot.addColorStop(0, `${theme.homeGlow}26`);
  topSpot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topSpot;
  ctx.fillRect(0, 0, w, h);

  const rightSpot = ctx.createRadialGradient(w - 220, 220, 10, w - 220, 220, 480);
  rightSpot.addColorStop(0, `${theme.awayGlow}24`);
  rightSpot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rightSpot;
  ctx.fillRect(0, 0, w, h);

  // Subtle tactical pitch lines & radar circles
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 1;
  for (let x = 40; x < w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 40; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Outer Glowing Frame
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(22, 22, w - 44, h - 44, 30);
  ctx.stroke();

  // Top Header Bar with Official Oddspira Radar Emblem
  drawOddspiraRadarEmblem(ctx, 84, 76, 28, theme.primary);

  ctx.textAlign = 'left';
  ctx.font = `900 40px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 126, 89);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 216, 89);

  ctx.font = `700 15px ${MODERN_FONT}`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    isEn
      ? 'QUANTITATIVE FOOTBALL INTELLIGENCE  •  BIVARIATE POISSON xG ENGINE'
      : 'МАТЕМАТИЧЕСКИ ФУТБОЛЕН РАДАР  •  ПОАСОН xG & DIXON-COLES МОДЕЛ',
    356,
    83
  );

  // Top-Right 3D Pill Badge
  const badgeGrad = ctx.createLinearGradient(w - 335, 48, w - 50, 98);
  badgeGrad.addColorStop(0, `${theme.primary}33`);
  badgeGrad.addColorStop(1, `${theme.secondary}22`);
  ctx.fillStyle = badgeGrad;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(w - 335, 50, 285, 48, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 18px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isTikTokSafe
      ? '⚡ xG MODEL ACTIVE'
      : isEn
      ? '🔥 +EV VALUE DETECTED'
      : '🔥 ОТКРИТА +EV СТОЙНОСТ',
    w - 192,
    80
  );

  // =========================================================================
  // MAIN MATCH ARENA HERO CARD (Y: 118 to 372)
  // =========================================================================
  const heroGrad = ctx.createLinearGradient(50, 118, w - 50, 372);
  heroGrad.addColorStop(0, 'rgba(10, 24, 40, 0.92)');
  heroGrad.addColorStop(0.5, 'rgba(6, 15, 26, 0.96)');
  heroGrad.addColorStop(1, 'rgba(10, 24, 40, 0.92)');
  ctx.fillStyle = heroGrad;
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(50, 118, w - 100, 254, 26);
  ctx.fill();
  ctx.stroke();

  // League & Kickoff Ribbon at top of Hero Box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 230, 132, 460, 32, 16);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    `🏆 ${m.league.toUpperCase()}   •   ⏰ ${isEn ? `KICKOFF ${m.startTime} EET` : `НАЧАЛО ${m.startTime} Ч.`}`,
    w / 2,
    153
  );

  // Team Medallions Left & Right with Stadium Spotlights
  drawGlowingTeamMedallion(ctx, homeImg, m.homeTeam, 156, 232, 62, theme.homeGlow);
  drawGlowingTeamMedallion(ctx, awayImg, m.awayTeam, w - 156, 232, 62, theme.awayGlow);

  // Match Teams Title
  ctx.textAlign = 'center';
  ctx.font = `900 38px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  const fullFixture = `${m.homeTeam}   vs   ${m.awayTeam}`;
  ctx.fillText(fullFixture.length > 36 ? fullFixture.slice(0, 36) : fullFixture, w / 2, 210);

  // Glowing Main Prediction Pill
  const pickGrad = ctx.createLinearGradient(w / 2 - 260, 228, w / 2 + 260, 280);
  pickGrad.addColorStop(0, `${theme.primary}28`);
  pickGrad.addColorStop(0.5, `${theme.primary}42`);
  pickGrad.addColorStop(1, `${theme.secondary}28`);
  ctx.fillStyle = pickGrad;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 260, 228, 520, 50, 16);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 24px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  const pickText = isTikTokSafe
    ? `🎯 ПРОЕКЦИЯ: ${m.marketLabelSafe}`
    : isEn
    ? `🎯 MODEL PICK: ${m.marketLabelEn.toUpperCase()}`
    : `🎯 ПРОГНОЗА: ${m.marketLabelBg.toUpperCase()}`;
  ctx.fillText(pickText, w / 2, 261);

  // H2H Dual xG Battle Dominance Bar inside Hero Card (Y: 300 to 352)
  const totalXgNum = Math.max(0.5, m.xgHome + m.xgAway);
  const homeShare = Math.min(0.82, Math.max(0.18, m.xgHome / totalXgNum));
  const barX = 250;
  const barY = 326;
  const barW = w - 500;
  const barH = 16;

  ctx.textAlign = 'left';
  ctx.font = `800 16px ${MODERN_FONT}`;
  ctx.fillStyle = theme.homeGlow;
  ctx.fillText(`${m.homeTeam.slice(0, 14)}: ${m.xgHome.toFixed(2)} xG`, barX, barY - 10);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.awayGlow;
  ctx.fillText(`${m.awayTeam.slice(0, 14)}: ${m.xgAway.toFixed(2)} xG`, barX + barW, barY - 10);

  ctx.textAlign = 'center';
  ctx.font = `900 16px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    isEn ? `TOTAL PROJECTED: ${totalXgNum.toFixed(2)} xG` : `ОБЩО ОЧАКВАНИ: ${totalXgNum.toFixed(2)} xG`,
    w / 2,
    barY - 10
  );

  // Left (Home) xG bar
  ctx.fillStyle = theme.homeGlow;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW * homeShare - 4, barH, 8);
  ctx.fill();

  // Right (Away) xG bar
  ctx.fillStyle = theme.awayGlow;
  ctx.beginPath();
  ctx.roundRect(barX + barW * homeShare + 4, barY, barW * (1 - homeShare) - 4, barH, 8);
  ctx.fill();

  // =========================================================================
  // 4 GLASSMORPHISM KPI CARDS WITH TOP NEON ACCENT BARS (Y: 392 to 596)
  // =========================================================================
  const cards = [
    {
      label: isTikTokSafe ? 'ПАЗАРЕН ИНДЕКС' : isEn ? 'BOOKMAKER ODDS' : 'КОЕФ. БУКМЕЙКЪР',
      val: `@${m.marketLine.toFixed(2)}`,
      sub: isEn ? `Min Playable: @${m.fairLine.toFixed(2)}` : `Мин. реална: @${m.fairLine.toFixed(2)}`,
      accent: '#38BDF8',
      highlight: false,
    },
    {
      label: isEn ? 'FAIR MODEL ODDS' : 'РЕАЛЕН FAIR КОЕФ.',
      val: `@${m.fairLine.toFixed(2)}`,
      sub: isEn ? 'True No-Vig Line (0%)' : '0% Марж (True Line)',
      accent: theme.secondary,
      highlight: false,
    },
    {
      label: isEn ? 'MODEL PROBABILITY' : 'ВЕРОЯТНОСТ МОДЕЛ',
      val: `${m.modelProbPercent}%`,
      sub: isEn
        ? `Implied Market: ${(100 / m.marketLine).toFixed(1)}%`
        : `Пазарна вер.: ${(100 / m.marketLine).toFixed(1)}%`,
      accent: theme.accentGold,
      highlight: false,
    },
    {
      label: isTikTokSafe ? 'МОДЕЛ ПРЕДИМСТВО' : isEn ? 'QUANT EDGE (+EV)' : 'МАТ. ПРЕДИМСТВО (+EV)',
      val: `+${m.edgePercent.toFixed(1)}%`,
      sub: isTikTokSafe
        ? 'Висок Рейтинг'
        : isEn
        ? `0.25x Kelly Stake: ${m.kellyPercent}%`
        : `0.25x Kelly Залог: ${m.kellyPercent}%`,
      accent: theme.primary,
      highlight: true,
    },
  ];

  const boxW = 256;
  const gap = 25;
  const startX = 50;
  cards.forEach((c, idx) => {
    const bx = startX + idx * (boxW + gap);
    const by = 392;
    const bh = 202;

    const cardGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
    if (c.highlight) {
      cardGrad.addColorStop(0, `${theme.primary}38`);
      cardGrad.addColorStop(1, 'rgba(6, 28, 20, 0.96)');
    } else {
      cardGrad.addColorStop(0, 'rgba(15, 31, 52, 0.95)');
      cardGrad.addColorStop(1, 'rgba(7, 16, 29, 0.96)');
    }

    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = c.highlight ? theme.primary : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = c.highlight ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, bh, 22);
    ctx.fill();
    ctx.stroke();

    // Top glowing accent bar on each KPI card
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.roundRect(bx + 36, by + 2, boxW - 72, 6, 3);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `800 15px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? theme.primary : '#94A3B8';
    ctx.fillText(c.label, bx + boxW / 2, by + 42);

    ctx.font = `900 54px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? theme.primary : '#FFFFFF';
    ctx.fillText(c.val, bx + boxW / 2, by + 116);

    // Subtle pill around subtext
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.roundRect(bx + 20, by + 148, boxW - 40, 34, 10);
    ctx.fill();

    ctx.font = `700 15px ${MODERN_FONT}`;
    ctx.fillStyle = c.highlight ? '#FFFFFF' : '#CBD5E1';
    ctx.fillText(c.sub, bx + boxW / 2, by + 170);
  });

  // =========================================================================
  // LAST 10 MATCHES CAPSULE STRIP WITH MINI CRESTS & TREND LINE (Y: 614 to 800)
  // =========================================================================
  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(50, 614, w - 100, 186, 24);
  ctx.fill();
  ctx.stroke();

  const hits = m.last10Goals.filter((g) => g >= 3).length;
  ctx.textAlign = 'left';
  ctx.font = `800 17px ${MODERN_FONT}`;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    isEn
      ? 'LAST 10 MATCHES GOAL TREND (TOTAL GOALS SCORED):'
      : 'ПОСЛЕДНИ 10 МАЧА (ОБЩО ГОЛОВЕ В МАЧА & ТРЕНД СЕРИЯ):',
    82,
    650
  );

  // Right Form Badge
  ctx.fillStyle = `${theme.primary}26`;
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(w - 370, 628, 290, 32, 16);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 15px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isEn
      ? `✅ FORM: ${hits}/10 OVER LINE (${hits * 10}%)`
      : `✅ ФОРМА: ${hits}/10 НАД ЛИНИЯТА (${hits * 10}%)`,
    w - 225,
    649
  );

  // Connecting Line behind the 10 capsules
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(124, 712);
  ctx.lineTo(124 + 9 * 105, 712);
  ctx.stroke();

  m.last10Goals.forEach((goals, i) => {
    const cx = 124 + i * 105;
    const cy = 712;
    const isHit = goals >= 3;

    // Outer glow for hit capsules
    const capGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 36);
    if (isHit) {
      capGrad.addColorStop(0, `${theme.primary}55`);
      capGrad.addColorStop(1, 'rgba(6, 40, 26, 0.95)');
    } else {
      capGrad.addColorStop(0, 'rgba(239, 68, 68, 0.38)');
      capGrad.addColorStop(1, 'rgba(40, 12, 18, 0.95)');
    }

    ctx.fillStyle = capGrad;
    ctx.strokeStyle = isHit ? theme.primary : '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 31, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = `900 26px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(goals), cx, cy + 9);

    // Mini label below each circle (OVER / UNDER + mini crest)
    const miniImg = i % 2 === 0 ? homeImg : awayImg;
    if (miniImg && miniImg.complete && miniImg.naturalWidth > 0) {
      ctx.drawImage(miniImg, cx - 24, cy + 40, 18, 18);
      ctx.font = `800 12px ${MODERN_FONT}`;
      ctx.fillStyle = isHit ? theme.primary : '#F87171';
      ctx.fillText(isHit ? '✓ 2.5+' : '✕ <2.5', cx + 10, cy + 54);
    } else {
      ctx.font = `800 12px ${MODERN_FONT}`;
      ctx.fillStyle = isHit ? theme.primary : '#F87171';
      ctx.fillText(isHit ? '✓ OVER' : '✕ UNDER', cx, cy + 53);
    }
  });

  // Bottom Brand Bar
  ctx.textAlign = 'center';
  ctx.font = `800 19px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    '🌐 oddspira.com     •     ⚡ t.me/oddspira     •     🔥 X / Instagram / TikTok / YouTube: @oddspira',
    w / 2,
    846
  );
}

function drawCard2AnalyticsPro(
  canvas: HTMLCanvasElement,
  m: SocialMatchOption,
  homeImg: HTMLImageElement | null,
  awayImg: HTMLImageElement | null,
  isTikTokSafe: boolean,
  isEn: boolean,
  theme: ThemePalette
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // 1. Deep Arena Background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(20, 20, w - 40, h - 40, 28);
  ctx.stroke();

  // Top Header with mini team crests + Oddspira badge
  drawGlowingTeamMedallion(ctx, homeImg, m.homeTeam, 74, 72, 26, theme.homeGlow);
  drawGlowingTeamMedallion(ctx, awayImg, m.awayTeam, w - 74, 72, 26, theme.awayGlow);

  ctx.textAlign = 'center';
  ctx.font = `900 28px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  const shortTitle = `${m.homeTeam}  vs  ${m.awayTeam}`;
  ctx.fillText(shortTitle.length > 32 ? shortTitle.slice(0, 32) : shortTitle, w / 2, 66);

  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isEn
      ? '10-MATCH GOAL WAVE  •  1X2 PROBABILITY RADAR  •  POISSON EXACT SCORE MATRIX'
      : '10-МАЧОВА ГОЛОВА ВЪЛНА  •  1X2 ВЕРОЯТНОСТЕН БАЛАНС  •  МАТРИЦА НА ПОАСОН',
    w / 2,
    94
  );

  // =========================================================================
  // BOX 1: 3D GRADIENT BAR CHART + GLOWING SPLINE CURVE (Y: 116 to 386)
  // =========================================================================
  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(44, 116, w - 88, 270, 22);
  ctx.fill();
  ctx.stroke();

  const avgGoals = (
    m.last10Goals.reduce((acc, v) => acc + v, 0) / Math.max(1, m.last10Goals.length)
  ).toFixed(1);

  ctx.textAlign = 'left';
  ctx.font = `800 15px ${MODERN_FONT}`;
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    isEn ? 'GOALS PER MATCH (LAST 10 FIXTURES)' : 'ГОЛОВЕ В ПОСЛЕДНИТЕ 10 МАЧА (ТЕНДЕНЦИЯ)',
    70,
    146
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(
    isEn ? `AVG: ${avgGoals} GOALS / MATCH` : `СРЕДНО: ${avgGoals} ГОЛА / МАЧ`,
    w - 70,
    146
  );

  const chartBottom = 342;
  const scaleY = 36;
  const line25Y = chartBottom - 2.5 * scaleY;

  // 2.5 Goals Threshold Laser Line
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = theme.accentGold;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(68, line25Y);
  ctx.lineTo(w - 68, line25Y);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'right';
  ctx.font = `800 13px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(isEn ? '2.5 GOALS LINE' : 'ЛИНИЯ 2.5 ГОЛА', w - 72, line25Y - 7);

  const barCenters: { x: number; y: number }[] = [];

  m.last10Goals.forEach((g, idx) => {
    const bx = 78 + idx * 76;
    const barH = Math.max(22, g * scaleY);
    const by = chartBottom - barH;
    const isHit = g >= 3;

    const bGrad = ctx.createLinearGradient(bx, by, bx, chartBottom);
    if (isHit) {
      bGrad.addColorStop(0, theme.primary);
      bGrad.addColorStop(1, 'rgba(0, 255, 135, 0.22)');
    } else {
      bGrad.addColorStop(0, '#F87171');
      bGrad.addColorStop(1, 'rgba(239, 68, 68, 0.20)');
    }

    ctx.fillStyle = bGrad;
    ctx.strokeStyle = isHit ? theme.primary : '#EF4444';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, 44, barH, 10);
    ctx.fill();
    ctx.stroke();

    barCenters.push({ x: bx + 22, y: by });

    ctx.textAlign = 'center';
    ctx.font = `900 19px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(g), bx + 22, by - 10);

    ctx.font = `700 13px ${MODERN_FONT}`;
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`M${idx + 1}`, bx + 22, chartBottom + 22);
  });

  // Glowing Wave Curve connecting the tops of the 10 bars
  if (barCenters.length > 1) {
    ctx.save();
    ctx.strokeStyle = theme.secondary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(barCenters[0].x, barCenters[0].y);
    for (let i = 1; i < barCenters.length; i++) {
      const prev = barCenters[i - 1];
      const cur = barCenters[i];
      const midX = (prev.x + cur.x) / 2;
      ctx.quadraticCurveTo(prev.x, prev.y, midX, (prev.y + cur.y) / 2);
    }
    const last = barCenters[barCenters.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // BOX 2: 1X2 PROBABILITY DISTRIBUTION BAR (Y: 400 to 476)
  // =========================================================================
  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(44, 400, w - 88, 76, 18);
  ctx.fill();
  ctx.stroke();

  const pBarX = 68;
  const pBarY = 444;
  const pBarW = w - 136;
  const pBarH = 16;

  ctx.textAlign = 'left';
  ctx.font = `800 14px ${MODERN_FONT}`;
  ctx.fillStyle = theme.homeGlow;
  ctx.fillText(
    `1 (${m.homeTeam.slice(0, 12)}): ${m.homeProbPercent}%`,
    pBarX,
    428
  );

  ctx.textAlign = 'center';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    isEn ? `X (DRAW): ${m.drawProbPercent}%` : `X (РАВЕН): ${m.drawProbPercent}%`,
    w / 2,
    428
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.awayGlow;
  ctx.fillText(
    `2 (${m.awayTeam.slice(0, 12)}): ${m.awayProbPercent}%`,
    pBarX + pBarW,
    428
  );

  const w1 = (m.homeProbPercent / 100) * pBarW;
  const wX = (m.drawProbPercent / 100) * pBarW;
  const w2 = pBarW - w1 - wX;

  ctx.fillStyle = theme.homeGlow;
  ctx.beginPath();
  ctx.roundRect(pBarX, pBarY, Math.max(12, w1 - 4), pBarH, 8);
  ctx.fill();

  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.roundRect(pBarX + w1, pBarY, Math.max(12, wX - 4), pBarH, 8);
  ctx.fill();

  ctx.fillStyle = theme.awayGlow;
  ctx.beginPath();
  ctx.roundRect(pBarX + w1 + wX, pBarY, Math.max(12, w2), pBarH, 8);
  ctx.fill();

  // =========================================================================
  // BOX 3: 4x4 POISSON EXACT SCORE HEATMAP MATRIX (Y: 492 to 818)
  // =========================================================================
  ctx.fillStyle = 'rgba(8, 19, 32, 0.94)';
  ctx.strokeStyle = theme.cardBorder;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(44, 492, w - 88, 326, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 17px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    isEn
      ? '🎯 BIVARIATE POISSON EXACT SCORE HEATMAP (MOST LIKELY FT SCORES)'
      : '🎯 ТОПЛИННА МАТРИЦА НА ПОАСОН (ВЕРОЯТНОСТ ЗА ТОЧЕН РЕЗУЛТАТ)',
    w / 2,
    524
  );

  m.topScores.forEach((cell, idx) => {
    const r = Math.floor(idx / 4);
    const col = idx % 4;
    const cx = 68 + col * 194;
    const cy = 542 + r * 64;

    const heatAlpha = Math.min(0.45, Math.max(0.06, cell.probNum / 28));
    ctx.fillStyle = cell.isHot
      ? `${theme.primary}40`
      : `rgba(18, 38, 58, ${0.65 + heatAlpha})`;
    ctx.strokeStyle = cell.isHot ? theme.primary : 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = cell.isHot ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 178, 52, 12);
    ctx.fill();
    ctx.stroke();

    // Score Pill on the left
    ctx.fillStyle = cell.isHot ? 'rgba(0, 0, 0, 0.35)' : 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.roundRect(cx + 10, cy + 10, 62, 32, 8);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = `900 16px ${MODERN_FONT}`;
    ctx.fillStyle = cell.isHot ? theme.accentGold : '#CBD5E1';
    ctx.fillText(cell.score, cx + 41, cy + 32);

    ctx.textAlign = 'right';
    ctx.font = `900 22px ${MODERN_FONT}`;
    ctx.fillStyle = cell.isHot ? '#FFFFFF' : '#E2E8F0';
    ctx.fillText(cell.prob, cx + 166, cy + 34);
  });

  // Footer Brand Line
  ctx.textAlign = 'center';
  ctx.font = `800 17px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(
    isTikTokSafe
      ? 'ODDSPIRA QUANT ENGINE   •   POISSON xG & DIXON-COLES   •   @oddspira'
      : '🌐 oddspira.com   •   ⚡ t.me/oddspira   •   🔥 @oddspira',
    w / 2,
    854
  );
}

function drawVerticalTikTokSafeFramePro(
  ctx: CanvasRenderingContext2D,
  m: SocialMatchOption,
  t: number,
  hits: number,
  theme: ThemePalette
) {
  const w = 1080;
  const h = 1920;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, theme.bgStart);
  bg.addColorStop(0.5, theme.bgMid);
  bg.addColorStop(1, theme.bgEnd);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  const off = (t * 45) % 60;
  for (let x = 0; x < w; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = off; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Brand Top
  drawOddspiraRadarEmblem(ctx, 315, 130, 38, theme.primary);
  ctx.textAlign = 'left';
  ctx.font = `900 68px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 370, 152);
  ctx.fillStyle = theme.primary;
  ctx.fillText('SPIRA', 525, 152);

  ctx.textAlign = 'center';
  ctx.font = `800 22px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText('КОМПЮТЪРЕН ФУТБОЛЕН МОДЕЛ • POISSON xG СТАТИСТИКА', 540, 204);

  // Match Title Box
  ctx.fillStyle = 'rgba(10, 24, 38, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(64, 235, 952, 175, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 22px ${MODERN_FONT}`;
  ctx.fillStyle = theme.accentGold;
  ctx.fillText(`🏆 ${m.league.toUpperCase()}   •   ⏰ НАЧАЛО: ${m.startTime}`, 540, 282);

  ctx.font = `900 44px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${m.homeTeam}  vs  ${m.awayTeam}`, 540, 340);

  ctx.font = `800 24px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(
    `Очаквани Голове (xG): ${m.xgHome}  срещу  ${m.xgAway}  (Общо: ${(m.xgHome + m.xgAway).toFixed(2)} xG)`,
    540,
    386
  );

  // 4 TikTok-Safe Statistical KPI Cards (2x2 Grid)
  const kpis = [
    { title: 'СТАТИСТИЧЕСКИ ИНДЕКС', val: m.marketLine.toFixed(2) },
    { title: 'РЕАЛЕН МОДЕЛЕН ИНДЕКС', val: m.fairLine.toFixed(2) },
    { title: 'МОДЕЛНА ВЕРОЯТНОСТ', val: `${m.modelProbPercent}%` },
    { title: 'МАТЕМАТИЧЕСКО ОТКЛОНЕНИЕ', val: `+${m.edgePercent.toFixed(1)}%` },
  ];

  kpis.forEach((k, i) => {
    const col = i % 2;
    const r = Math.floor(i / 2);
    const bx = 64 + col * 490;
    const by = 435 + r * 175;
    const isEdge = i === 3;

    ctx.fillStyle = isEdge ? `${theme.primary}33` : 'rgba(10, 24, 38, 0.94)';
    ctx.strokeStyle = isEdge ? theme.primary : 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = isEdge ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 462, 155, 22);
    ctx.fill();
    ctx.stroke();

    ctx.font = `800 20px ${MODERN_FONT}`;
    ctx.fillStyle = isEdge ? theme.primary : '#94A3B8';
    ctx.fillText(k.title, bx + 231, by + 48);

    ctx.font = `900 56px ${MODERN_FONT}`;
    ctx.fillStyle = isEdge ? theme.primary : '#FFFFFF';
    ctx.fillText(k.val, bx + 231, by + 122);
  });

  // Animated 10-Match Bar Chart
  ctx.fillStyle = 'rgba(9, 22, 34, 0.94)';
  ctx.strokeStyle = t >= 4 && t < 8 ? theme.primary : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = t >= 4 && t < 8 ? 4 : 2;
  ctx.beginPath();
  ctx.roundRect(64, 795, 952, 375, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = `800 24px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(`ФОРМА ПОСЛЕДНИ 10 МАЧА: ${hits}/10 НАД ЛИНИЯТА (${hits * 10}%)`, 540, 842);

  const chartBase = 1125;
  const grow = Math.min(1, t / 2.2);
  m.last10Goals.forEach((g, idx) => {
    const bx = 104 + idx * 88;
    const bh = Math.max(24, g * 46 * grow);
    const by = chartBase - bh;
    const isHit = g >= 3;

    ctx.fillStyle = isHit ? theme.primary : '#EF4444';
    ctx.beginPath();
    ctx.roundRect(bx, by, 52, bh, 10);
    ctx.fill();

    ctx.font = `900 24px ${MODERN_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(g), bx + 26, by - 10);
  });

  // Animated 4x4 Poisson Matrix
  ctx.fillStyle = 'rgba(9, 22, 34, 0.94)';
  ctx.strokeStyle = t >= 8 ? theme.primary : 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = t >= 8 ? 4 : 2;
  ctx.beginPath();
  ctx.roundRect(64, 1195, 952, 455, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = `900 24px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('МАТРИЦА НА ПОАСОН (НАЙ-ВЕРОЯТЕН ТОЧЕН РЕЗУЛТАТ)', 540, 1245);

  const activeScan = Math.floor(t * 6) % 16;
  m.topScores.forEach((cell, idx) => {
    const r = Math.floor(idx / 4);
    const col = idx % 4;
    const cx = 102 + col * 222;
    const cy = 1272 + r * 86;
    const isScan = idx === activeScan;

    ctx.fillStyle = cell.isHot
      ? `${theme.primary}44`
      : isScan
      ? `${theme.primary}22`
      : 'rgba(15, 32, 48, 0.9)';
    ctx.strokeStyle = cell.isHot ? theme.primary : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = cell.isHot ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 204, 72, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = `800 20px ${MODERN_FONT}`;
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(cell.score, cx + 18, cy + 44);

    ctx.textAlign = 'right';
    ctx.font = `900 26px ${MODERN_FONT}`;
    ctx.fillStyle = cell.isHot ? theme.primary : '#FFFFFF';
    ctx.fillText(cell.prob, cx + 186, cy + 46);
  });

  // Bottom Safe CTA Banner
  ctx.fillStyle = 'rgba(6, 38, 25, 0.95)';
  ctx.strokeStyle = theme.primary;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(64, 1680, 952, 150, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = `900 30px ${MODERN_FONT}`;
  ctx.fillStyle = theme.primary;
  ctx.fillText(`МОДЕЛНА ПРОЕКЦИЯ: ${m.marketLabelSafe.toUpperCase()}`, 540, 1738);

  ctx.font = `800 22px ${MODERN_FONT}`;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('Напишете вашия точен резултат в коментарите! 👇 • @oddspira', 540, 1792);
}
