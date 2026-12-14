import React from 'react';
import { Radar, Tv, Cpu, ShieldCheck, Wallet } from 'lucide-react';
import { ActiveTab, Language } from '../types';
import { getHomeI18n } from '../utils/homeI18n';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  language: Language;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  language,
}) => {
  const h = getHomeI18n(language).header;

  const items: Array<{
    id: string;
    label: string;
    targetTab: ActiveTab;
    isActive: boolean;
    Icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'radar',
      label: h.mobRadar,
      targetTab: 'radar-48h',
      isActive: activeTab === 'radar-48h' || activeTab === 'dropping-odds',
      Icon: Radar,
    },
    {
      id: 'matches',
      label: h.mobMatches,
      targetTab: 'live',
      isActive: activeTab === 'live' || activeTab === 'matches' || activeTab === 'competitions',
      Icon: Tv,
    },
    {
      id: 'terminal',
      label: h.mobTerminal,
      targetTab: 'analysis',
      isActive:
        activeTab === 'analysis' ||
        activeTab === 'poisson' ||
        activeTab === 'tools' ||
        activeTab === 'calculators',
      Icon: Cpu,
    },
    {
      id: 'verified',
      label: h.mobVerified,
      targetTab: 'recap',
      isActive: activeTab === 'recap' || activeTab === 'vip',
      Icon: ShieldCheck,
    },
    {
      id: 'bets',
      label: h.mobBets,
      targetTab: 'bets',
      isActive: activeTab === 'bets' || activeTab === 'bankroll',
      Icon: Wallet,
    },
  ];

  return (
    <nav
      aria-label={h.mobNavAria}
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[#08131A]/95 backdrop-blur-md border-t border-white/10 shadow-[0_-8px_28px_rgba(0,0,0,0.65)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="grid grid-cols-5 items-stretch min-h-[56px]">
        {items.map(({ id, label, targetTab, isActive, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(targetTab)}
            className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[54px] px-1 transition-colors cursor-pointer select-none ${
              isActive ? 'text-[#2EE59D]' : 'text-[#8f9cae] active:text-[#F8FAFC]'
            }`}
          >
            {isActive && (
              <span
                className="absolute top-0 inset-x-3 h-[2px] bg-[#2EE59D] rounded-b-full"
                aria-hidden="true"
              />
            )}
            <Icon className="w-5 h-5 shrink-0" />
            <span className="text-[10px] font-semibold leading-none tracking-tight whitespace-nowrap">
              {label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
};
