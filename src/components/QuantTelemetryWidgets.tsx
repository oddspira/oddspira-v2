import React, { useId, useMemo } from 'react';
import { Language } from '../types';
import { calculateKellyStake, computePoissonMatrix } from '../utils/mathModels';
import { useOddsFormat } from '../utils/oddsFormat';

export interface OddsHistoryPoint {
  odds: number;
  ts: number;
}

export type OddsPulseDirection = 'up' | 'down' | null;

/* ==========================================================================
   1. ISOLATED REAL-DATA ODDS SPARKLINE (Zero Overlap at 390px Mobile)
   ========================================================================== */
interface OddsSparklineProps {
  history?: OddsHistoryPoint[];
  currentOdds: number;
  width?: number;
  height?: number;
  pulse?: OddsPulseDirection;
  isBg?: boolean;
  className?: string;
}

export const OddsSparkline: React.FC<OddsSparklineProps> = ({
  history,
  currentOdds,
  width = 64,
  height = 20,
  pulse = null,
  isBg = false,
  className = '',
}) => {
  const gradId = useId().replace(/:/g, '');

  const points = useMemo(() => {
    const valid = Array.isArray(history)
      ? history.filter(
          (pt) => pt && typeof pt.odds === 'number' && Number.isFinite(pt.odds) && pt.odds >= 1.01
        )
      : [];

    if (valid.length === 0) {
      return [{ odds: currentOdds, ts: Date.now() }];
    }

    const tail = valid.slice(-8);
    const last = tail[tail.length - 1];
    if (Math.abs(last.odds - currentOdds) >= 0.005) {
      return [...tail, { odds: currentOdds, ts: Date.now() }].slice(-8);
    }
    return tail;
  }, [history, currentOdds]);

  const firstOdds = points[0]?.odds ?? currentOdds;
  const lastOdds = points[points.length - 1]?.odds ?? currentOdds;
  const diff = Number((lastOdds - firstOdds).toFixed(2));

  // Color semantics: #2EE59D when rising (better payout), #F5B942 when dropping (steam/trap), neutral slate when flat
  const strokeColor =
    pulse === 'up'
      ? '#2EE59D'
      : pulse === 'down'
      ? '#F5B942'
      : diff > 0.005
      ? '#2EE59D'
      : diff < -0.005
      ? '#F5B942'
      : '#64748B';

  const padX = 3;
  const padY = 3;
  const innerW = Math.max(10, width - padX * 2);
  const innerH = Math.max(8, height - padY * 2);

  const { linePath, areaPath, lastX, lastY } = useMemo(() => {
    if (points.length <= 1) {
      const midY = Number((height / 2).toFixed(1));
      return {
        linePath: `M ${padX} ${midY} L ${width - padX} ${midY}`,
        areaPath: '',
        lastX: width - padX,
        lastY: midY,
      };
    }

    const vals = points.map((p) => p.odds);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const span = Math.max(0.04, maxVal - minVal);

    const coords = points.map((pt, idx) => {
      const x = padX + (idx / Math.max(1, points.length - 1)) * innerW;
      const normY = (pt.odds - minVal) / span;
      const y = padY + (1 - normY) * innerH;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    const d = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
      .join(' ');
    const last = coords[coords.length - 1];
    const first = coords[0];
    const area = `${d} L ${last.x} ${height - 1} L ${first.x} ${height - 1} Z`;

    return {
      linePath: d,
      areaPath: area,
      lastX: last.x,
      lastY: last.y,
    };
  }, [points, width, height, innerW, innerH]);

  const tooltip = isBg
    ? `История (${points.length} тика): ${firstOdds.toFixed(2)} → ${lastOdds.toFixed(2)}`
    : `Real odds history (${points.length} ticks): ${firstOdds.toFixed(2)} → ${lastOdds.toFixed(2)}`;

  return (
    <span
      title={tooltip}
      aria-label={tooltip}
      className={`inline-flex items-center justify-center rounded-md bg-[#09151E] border border-[#192D3D] px-1.5 py-0.5 shrink-0 select-none ${
        pulse === 'up'
          ? 'oddspira-price-pulse-up'
          : pulse === 'down'
          ? 'oddspira-price-pulse-down'
          : ''
      } ${className}`}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="block overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`spk-${gradId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {areaPath && <path d={areaPath} fill={`url(#spk-${gradId})`} />}
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={points.length <= 1 ? '2.5 2.5' : undefined}
        />
        <circle cx={lastX} cy={lastY} r={2.3} fill={strokeColor} />
      </svg>
    </span>
  );
};

/* ==========================================================================
   2. PRICE GAUGE BALANCE BAR + INTERACTIVE "CHECK YOUR BOOKIE" CONTROL
   ========================================================================== */
interface PriceGaugeBookieCheckerProps {
  modelProbPct: number;
  marketOdds: number;
  customOdds: number;
  onChangeCustomOdds: (nextOdds: number) => void;
  onResetOdds: () => void;
  language: Language;
  compact?: boolean;
  pulse?: OddsPulseDirection;
  oddsHistory?: OddsHistoryPoint[];
  marketLabel?: string;
}

export const PriceGaugeBookieChecker: React.FC<PriceGaugeBookieCheckerProps> = ({
  modelProbPct,
  marketOdds,
  customOdds,
  onChangeCustomOdds,
  onResetOdds,
  language,
  compact = false,
  pulse = null,
  oddsHistory,
  marketLabel,
}) => {
  const isBg = language === 'bg';
  const { formatOdds } = useOddsFormat();

  const safeProbPct = Math.min(95, Math.max(5, modelProbPct));
  const safeProb = safeProbPct / 100;
  const fairOdds = Number((1 / safeProb).toFixed(2));
  const safeCustomOdds = Number(Math.max(1.02, customOdds).toFixed(2));
  const liveEvPct = Number(((safeProb * safeCustomOdds - 1) * 100).toFixed(1));
  const quarterKellyPct = calculateKellyStake(safeProb, safeCustomOdds, 0.25);

  const isModified = Math.abs(safeCustomOdds - marketOdds) >= 0.005;
  const isPositive = liveEvPct > 0;
  const isNegative = liveEvPct < 0;

  // Dynamic slider bounds: in compact unified mode, center FAIR PRICE at exactly 50% so slider thumb & gauge needle align 1:1
  const halfSpan = Math.max(
    0.3,
    Number((Math.abs(marketOdds - fairOdds) * 1.45).toFixed(2)),
    Number((fairOdds * 0.24).toFixed(2))
  );
  const compactMin = Number(Math.max(1.05, fairOdds - halfSpan).toFixed(2));
  const compactHalf = Number(Math.max(0.25, fairOdds - compactMin).toFixed(2));
  const compactMax = Number(Math.min(12, fairOdds + compactHalf).toFixed(2));

  const sliderMin = compact
    ? compactMin
    : Number(Math.max(1.05, Math.min(fairOdds, marketOdds) * 0.74).toFixed(2));
  const sliderMax = compact
    ? compactMax
    : Number(
        Math.min(12, Math.max(sliderMin + 0.4, Math.max(fairOdds, marketOdds) * 1.36)).toFixed(2)
      );

  const clampedSliderVal = Math.min(sliderMax, Math.max(sliderMin, safeCustomOdds));

  // Position calculation:
  // - compact unified mode: linear exact slider ratio where fairOdds sits at fairAnchorPct (~50%)
  // - full expanded mode: EV-scaled balance needle around 50%
  const sliderRange = Math.max(0.01, sliderMax - sliderMin);
  const fairAnchorPct = compact
    ? Math.min(75, Math.max(25, ((fairOdds - sliderMin) / sliderRange) * 100))
    : 50;
  const clampedDelta = Math.max(-46, Math.min(46, liveEvPct * 2.1));
  const markerPct = compact
    ? Math.min(97, Math.max(3, ((clampedSliderVal - sliderMin) / sliderRange) * 100))
    : 50 + clampedDelta;
  const fillLeftPct = compact
    ? Math.min(fairAnchorPct, markerPct)
    : clampedDelta >= 0
    ? 50
    : markerPct;
  const fillWidthPct = compact ? Math.abs(markerPct - fairAnchorPct) : Math.abs(clampedDelta);

  const stepOdds = (delta: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = Number(Math.min(sliderMax, Math.max(sliderMin, safeCustomOdds + delta)).toFixed(2));
    onChangeCustomOdds(next);
  };

  /* ------------------------------------------------------------------------
     COMPACT UNIFIED HERO MODE (Single merged Price Gauge + Bookie Slider)
     ------------------------------------------------------------------------ */
  if (compact) {
    return (
      <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
        {/* Header: Title + Sparkline + Current Bookie Price + Reset */}
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="uppercase tracking-wider text-[#94a3b8] font-bold truncate">
              {isBg ? 'ЦЕНОМЕР · ТВОЯТ БУКМЕЙКЪР' : 'PRICE GAUGE · YOUR BOOKIE'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {oddsHistory && (
              <OddsSparkline
                history={oddsHistory}
                currentOdds={marketOdds}
                width={48}
                height={16}
                pulse={!isModified ? pulse : null}
                isBg={isBg}
              />
            )}
            <span
              className={`px-1.5 py-0.5 rounded font-black text-xs transition-colors ${
                !isModified && pulse === 'up'
                  ? 'oddspira-price-pulse-up text-[#2EE59D]'
                  : !isModified && pulse === 'down'
                  ? 'oddspira-price-pulse-down text-[#F5B942]'
                  : isPositive
                  ? 'text-[#2EE59D]'
                  : isNegative
                  ? 'text-[#F5B942]'
                  : 'text-[#F8FAFC]'
              }`}
            >
              {formatOdds(safeCustomOdds)}
            </span>
            {isModified && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onResetOdds();
                }}
                className="text-[10px] font-mono font-bold text-[#94a3b8] hover:text-[#2EE59D] underline decoration-dotted cursor-pointer transition-colors"
                title={isBg ? 'Върни пазарния коефициент' : 'Reset to live market odds'}
              >
                ↺
              </button>
            )}
          </div>
        </div>

        {/* Single Unified Interactive Price Gauge + Slider Track (No duplicate bar) */}
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => stepOdds(-0.05, e)}
              aria-label={isBg ? 'Намали коефициента с 0.05' : 'Decrease bookmaker odds by 0.05'}
              className="w-7 h-7 rounded-lg bg-[#0D1E2B] hover:bg-[#142D40] border border-[#1E3648] text-xs font-mono font-black text-[#F8FAFC] hover:text-[#F5B942] transition-colors cursor-pointer flex items-center justify-center shrink-0 active:scale-95"
            >
              −
            </button>

            <div className="relative flex-1 h-7 flex items-center min-w-0">
              {/* Visual Gauge Bar */}
              <div className="relative w-full h-3 rounded-full bg-[#0C1C28] border border-[#1A3143] overflow-hidden pointer-events-none">
                <div
                  className="absolute inset-y-0 left-0 bg-[#F5B942]/[0.07]"
                  style={{ width: `${fairAnchorPct}%` }}
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-y-0 right-0 bg-[#2EE59D]/[0.07]"
                  style={{ left: `${fairAnchorPct}%` }}
                  aria-hidden="true"
                />
                <div
                  className={`absolute inset-y-0 transition-all duration-100 ${
                    isPositive
                      ? 'bg-[#2EE59D]/75'
                      : isNegative
                      ? 'bg-[#F5B942]/75'
                      : 'bg-[#64748B]/50'
                  }`}
                  style={{
                    left: `${fillLeftPct}%`,
                    width: `${Math.max(1.5, fillWidthPct)}%`,
                  }}
                  aria-hidden="true"
                />
                {/* FAIR PRICE Reference Hairline */}
                <div
                  className="absolute inset-y-0 -translate-x-1/2 w-[2px] bg-[#F8FAFC]/90 z-10"
                  style={{ left: `${fairAnchorPct}%` }}
                  aria-hidden="true"
                />
              </div>

              {/* Interactive Handle Dot synchronized 1:1 with range input */}
              <div
                className={`pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-[#08131A] z-20 transition-all duration-75 ${
                  isPositive
                    ? 'bg-[#2EE59D] shadow-[0_0_10px_rgba(46,229,157,0.85)]'
                    : isNegative
                    ? 'bg-[#F5B942] shadow-[0_0_10px_rgba(245,185,66,0.85)]'
                    : 'bg-[#F8FAFC]'
                }`}
                style={{ left: `${markerPct}%` }}
                aria-hidden="true"
              />

              {/* Full-track interactive range slider overlaid seamlessly */}
              <input
                type="range"
                min={sliderMin}
                max={sliderMax}
                step={0.01}
                value={clampedSliderVal}
                onChange={(e) => onChangeCustomOdds(Number(parseFloat(e.target.value).toFixed(2)))}
                aria-label={isBg ? 'Провери твоя букмейкър' : 'Check your bookmaker odds'}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-30"
              />
            </div>

            <button
              type="button"
              onClick={(e) => stepOdds(0.05, e)}
              aria-label={isBg ? 'Увеличи коефициента с 0.05' : 'Increase bookmaker odds by 0.05'}
              className="w-7 h-7 rounded-lg bg-[#0D1E2B] hover:bg-[#142D40] border border-[#1E3648] text-xs font-mono font-black text-[#F8FAFC] hover:text-[#2EE59D] transition-colors cursor-pointer flex items-center justify-center shrink-0 active:scale-95"
            >
              +
            </button>
          </div>

          <div className="flex items-center justify-between text-[9px] font-mono tabular-nums text-[#8FA3B8] px-8">
            <span className="text-[#F5B942]/90">{isBg ? '−EV Капан' : '−EV Trap'}</span>
            <span className="text-[#F8FAFC] font-bold">FAIR {formatOdds(fairOdds)}</span>
            <span className="text-[#2EE59D]/90">{isBg ? '+EV Стойност' : '+EV Value'}</span>
          </div>
        </div>

        {/* Compact 3-Metric Strip (py-1.5) */}
        <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#08131A]/80 border border-white/8 px-2.5 py-1.5 text-[10px] font-mono tabular-nums">
          <div>
            <span className="text-[#8FA3B8] block leading-tight text-[9px]">
              {isBg ? 'Реален Fair' : 'Fair No-Vig'}
            </span>
            <span className="text-xs font-black text-[#F8FAFC] leading-tight">
              {formatOdds(fairOdds)}
            </span>
          </div>
          <div className="text-center border-x border-white/8 px-1">
            <span className="text-[#8FA3B8] block leading-tight text-[9px]">
              {isBg ? 'Очакван EV' : 'Expected EV'}
            </span>
            <span
              className={`text-xs font-black leading-tight ${
                isPositive ? 'text-[#2EE59D]' : isNegative ? 'text-[#F5B942]' : 'text-[#cbd5e1]'
              }`}
            >
              {liveEvPct >= 0 ? '+' : ''}
              {liveEvPct.toFixed(1)}%
            </span>
          </div>
          <div className="text-right">
            <span className="text-[#8FA3B8] block leading-tight text-[9px]">0.25x Kelly</span>
            <span
              className={`text-xs font-black leading-tight ${
                quarterKellyPct > 0 ? 'text-[#2EE59D]' : 'text-[#94a3b8]'
              }`}
            >
              {quarterKellyPct > 0
                ? `${quarterKellyPct.toFixed(2)}%`
                : isBg
                ? '0.00% (Пас)'
                : '0.00% (Skip)'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="space-y-2.5 pt-0"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Price Gauge Header: Market Label + Live Sparkline */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
        <div className="flex items-center gap-2 min-w-0">
          <span className="uppercase tracking-wider text-[#94a3b8] font-bold">
            {isBg ? 'ЦЕНОМЕР · FAIR PRICE' : 'PRICE GAUGE · FAIR PRICE'}
          </span>
          {marketLabel && (
            <span className="text-[#2EE59D] font-semibold truncate">{marketLabel}</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {oddsHistory && (
            <OddsSparkline
              history={oddsHistory}
              currentOdds={marketOdds}
              width={56}
              height={18}
              pulse={!isModified ? pulse : null}
              isBg={isBg}
            />
          )}
          <span
            className={`font-black ${
              isPositive ? 'text-[#2EE59D]' : isNegative ? 'text-[#F5B942]' : 'text-[#cbd5e1]'
            }`}
          >
            {liveEvPct >= 0 ? '+' : ''}
            {liveEvPct.toFixed(1)}% EV
          </span>
        </div>
      </div>

      {/* Visual Price Gauge Balance Bar with Centered FAIR PRICE Line */}
      <div className="space-y-1">
        <div className="relative h-3 rounded-full bg-[#0C1C28] border border-[#1A3143] overflow-hidden">
          {/* Left Zone subtle tint (Data Trap) & Right Zone subtle tint (+EV Value) */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 bg-[#F5B942]/[0.06]"
            aria-hidden="true"
          />
          <div
            className="absolute inset-y-0 right-0 w-1/2 bg-[#2EE59D]/[0.06]"
            aria-hidden="true"
          />

          {/* Active Delta Fill extending from center 50% FAIR PRICE line */}
          <div
            className={`absolute inset-y-0 transition-all duration-150 ${
              isPositive ? 'bg-[#2EE59D]/75' : isNegative ? 'bg-[#F5B942]/75' : 'bg-[#64748B]/50'
            }`}
            style={{
              left: `${fillLeftPct}%`,
              width: `${Math.max(1.5, fillWidthPct)}%`,
            }}
            aria-hidden="true"
          />

          {/* Center FAIR PRICE Axis Line */}
          <div
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] bg-[#F8FAFC]/85 z-10"
            aria-hidden="true"
          />

          {/* Current Bookie Odds Marker */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border border-[#08131A] z-20 transition-all duration-150 ${
              isPositive
                ? 'bg-[#2EE59D] shadow-[0_0_10px_rgba(46,229,157,0.85)]'
                : isNegative
                ? 'bg-[#F5B942] shadow-[0_0_10px_rgba(245,185,66,0.85)]'
                : 'bg-[#F8FAFC]'
            }`}
            style={{ left: `${markerPct}%` }}
            aria-hidden="true"
          />
        </div>

        {/* Clean Unboxed Scale Labels */}
        <div className="flex items-center justify-between text-[9px] font-mono tabular-nums text-[#8FA3B8]">
          <span className="text-[#F5B942]/90">{isBg ? '−EV Капан' : '−EV Trap'}</span>
          <span className="text-[#F8FAFC] font-bold">
            FAIR {formatOdds(fairOdds)}
          </span>
          <span className="text-[#2EE59D]/90">{isBg ? '+EV Стойност' : '+EV Value'}</span>
        </div>
      </div>

      {/* Interactive "Check Your Bookie" Control: [- | Slider | +] */}
      <div className="pt-2 border-t border-white/8 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
          <span className="text-[#cbd5e1] font-bold">
            {isBg ? 'Провери твоя букмейкър' : 'Check Your Bookie'}
          </span>

          <div className="flex items-center gap-2 tabular-nums">
            <span
              className={`px-1.5 py-0.5 rounded font-black text-xs transition-colors ${
                !isModified && pulse === 'up'
                  ? 'oddspira-price-pulse-up text-[#2EE59D]'
                  : !isModified && pulse === 'down'
                  ? 'oddspira-price-pulse-down text-[#F5B942]'
                  : isPositive
                  ? 'text-[#2EE59D]'
                  : isNegative
                  ? 'text-[#F5B942]'
                  : 'text-[#F8FAFC]'
              }`}
            >
              {formatOdds(safeCustomOdds)}
            </span>

            {isModified && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onResetOdds();
                }}
                className="text-[10px] font-mono font-bold text-[#94a3b8] hover:text-[#2EE59D] underline decoration-dotted cursor-pointer transition-colors"
              >
                {isBg ? `Пазар (${formatOdds(marketOdds)})` : `Reset (${formatOdds(marketOdds)})`}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => stepOdds(-0.05, e)}
            aria-label={isBg ? 'Намали коефициента с 0.05' : 'Decrease bookmaker odds by 0.05'}
            className="w-8 h-8 rounded-lg bg-[#0D1E2B] hover:bg-[#142D40] border border-[#1E3648] text-sm font-mono font-black text-[#F8FAFC] hover:text-[#F5B942] transition-colors cursor-pointer flex items-center justify-center shrink-0 active:scale-95"
          >
            −
          </button>

          <input
            type="range"
            min={sliderMin}
            max={sliderMax}
            step={0.01}
            value={clampedSliderVal}
            onChange={(e) => onChangeCustomOdds(Number(parseFloat(e.target.value).toFixed(2)))}
            aria-label={isBg ? 'Коефициент при твоя букмейкър' : 'Your bookmaker decimal odds'}
            className="flex-1 h-1.5 rounded-full appearance-none bg-[#122636] accent-[#2EE59D] cursor-pointer min-w-0"
          />

          <button
            type="button"
            onClick={(e) => stepOdds(0.05, e)}
            aria-label={isBg ? 'Увеличи коефициента с 0.05' : 'Increase bookmaker odds by 0.05'}
            className="w-8 h-8 rounded-lg bg-[#0D1E2B] hover:bg-[#142D40] border border-[#1E3648] text-sm font-mono font-black text-[#F8FAFC] hover:text-[#2EE59D] transition-colors cursor-pointer flex items-center justify-center shrink-0 active:scale-95"
          >
            +
          </button>
        </div>

        {/* Real-Time Recalculated Telemetry Strip: EV % + 0.25x Kelly % */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-[10px] font-mono tabular-nums">
          <div>
            <span className="text-[#8FA3B8] block">{isBg ? 'Реален Fair' : 'Fair No-Vig'}</span>
            <span className="text-xs font-black text-[#F8FAFC]">{formatOdds(fairOdds)}</span>
          </div>
          <div className="text-center">
            <span className="text-[#8FA3B8] block">{isBg ? 'Очакван EV' : 'Live EV %'}</span>
            <span
              className={`text-xs font-black ${
                isPositive ? 'text-[#2EE59D]' : isNegative ? 'text-[#F5B942]' : 'text-[#cbd5e1]'
              }`}
            >
              {liveEvPct >= 0 ? '+' : ''}
              {liveEvPct.toFixed(1)}%
            </span>
          </div>
          <div className="text-right">
            <span className="text-[#8FA3B8] block">0.25x Kelly</span>
            <span
              className={`text-xs font-black ${
                quarterKellyPct > 0 ? 'text-[#2EE59D]' : 'text-[#94a3b8]'
              }`}
            >
              {quarterKellyPct > 0
                ? `${quarterKellyPct.toFixed(2)}%`
                : isBg
                ? '0.00% (Пас)'
                : '0.00% (Skip)'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==========================================================================
   3. 5x5 BIVARIATE POISSON + DIXON-COLES SCORELINE HEATMAP (0-0 TO 4-4) & L5 FORM
   ========================================================================== */
interface ScorelineHeatmapXRayProps {
  homeTeam: string;
  awayTeam: string;
  homeXg: number;
  awayXg: number;
  homeFormL5?: Array<'W' | 'D' | 'L'>;
  awayFormL5?: Array<'W' | 'D' | 'L'>;
  recentMatchesPreview?: string[];
  language: Language;
}

export const ScorelineHeatmapXRay: React.FC<ScorelineHeatmapXRayProps> = ({
  homeTeam,
  awayTeam,
  homeXg,
  awayXg,
  homeFormL5,
  awayFormL5,
  recentMatchesPreview,
  language,
}) => {
  const isBg = language === 'bg';

  const poisson = useMemo(() => {
    const safeH = Math.min(3.4, Math.max(0.4, homeXg || 1.35));
    const safeA = Math.min(3.1, Math.max(0.35, awayXg || 1.1));
    return computePoissonMatrix(safeH, safeA, true);
  }, [homeXg, awayXg]);

  // 5x5 slice (0-0 through 4-4)
  const maxCellProb = useMemo(() => {
    let maxP = 0.01;
    for (let h = 0; h <= 4; h++) {
      for (let a = 0; a <= 4; a++) {
        const p = poisson.matrix[h]?.[a] ?? 0;
        if (p > maxP) maxP = p;
      }
    }
    return maxP;
  }, [poisson]);

  const top3Scores = useMemo(
    () => new Set(poisson.mostLikelyScores.slice(0, 3).map((s) => s.score)),
    [poisson]
  );

  const renderFormRow = (teamName: string, form?: Array<'W' | 'D' | 'L'>) => {
    const letters = Array.isArray(form) && form.length > 0 ? form.slice(0, 5) : [];
    if (letters.length === 0) return null;
    return (
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
        <span className="text-[#cbd5e1] font-sans font-semibold truncate min-w-0">
          {teamName}
        </span>
        <div className="flex items-center gap-1 shrink-0">
          {letters.map((res, idx) => (
            <span
              key={idx}
              className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-black tabular-nums border ${
                res === 'W'
                  ? 'bg-[#2EE59D]/15 border-[#2EE59D]/45 text-[#2EE59D]'
                  : res === 'D'
                  ? 'bg-[#132433] border-[#294257] text-[#cbd5e1]'
                  : 'bg-[#F5B942]/15 border-[#F5B942]/45 text-[#F5B942]'
              }`}
            >
              {res}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3" onClick={(e) => e.stopPropagation()}>
      {/* Header + Model Projections */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono tabular-nums">
        <span className="uppercase tracking-wider font-bold text-[#2EE59D]">
          5×5 BIVARIATE POISSON · DIXON-COLES (0–4)
        </span>
        <span className="text-[#94a3b8]">
          xG <strong className="text-[#F8FAFC]">{homeXg.toFixed(2)}</strong> –{' '}
          <strong className="text-[#F8FAFC]">{awayXg.toFixed(2)}</strong>
        </span>
      </div>

      {/* 5x5 Scoreline Probability Heatmap Grid (0-0 to 4-4) */}
      <div className="w-full overflow-x-auto no-scrollbar">
        <div className="grid grid-cols-[24px_repeat(5,minmax(0,1fr))] gap-1 font-mono text-[10px] tabular-nums min-w-[260px]">
          {/* Top-Left Axis Label */}
          <div className="flex items-center justify-center text-[9px] text-[#64748B] font-bold">
            H\A
          </div>
          {[0, 1, 2, 3, 4].map((a) => (
            <div
              key={`hdr-${a}`}
              className="text-center text-[9px] font-bold text-[#8FA3B8] py-0.5"
            >
              {a}
            </div>
          ))}

          {[0, 1, 2, 3, 4].map((h) => (
            <React.Fragment key={`row-${h}`}>
              <div className="flex items-center justify-center text-[9px] font-bold text-[#8FA3B8]">
                {h}
              </div>
              {[0, 1, 2, 3, 4].map((a) => {
                const prob = poisson.matrix[h]?.[a] ?? 0;
                const pct = prob * 100;
                const intensity = Math.min(1, prob / maxCellProb);
                const scoreKey = `${h}-${a}`;
                const isTop3 = top3Scores.has(scoreKey);

                const bgAlpha = Number((0.05 + intensity * 0.36).toFixed(2));
                const cellBg =
                  intensity >= 0.45
                    ? `rgba(46, 229, 157, ${bgAlpha})`
                    : `rgba(148, 163, 184, ${Number((0.04 + intensity * 0.16).toFixed(2))})`;

                return (
                  <div
                    key={scoreKey}
                    title={`${homeTeam} ${h}–${a} ${awayTeam}: ${pct.toFixed(1)}%`}
                    style={{ backgroundColor: cellBg }}
                    className={`rounded-md py-1 px-0.5 text-center border transition-colors ${
                      isTop3
                        ? 'border-[#2EE59D]/70 text-[#F8FAFC] font-black'
                        : 'border-white/5 text-[#cbd5e1] font-semibold'
                    }`}
                  >
                    <span className="block text-[8px] text-[#94a3b8] leading-none">
                      {h}-{a}
                    </span>
                    <span className="block text-[10px] leading-tight mt-0.5">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Top Scorelines + Compact 1X2 / Over 2.5 / BTTS Model Summary */}
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] font-mono tabular-nums text-[#94a3b8] pt-1 border-t border-white/8">
        <span>
          {isBg ? 'Топ резултати:' : 'Top Scores:'}{' '}
          <strong className="text-[#2EE59D]">
            {poisson.mostLikelyScores
              .slice(0, 3)
              .map((s) => `${s.score} (${(s.prob * 100).toFixed(1)}%)`)
              .join(' · ')}
          </strong>
        </span>
        <span>
          1X2:{' '}
          <strong className="text-[#F8FAFC]">
            {(poisson.homeWinProb * 100).toFixed(0)}/
            {(poisson.drawProb * 100).toFixed(0)}/
            {(poisson.awayWinProb * 100).toFixed(0)}%
          </strong>
        </span>
      </div>

      {/* Real L5 Form Strip (Home & Away) */}
      {((homeFormL5 && homeFormL5.length > 0) || (awayFormL5 && awayFormL5.length > 0)) && (
        <div className="pt-2 border-t border-white/8 space-y-1.5">
          <div className="text-[9px] font-mono font-bold uppercase tracking-wider text-[#8FA3B8]">
            {isBg ? 'Форма L5 (Последни 5 FT мача)' : 'Team L5 Form (Last 5 FT Matches)'}
          </div>
          {renderFormRow(homeTeam, homeFormL5)}
          {renderFormRow(awayTeam, awayFormL5)}
        </div>
      )}

      {/* Optional compact recent FT preview line */}
      {recentMatchesPreview && recentMatchesPreview.length > 0 && (
        <div className="text-[10px] font-mono text-[#64748B] truncate" title={recentMatchesPreview.join(' · ')}>
          {isBg ? 'Последни FT:' : 'Recent FT:'} {recentMatchesPreview.slice(0, 3).join(' · ')}
        </div>
      )}
    </div>
  );
};
