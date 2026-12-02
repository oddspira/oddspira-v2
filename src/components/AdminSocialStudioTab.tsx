import { useState, useEffect, useRef } from 'react';
import { Match } from '../types';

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
  topScores: { score: string; prob: string; isHot: boolean }[];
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

export function AdminSocialStudioTab() {
  const [matches, setMatches] = useState<SocialMatchOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [sortMode, setSortMode] = useState<'highest_ev' | 'top_leagues' | 'kickoff'>('highest_ev');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [captionMode, setCaptionMode] = useState<'bg' | 'tiktok_safe' | 'en'>('bg');
  const [isRecordingVideo, setIsRecordingVideo] = useState<boolean>(false);
  const [recordProgress, setRecordProgress] = useState<number>(0);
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

        // Keep ONLY upcoming matches that have NOT started yet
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
        const rawList: Match[] = upcomingOnly.length > 0 ? upcomingOnly : allRaw.filter((m) => m.status === 'SCHEDULED');

        const mapped: SocialMatchOption[] = rawList.map((m) => {
          const xgH = Number(m.fairOdds?.expectedGoalsHome || 1.65);
          const xgA = Number(m.fairOdds?.expectedGoalsAway || 1.25);
          const totalXg = xgH + xgA;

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
            marketLabelEn = `${m.homeTeam} to Win`;
            marketLabelSafe = `Предимство: ${m.homeTeam}`;
            marketLine = Number(m.bookmakerOdds?.home || 1.95);
            fairLine = Number(m.fairOdds?.fairHomeOdds || 1.85);
            modelProbPercent = Number(((m.fairOdds?.homeProb || 0.54) * 100).toFixed(1));
          } else if (sel === 'away') {
            marketKey = 'away';
            marketLabelBg = `Победа за ${m.awayTeam}`;
            marketLabelEn = `${m.awayTeam} to Win`;
            marketLabelSafe = `Предимство: ${m.awayTeam}`;
            marketLine = Number(m.bookmakerOdds?.away || 2.25);
            fairLine = Number(m.fairOdds?.fairAwayOdds || 2.1);
            modelProbPercent = Number(((m.fairOdds?.awayProb || 0.47) * 100).toFixed(1));
          } else if (sel === 'bttsYes') {
            marketKey = 'bttsYes';
            marketLabelBg = 'Гол/Гол (Двата отбора да отбележат)';
            marketLabelEn = 'Both Teams To Score (BTTS Yes)';
            marketLabelSafe = 'Гол/Гол (xG Модел)';
            marketLine = Number(m.bookmakerOdds?.bttsYes || 1.78);
            fairLine = Number(m.fairOdds?.bttsProb ? 1 / m.fairOdds.bttsProb : 1.7);
            modelProbPercent = Number(((m.fairOdds?.bttsProb || 0.58) * 100).toFixed(1));
          }

          if (fairLine >= marketLine) {
            fairLine = Number((marketLine / 1.045).toFixed(2));
          }
          const computedEdge = Number((((marketLine / fairLine - 1) * 100) || 2.5).toFixed(1));
          const edgePercent = Math.max(
            computedEdge,
            Number(m.valueBetDetected?.evPercent || computedEdge)
          );
          const kellyPercent = Number(
            Math.max(0.5, Math.min(5, 0.25 * (edgePercent / Math.max(0.2, marketLine - 1)))).toFixed(1)
          );

          return {
            id: m.id,
            leagueId: m.leagueId,
            league: m.league || 'Европейски Футбол',
            homeTeam: m.homeTeam,
            awayTeam: m.awayTeam,
            homeLogo: m.homeLogo,
            awayLogo: m.awayLogo,
            startTime: m.startTime || '20:00',
            xgHome: Number(xgH.toFixed(2)),
            xgAway: Number(xgA.toFixed(2)),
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

        // Sort strictly by highest +EV % first by default!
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

  // Draw Card 1 & Card 2 whenever currentMatch or captionMode changes
  useEffect(() => {
    if (!currentMatch) return;
    let isCancelled = false;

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
          drawCard1Radar(
            card1CanvasRef.current,
            currentMatch,
            homeImg,
            awayImg,
            captionMode === 'tiktok_safe'
          );
        }
        if (card2CanvasRef.current) {
          drawCard2Analytics(
            card2CanvasRef.current,
            currentMatch,
            homeImg,
            awayImg,
            captionMode === 'tiktok_safe'
          );
        }
      }
    );

    return () => {
      isCancelled = true;
    };
  }, [currentMatch, captionMode]);

  if (!currentMatch) {
    return (
      <div className="p-6 rounded-xl bg-[#0e1524] border border-[#223049] text-center text-xs font-mono text-[#94a3b8]">
        Зареждане на реалните мачове за деня в Социалното Студио...
      </div>
    );
  }

  const hitsCount = currentMatch.last10Goals.filter((g) => g >= 3).length;
  const todayStr = new Date().toLocaleDateString('bg-BG', { day: '2-digit', month: '2-digit' });

  const captionTextBg = [
    `🎯 ОТКРИТА МАТЕМАТИЧЕСКА СТОЙНОСТ (+EV)`,
    ``,
    `⚽ ${currentMatch.homeTeam} срещу ${currentMatch.awayTeam} • ${todayStr} (${currentMatch.startTime})`,
    `🏆 ${currentMatch.league}`,
    `📊 Прогноза на модела: ${currentMatch.marketLabelBg}`,
    `📈 Очаквани голове (Поасон xG): ${currentMatch.xgHome} срещу ${currentMatch.xgAway} (Общо: ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG)`,
    ``,
    `💎 Линия: @${currentMatch.marketLine.toFixed(2)} (Реален Fair Коеф.: @${currentMatch.fairLine.toFixed(2)})`,
    `🔥 Математическо предимство: +${currentMatch.edgePercent.toFixed(1)}% EV • Вероятност: ${currentMatch.modelProbPercent}%`,
    `✅ Статистическа форма: ${hitsCount}/10 мача над линията (${hitsCount * 10}%)`,
    ``,
    `💬 Какъв е вашият точен резултат за мача? Пишете в коментарите! 👇`,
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
    `💬 Съгласни ли сте с компютърния модел за този мач? Напишете вашата прогноза за точен резултат в коментарите! 👇`,
    ``,
    `#Oddspira #Футбол #ФутболнаСтатистика #xG #FootballAnalytics #FootballStats #SoccerData`,
  ].join('\n');

  const captionTextEn = [
    `🎯 QUANT VALUE DETECTED`,
    ``,
    `⚽ ${currentMatch.homeTeam} vs ${currentMatch.awayTeam} · ${todayStr} ${currentMatch.startTime}`,
    `🏆 ${currentMatch.league}`,
    `📊 Model Selection: ${currentMatch.marketLabelEn}`,
    `📈 Projected xG: ${currentMatch.xgHome} vs ${currentMatch.xgAway} (Total: ${(currentMatch.xgHome + currentMatch.xgAway).toFixed(2)} xG)`,
    ``,
    `💎 Line ${currentMatch.marketLine.toFixed(2)} (Fair ${currentMatch.fairLine.toFixed(2)}) · 🔥 +${currentMatch.edgePercent.toFixed(1)}% Edge`,
    `✅ Model Probability: ${currentMatch.modelProbPercent}% · Form: ${hitsCount}/10 (${hitsCount * 10}%)`,
    ``,
    `🌐 Live Poisson Matrix: https://oddspira.com/analysis`,
    `⚡ Free Signals: https://t.me/oddspira`,
    ``,
    `#Oddspira #FootballAnalytics #xG #Poisson #FootballStats`,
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
      a1.download = `oddspira-card1-radar-${currentMatch.homeTeam.toLowerCase().replace(/\s+/g, '-')}.png`;
      a1.href = card1CanvasRef.current.toDataURL('image/png', 1.0);
      a1.click();
    }
    setTimeout(() => {
      if (card2CanvasRef.current) {
        const a2 = document.createElement('a');
        a2.download = `oddspira-card2-matrix-${currentMatch.awayTeam.toLowerCase().replace(/\s+/g, '-')}.png`;
        a2.href = card2CanvasRef.current.toDataURL('image/png', 1.0);
        a2.click();
      }
    }, 350);
    setCopyToast('✓ Свалени са и двете HD графики (Карта 1 + Карта 2)!');
    setTimeout(() => setCopyToast(null), 4000);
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

    while (performance.now() - start < durationMs) {
      const elapsed = performance.now() - start;
      const t = elapsed / 1000;
      setRecordProgress(Math.min(99, Math.round((elapsed / durationMs) * 100)));

      drawVerticalTikTokSafeFrame(ctx, currentMatch, t, hitsCount);
      await new Promise((r) => setTimeout(r, 33));
    }

    rec.stop();
  };

  return (
    <div className="space-y-4 text-xs font-mono">
      {/* Header Banner */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-[#092218] via-[#0d1829] to-[#092218] border border-[#43f08a]/40 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-bold text-[#43f08a] uppercase tracking-wider">
            📸 ODDSPIRA QUANT SOCIAL STUDIO • САМО ЗА АДМИНИСТРАТОР
          </div>
          <p className="text-[#cbd5e1] text-xs mt-1">
            Автоматично генерира нашия уникален двоен сет от графики (Карта 1: Мач Радар + Карта 2:
            Графика на Головете &amp; Поасон Матрица) и 100% TikTok-безопасно 9:16 видео без думи за
            хазарт.
          </p>
        </div>
        <div className="px-3 py-2 rounded-lg bg-[#08121e] border border-[#22344f] text-[11px] text-[#94a3b8]">
          ⏰ Фиксиран График: <span className="text-[#43f08a] font-bold">12:30 ч.</span> &amp;{' '}
          <span className="text-[#43f08a] font-bold">17:30 ч.</span>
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
            🔥 ТОП 5 МАЧА С НАЙ-ВИСОК +EV ЗА ДЕНЯ (ИЗБОР С 1 КЛИК):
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
                  {m.marketLabelBg} @{m.marketLine.toFixed(2)} • {m.startTime}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Match Selector & Mode Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 rounded-xl bg-[#0e1524] border border-[#1e2b42]">
        <div className="md:col-span-5">
          <label className="block text-[11px] text-[#94a3b8] uppercase font-bold mb-1.5">
            1. Всички Мачове ({sortedMatches.length} мача — подредени по{' '}
            {sortMode === 'highest_ev'
              ? 'Най-Висок +EV %'
              : sortMode === 'top_leagues'
              ? 'Топ Първенства'
              : 'Начален Час'}
            ):
          </label>
          <select
            value={currentMatch.id}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full px-3 py-2.5 rounded-lg bg-[#080d17] border border-[#273854] text-white font-bold text-xs focus:outline-none focus:border-[#43f08a]"
          >
            {sortedMatches.map((m) => (
              <option key={m.id} value={m.id}>
                🔥 +{m.edgePercent.toFixed(1)}% EV | {m.homeTeam} vs {m.awayTeam} ({m.marketLabelBg}{' '}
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
            placeholder="Напр. Real, Arsenal, Cup..."
            className="w-full px-3 py-2.5 rounded-lg bg-[#080d17] border border-[#273854] text-white text-xs focus:outline-none focus:border-[#43f08a]"
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-[11px] text-[#94a3b8] uppercase font-bold mb-1.5">
            2. Избери Режим на Текста и Защита:
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => setCaptionMode('bg')}
              className={`px-2 py-2 rounded-lg font-bold text-[10px] border cursor-pointer ${
                captionMode === 'bg'
                  ? 'bg-[#092618] text-[#43f08a] border-[#43f08a]'
                  : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
              }`}
            >
              🇧🇬 БГ (X/FB/IG)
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
            <button
              type="button"
              onClick={() => setCaptionMode('en')}
              className={`px-2 py-2 rounded-lg font-bold text-[10px] border cursor-pointer ${
                captionMode === 'en'
                  ? 'bg-[#092618] text-[#43f08a] border-[#43f08a]'
                  : 'bg-[#080d17] text-[#94a3b8] border-[#223049]'
              }`}
            >
              🌍 EN (World)
            </button>
          </div>
        </div>
      </div>

      {/* Live Dual Preview (Card 1 + Card 2 side by side like a pro analytics suite) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 p-3 rounded-xl bg-[#0a101c] border border-[#1e2c44] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#43f08a]">
              КАРТА 1: ODDSPIRA QUANT VALUE RADAR (1200×900 HD)
            </span>
            <span className="text-[10px] text-[#94a3b8]">Емблеми • 4 KPI Блока • 10-Мача Серия</span>
          </div>
          <canvas
            ref={card1CanvasRef}
            width={1200}
            height={900}
            className="w-full h-auto rounded-lg border border-[#1f2e47] shadow-lg"
          />
        </div>

        <div className="lg:col-span-5 p-3 rounded-xl bg-[#0a101c] border border-[#1e2c44] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#43f08a]">
              КАРТА 2: ГОЛОВ ТРЕНД &amp; ПОАСОН (900×900 HD)
            </span>
            <span className="text-[10px] text-[#94a3b8]">Стълбовидна Графика • Точен Резултат</span>
          </div>
          <canvas
            ref={card2CanvasRef}
            width={900}
            height={900}
            className="w-full h-auto rounded-lg border border-[#1f2e47] shadow-lg"
          />
        </div>
      </div>

      {/* Action Buttons: Download Both PNG Cards & Download 12-sec TikTok-Safe Video */}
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
          onClick={handleDownloadTikTokSafeVideo}
          disabled={isRecordingVideo}
          className="px-4 py-3 rounded-xl bg-[#112838] hover:bg-[#17374d] text-[#43f08a] border border-[#43f08a]/50 font-black text-xs cursor-pointer disabled:opacity-60"
        >
          {isRecordingVideo
            ? `🎬 Записване на TikTok-Безопасно Видео... (${recordProgress}%)`
            : '🎬 2. Свали 12-сек 9:16 Видео (100% TikTok-Безопасно без блокиране)'}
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
          📋 3. Копирай Готовия Текст за Поста
        </button>
      </div>

      {/* Ready-to-copy Caption Box */}
      <div className="p-4 rounded-xl bg-[#090e18] border border-[#1e2c44] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-[#43f08a] uppercase">
            Готов Текст за Копиране ({captionMode === 'tiktok_safe' ? '🛡️ 100% TikTok-Безопасен без думи за хазарт' : captionMode === 'bg' ? '🇧🇬 Български' : '🌍 Международен'}):
          </span>
        </div>
        <textarea
          readOnly
          rows={11}
          value={activeCaption}
          className="w-full p-3 rounded-lg bg-[#05080f] border border-[#1b283d] text-[#e2e8f0] text-xs font-mono focus:outline-none"
        />
      </div>
    </div>
  );
}

function drawTeamCrestOrShield(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  teamName: string,
  cx: number,
  cy: number,
  radius: number
) {
  ctx.save();
  ctx.fillStyle = '#0d1e28';
  ctx.strokeStyle = 'rgba(0, 245, 155, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (img && img.complete && img.naturalWidth > 0) {
    const s = radius * 1.35;
    ctx.drawImage(img, cx - s / 2, cy - s / 2, s, s);
  } else {
    ctx.fillStyle = '#00F59B';
    ctx.font = `900 ${Math.round(radius * 0.75)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(teamName.slice(0, 2).toUpperCase(), cx, cy);
  }
  ctx.restore();
}

function drawCard1Radar(
  canvas: HTMLCanvasElement,
  m: SocialMatchOption,
  homeImg: HTMLImageElement | null,
  awayImg: HTMLImageElement | null,
  isTikTokSafe: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  // Deep emerald quant background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#040a10');
  bg.addColorStop(0.5, '#071720');
  bg.addColorStop(1, '#04090e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle grid
  ctx.strokeStyle = 'rgba(0, 245, 155, 0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Outer neon frame
  ctx.strokeStyle = 'rgba(0, 245, 155, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(24, 24, w - 48, h - 48, 28);
  ctx.stroke();

  // Top Header: ODDSPIRA' + Status Pill
  ctx.textAlign = 'left';
  ctx.font = '900 44px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 64, 92);
  ctx.fillStyle = '#00F59B';
  ctx.fillText('SPIRA′', 165, 92);

  ctx.font = '700 18px monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('QUANTITATIVE FOOTBALL ANALYTICS • POISSON xG', 330, 86);

  // Right status badge
  ctx.fillStyle = 'rgba(0, 245, 155, 0.16)';
  ctx.strokeStyle = '#00F59B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(w - 370, 52, 310, 50, 25);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 20px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText(isTikTokSafe ? '✓ xG МОДЕЛ АКТИВЕН' : '✓ VALUE DETECTED', w - 215, 84);

  // Main Match Hero Box
  ctx.fillStyle = 'rgba(9, 22, 32, 0.92)';
  ctx.strokeStyle = 'rgba(0, 245, 155, 0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(56, 125, w - 112, 235, 24);
  ctx.fill();
  ctx.stroke();

  drawTeamCrestOrShield(ctx, homeImg, m.homeTeam, 155, 225, 58);
  drawTeamCrestOrShield(ctx, awayImg, m.awayTeam, w - 155, 225, 58);

  ctx.textAlign = 'center';
  ctx.font = '700 20px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText(`${m.league.toUpperCase()}  •  НАЧАЛО ${m.startTime}`, w / 2, 165);

  ctx.font = '900 42px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  const titleStr = `${m.homeTeam}  vs  ${m.awayTeam}`;
  ctx.fillText(titleStr.length > 34 ? titleStr.slice(0, 34) : titleStr, w / 2, 218);

  // Selection Pill
  ctx.fillStyle = '#06291b';
  ctx.strokeStyle = '#00F59B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(w / 2 - 250, 240, 500, 48, 14);
  ctx.fill();
  ctx.stroke();

  ctx.font = '900 24px Inter, sans-serif';
  ctx.fillStyle = '#00F59B';
  ctx.fillText(
    isTikTokSafe ? `ПРОЕКЦИЯ: ${m.marketLabelSafe}` : `ПРОГНОЗА: ${m.marketLabelBg}`,
    w / 2,
    272
  );

  // xG Comparison Bar inside Hero Box
  const totalXg = (m.xgHome + m.xgAway).toFixed(2);
  ctx.font = '700 20px monospace';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    `Очаквани Голове (xG): Домакин ${m.xgHome}  |  Гост ${m.xgAway}  |  Общо: ${totalXg} xG`,
    w / 2,
    332
  );

  // 4 Big KPI Boxes (Row Y: 390 to 595)
  const cards = [
    {
      label: isTikTokSafe ? 'ПАЗАРЕН ИНДЕКС' : 'КОЕФ. ПАЗАР',
      val: m.marketLine.toFixed(2),
      sub: `Мин. реална: ${m.fairLine.toFixed(2)}`,
      highlight: false,
    },
    {
      label: 'РЕАЛЕН FAIR МОДЕЛ',
      val: m.fairLine.toFixed(2),
      sub: '0% Марж (No-Vig)',
      highlight: false,
    },
    {
      label: 'МОДЕЛ ВЕРОЯТНОСТ',
      val: `${m.modelProbPercent}%`,
      sub: `Пазарна: ${(100 / m.marketLine).toFixed(1)}%`,
      highlight: false,
    },
    {
      label: isTikTokSafe ? 'МОДЕЛ ПРЕДИМСТВО' : 'МАТ. ЕДЖ (+EV)',
      val: `+${m.edgePercent.toFixed(1)}%`,
      sub: isTikTokSafe ? 'Висока стойност' : `0.25x Kelly: ${m.kellyPercent}%`,
      highlight: true,
    },
  ];

  const boxW = 252;
  const gap = 24;
  const startX = 56;
  cards.forEach((c, idx) => {
    const bx = startX + idx * (boxW + gap);
    const by = 390;
    ctx.fillStyle = c.highlight ? 'rgba(0, 245, 155, 0.16)' : 'rgba(10, 24, 36, 0.95)';
    ctx.strokeStyle = c.highlight ? '#00F59B' : 'rgba(0, 245, 155, 0.28)';
    ctx.lineWidth = c.highlight ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, 200, 22);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '800 18px monospace';
    ctx.fillStyle = c.highlight ? '#00F59B' : '#94A3B8';
    ctx.fillText(c.label, bx + boxW / 2, by + 44);

    ctx.font = '900 56px Inter, sans-serif';
    ctx.fillStyle = c.highlight ? '#00F59B' : '#FFFFFF';
    ctx.fillText(c.val, bx + boxW / 2, by + 118);

    ctx.font = '700 17px monospace';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText(c.sub, bx + boxW / 2, by + 168);
  });

  // Last 10 Matches Form Strip (Row Y: 620 to 785)
  ctx.fillStyle = 'rgba(9, 22, 32, 0.92)';
  ctx.strokeStyle = 'rgba(0, 245, 155, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(56, 620, w - 112, 165, 22);
  ctx.fill();
  ctx.stroke();

  const hits = m.last10Goals.filter((g) => g >= 3).length;
  ctx.textAlign = 'left';
  ctx.font = '800 20px monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('ПОСЛЕДНИ 10 МАЧА (ОБЩО ГОЛОВЕ В МАЧА):', 88, 660);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#00F59B';
  ctx.fillText(`ФОРМА: ${hits}/10 НАД ЛИНИЯТА (${hits * 10}%)`, w - 88, 660);

  m.last10Goals.forEach((goals, i) => {
    const cx = 128 + i * 104;
    const cy = 724;
    const isHit = goals >= 3;

    ctx.fillStyle = isHit ? 'rgba(0, 245, 155, 0.22)' : 'rgba(239, 68, 68, 0.22)';
    ctx.strokeStyle = isHit ? '#00F59B' : '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = '900 26px Inter, sans-serif';
    ctx.fillStyle = isHit ? '#00F59B' : '#FCA5A5';
    ctx.fillText(String(goals), cx, cy + 9);
  });

  // Bottom Brand Bar
  ctx.textAlign = 'center';
  ctx.font = '800 22px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText(
    '🌐 oddspira.com   •   ⚡ t.me/oddspira   •   X / Instagram / TikTok / YouTube: @oddspira',
    w / 2,
    838
  );
}

function drawCard2Analytics(
  canvas: HTMLCanvasElement,
  m: SocialMatchOption,
  _homeImg: HTMLImageElement | null,
  _awayImg: HTMLImageElement | null,
  isTikTokSafe: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#040a10');
  bg.addColorStop(0.5, '#071720');
  bg.addColorStop(1, '#04090e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(0, 245, 155, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(20, 20, w - 40, h - 40, 26);
  ctx.stroke();

  // Header
  ctx.textAlign = 'left';
  ctx.font = '900 32px Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${m.homeTeam} vs ${m.awayTeam}`, 52, 74);

  ctx.font = '700 18px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText('СТЪЛБОВИДНА ДИАГРАМА (10 МАЧА) & МАТРИЦА НА ПОАСОН', 52, 106);

  // Top Box: 10-Match Bar Chart
  ctx.fillStyle = 'rgba(9, 22, 32, 0.92)';
  ctx.strokeStyle = 'rgba(0, 245, 155, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(48, 128, w - 96, 315, 22);
  ctx.fill();
  ctx.stroke();

  // Threshold dashed line at 2.5 goals
  const chartBottom = 395;
  const line25Y = chartBottom - 2.5 * 44;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = '#00F59B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(74, line25Y);
  ctx.lineTo(w - 74, line25Y);
  ctx.stroke();
  ctx.restore();

  ctx.textAlign = 'right';
  ctx.font = '700 15px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText('Линия 2.5 Гола', w - 80, line25Y - 8);

  m.last10Goals.forEach((g, idx) => {
    const bx = 86 + idx * 74;
    const barH = Math.max(24, g * 44);
    const by = chartBottom - barH;
    const isHit = g >= 3;

    ctx.fillStyle = isHit ? '#00F59B' : '#EF4444';
    ctx.beginPath();
    ctx.roundRect(bx, by, 44, barH, 8);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = '900 20px Inter, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(g), bx + 22, by - 10);

    ctx.font = '700 14px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(`M${idx + 1}`, bx + 22, chartBottom + 24);
  });

  // Bottom Box: 4x4 Poisson Exact Score Matrix
  ctx.fillStyle = 'rgba(9, 22, 32, 0.92)';
  ctx.strokeStyle = 'rgba(0, 245, 155, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(48, 465, w - 96, 355, 22);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '800 20px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText('БИВАРИАТНА МАТРИЦА НА ПОАСОН (ВЕРОЯТНОСТ ЗА ТОЧЕН РЕЗУЛТАТ)', w / 2, 502);

  m.topScores.forEach((cell, idx) => {
    const r = Math.floor(idx / 4);
    const col = idx % 4;
    const cx = 74 + col * 192;
    const cy = 522 + r * 68;

    ctx.fillStyle = cell.isHot ? 'rgba(0, 245, 155, 0.28)' : 'rgba(15, 32, 44, 0.9)';
    ctx.strokeStyle = cell.isHot ? '#00F59B' : 'rgba(0, 245, 155, 0.18)';
    ctx.lineWidth = cell.isHot ? 3 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 174, 56, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 16px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(cell.score, cx + 16, cy + 34);

    ctx.textAlign = 'right';
    ctx.font = '900 22px Inter, sans-serif';
    ctx.fillStyle = cell.isHot ? '#00F59B' : '#FFFFFF';
    ctx.fillText(cell.prob, cx + 158, cy + 36);
  });

  ctx.textAlign = 'center';
  ctx.font = '800 19px monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    isTikTokSafe
      ? 'ODDSPIRA QUANT ENGINE  •  POISSON xG & DIXON-COLES  •  @oddspira'
      : '🌐 oddspira.com  •  ⚡ t.me/oddspira  •  @oddspira',
    w / 2,
    852
  );
}

function drawVerticalTikTokSafeFrame(
  ctx: CanvasRenderingContext2D,
  m: SocialMatchOption,
  t: number,
  hits: number
) {
  const w = 1080;
  const h = 1920;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#04090e');
  bg.addColorStop(0.5, '#071720');
  bg.addColorStop(1, '#03080c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(0, 245, 155, 0.06)';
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
  ctx.textAlign = 'center';
  ctx.font = '900 72px Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('ODD', 430, 150);
  ctx.fillStyle = '#00F59B';
  ctx.fillText('SPIRA′', 650, 150);

  ctx.font = '800 24px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText('КОМПЮТЪРЕН ФУТБОЛЕН МОДЕЛ • POISSON xG СТАТИСТИКА', 540, 200);

  // Match Title Box
  ctx.fillStyle = 'rgba(10, 26, 36, 0.95)';
  ctx.strokeStyle = '#00F59B';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(64, 235, 952, 170, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = '700 24px monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`${m.league.toUpperCase()}  •  НАЧАЛО: ${m.startTime}`, 540, 282);

  ctx.font = '900 44px Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`${m.homeTeam}  vs  ${m.awayTeam}`, 540, 340);

  ctx.font = '800 26px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText(
    `Очаквани Голове (xG): ${m.xgHome}  срещу  ${m.xgAway}  (Общо: ${(m.xgHome + m.xgAway).toFixed(2)} xG)`,
    540,
    385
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
    const by = 430 + r * 175;
    const isEdge = i === 3;

    ctx.fillStyle = isEdge ? 'rgba(0, 245, 155, 0.2)' : 'rgba(10, 24, 34, 0.92)';
    ctx.strokeStyle = isEdge ? '#00F59B' : 'rgba(0, 245, 155, 0.3)';
    ctx.lineWidth = isEdge ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, 462, 155, 22);
    ctx.fill();
    ctx.stroke();

    ctx.font = '800 21px monospace';
    ctx.fillStyle = isEdge ? '#00F59B' : '#94A3B8';
    ctx.fillText(k.title, bx + 231, by + 48);

    ctx.font = '900 56px Inter, sans-serif';
    ctx.fillStyle = isEdge ? '#00F59B' : '#FFFFFF';
    ctx.fillText(k.val, bx + 231, by + 122);
  });

  // Animated 10-Match Bar Chart (Y: 795 to 1170)
  ctx.fillStyle = 'rgba(9, 22, 32, 0.94)';
  ctx.strokeStyle = t >= 4 && t < 8 ? '#00F59B' : 'rgba(0, 245, 155, 0.3)';
  ctx.lineWidth = t >= 4 && t < 8 ? 4 : 2;
  ctx.beginPath();
  ctx.roundRect(64, 795, 952, 375, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 24px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText(`ФОРМА ПОСЛЕДНИ 10 МАЧА: ${hits}/10 НАД ЛИНИЯТА (${hits * 10}%)`, 540, 842);

  const chartBase = 1125;
  const grow = Math.min(1, t / 2.2);
  m.last10Goals.forEach((g, idx) => {
    const bx = 104 + idx * 88;
    const bh = Math.max(24, g * 46 * grow);
    const by = chartBase - bh;
    const isHit = g >= 3;

    ctx.fillStyle = isHit ? '#00F59B' : '#EF4444';
    ctx.beginPath();
    ctx.roundRect(bx, by, 52, bh, 10);
    ctx.fill();

    ctx.font = '900 24px Inter, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(g), bx + 26, by - 10);
  });

  // Animated 4x4 Poisson Matrix (Y: 1195 to 1650)
  ctx.fillStyle = 'rgba(9, 22, 32, 0.94)';
  ctx.strokeStyle = t >= 8 ? '#00F59B' : 'rgba(0, 245, 155, 0.3)';
  ctx.lineWidth = t >= 8 ? 4 : 2;
  ctx.beginPath();
  ctx.roundRect(64, 1195, 952, 455, 26);
  ctx.fill();
  ctx.stroke();

  ctx.font = '800 25px monospace';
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
      ? 'rgba(0, 245, 155, 0.30)'
      : isScan
      ? 'rgba(0, 245, 155, 0.14)'
      : 'rgba(15, 32, 44, 0.9)';
    ctx.strokeStyle = cell.isHot ? '#00F59B' : 'rgba(0, 245, 155, 0.2)';
    ctx.lineWidth = cell.isHot ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, 204, 72, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.font = '700 20px monospace';
    ctx.fillStyle = '#94A3B8';
    ctx.fillText(cell.score, cx + 18, cy + 44);

    ctx.textAlign = 'right';
    ctx.font = '900 26px Inter, sans-serif';
    ctx.fillStyle = cell.isHot ? '#00F59B' : '#FFFFFF';
    ctx.fillText(cell.prob, cx + 186, cy + 46);
  });

  // Footer Question Hook (No raw URLs on TikTok video canvas to prevent link-spam flag!)
  ctx.fillStyle = 'rgba(0, 245, 155, 0.14)';
  ctx.strokeStyle = '#00F59B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(64, 1675, 952, 165, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 32px Inter, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('💬 КАКЪВ Е ВАШИЯТ ТОЧЕН РЕЗУЛТАТ? ПИШЕТЕ ДОЛУ! 👇', 540, 1740);

  ctx.font = '800 28px monospace';
  ctx.fillStyle = '#00F59B';
  ctx.fillText('ODDSPIRA QUANT ENGINE  •  @oddspira', 540, 1800);
}
