import { ActiveTab, Language } from '../types';
import { HeroLeftSection, heroTranslations } from './HeroLeftSection';

interface HeroShowcaseProps {
  language: Language;
  setActiveTab: (tab: ActiveTab) => void;
  onOpenArchitecture?: () => void;
  onOpenSearch?: () => void;
}

export function HeroShowcase({
  language,
  setActiveTab,
  onOpenSearch,
}: HeroShowcaseProps) {
  const isBg = language === 'bg';

  const entryDoors: Array<{
    id: ActiveTab;
    tag: string;
    title: string;
    desc: string;
    primary?: boolean;
  }> = isBg
    ? [
        {
          id: 'radar-48h',
          tag: '48H RADAR · LIVE',
          title: '48-Hour Quick Radar',
          desc: 'Топ серии от последните 10 мача, Bivariate Poisson вероятности и Data Traps.',
          primary: true,
        },
        {
          id: 'recap',
          tag: 'VERIFIED LEDGER',
          title: '24ч Верифициран Одит',
          desc: 'Пълна прозрачност с реални FT резултати — всеки HIT и всеки MISS.',
        },
        {
          id: 'analysis',
          tag: 'QUANT TERMINAL',
          title: 'Quant Match Terminal',
          desc: 'Bivariate Poisson, Dixon-Coles матрица, Shin No-Vig и Fractional Kelly.',
        },
      ]
    : [
        {
          id: 'radar-48h',
          tag: '48H RADAR · LIVE',
          title: '48-Hour Quick Radar',
          desc: 'Top Last-10 streaks, Bivariate Poisson probabilities & Data Trap warnings.',
          primary: true,
        },
        {
          id: 'recap',
          tag: 'VERIFIED LEDGER',
          title: '24h Verified Recap',
          desc: 'Full FT transparency: every HIT and MISS logged with closing prices.',
        },
        {
          id: 'analysis',
          tag: 'QUANT TERMINAL',
          title: 'Quant Match Terminal',
          desc: 'Bivariate Poisson, Dixon-Coles matrix, Shin No-Vig & Kelly sizing.',
        },
      ];

  return (
    <section className="relative overflow-hidden border-b border-[#182633] bg-[#08131A] py-5 sm:py-7 lg:py-8">
      {/* Subtle quant grid backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 15%, rgba(46, 229, 157, 0.14) 0%, transparent 58%), radial-gradient(rgba(248, 250, 252, 0.08) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 28px 28px',
        }}
        aria-hidden="true"
      />

      <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* Top Institutional Badge */}
        <div className="select-none">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2EE59D]/10 border border-[#2EE59D]/30 text-[11px] font-mono font-bold tracking-wider text-[#2EE59D] uppercase w-fit">
            <span aria-hidden="true">⚙</span>
            <span>
              {heroTranslations[language as keyof typeof heroTranslations]?.badge ||
                heroTranslations.en.badge}
            </span>
          </div>
        </div>

        {/* 2-Column Hero Grid: Text Left + 3D Workstation hidden on mobile/tablet (hidden lg:flex) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between h-full">
            <HeroLeftSection
              language={language}
              showBadge={false}
              className="h-full"
              onFindMatches={() => setActiveTab('radar-48h')}
              onLaunchSimulator={() => setActiveTab('analysis')}
              onHowItWorks={() => setActiveTab('learn')}
              onOpenSearch={onOpenSearch}
            />
          </div>

          {/* Right Column: Workstation illustration visible ONLY on lg+ desktops */}
          <div className="hidden lg:flex lg:col-span-5 relative w-full h-full min-h-[245px] flex-col">
            <div
              className="pointer-events-none absolute -inset-3 rounded-3xl bg-[#2EE59D]/10 blur-2xl opacity-55"
              aria-hidden="true"
            />
            <div className="relative w-full h-full min-h-[245px] rounded-2xl border border-[#2EE59D]/25 bg-[#08131A] shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden select-none pointer-events-none flex items-center justify-center">
              <img
                src="/assets/aistudio/hero_workstation.webp"
                alt="Oddspira Quantitative Football Analytics Terminal"
                loading="eager"
                fetchPriority="high"
                decoding="sync"
                className="w-full h-full object-cover object-center rounded-2xl block"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/assets/aistudio/image_ad44ddcf.png';
                }}
              />
              <div className="absolute inset-0 rounded-2xl border border-white/10" />
            </div>
          </div>
        </div>

        {/* 3 Quick Action "Entry Door" Cards — Immediate 5-Second Orientation */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {entryDoors.map((door) => (
            <button
              key={door.id}
              type="button"
              onClick={() => setActiveTab(door.id)}
              className={`group text-left rounded-xl p-4 border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
                door.primary
                  ? 'bg-[#0C1F27] border-[#2EE59D]/45 hover:border-[#2EE59D] hover:bg-[#0F2730]'
                  : 'bg-[#0B1923] border-[#1A2E3E] hover:border-[#2EE59D]/50 hover:bg-[#0F212E]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-mono font-bold uppercase tracking-wider ${
                    door.primary ? 'text-[#2EE59D]' : 'text-[#8FA3B8] group-hover:text-[#2EE59D]'
                  }`}
                >
                  {door.tag}
                </span>
                <span
                  className={`text-sm font-mono font-bold transition-transform group-hover:translate-x-0.5 ${
                    door.primary ? 'text-[#2EE59D]' : 'text-[#64748B] group-hover:text-[#2EE59D]'
                  }`}
                >
                  →
                </span>
              </div>
              <div>
                <h2 className="text-sm sm:text-[15px] font-bold text-[#F8FAFC] leading-snug">
                  {door.title}
                </h2>
                <p className="text-xs text-[#8FA3B8] mt-1 leading-relaxed">
                  {door.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
