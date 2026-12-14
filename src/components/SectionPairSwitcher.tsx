import React from 'react';
import { ActiveTab, Language } from '../types';
import { getHomeI18n } from '../utils/homeI18n';

interface SectionPairSwitcherProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  language: Language;
}

export const SectionPairSwitcher: React.FC<SectionPairSwitcherProps> = ({
  activeTab,
  setActiveTab,
  language,
}) => {
  const h = getHomeI18n(language).header;

  let pair: Array<{ tab: ActiveTab; label: string }> | null = null;

  if (activeTab === 'radar-48h' || activeTab === 'dropping-odds') {
    pair = [
      { tab: 'radar-48h', label: h.radar48h },
      { tab: 'dropping-odds', label: h.droppingOdds },
    ];
  } else if (activeTab === 'live' || activeTab === 'matches' || activeTab === 'competitions') {
    pair = [
      { tab: 'live', label: h.liveFixtures },
      { tab: 'competitions', label: h.leagues },
    ];
  } else if (
    activeTab === 'analysis' ||
    activeTab === 'poisson' ||
    activeTab === 'tools' ||
    activeTab === 'calculators'
  ) {
    pair = [
      { tab: 'analysis', label: h.masterAnalysis },
      { tab: 'tools', label: h.calculators },
    ];
  } else if (activeTab === 'recap' || activeTab === 'vip') {
    pair = [
      { tab: 'recap', label: h.dailyRecap },
      { tab: 'vip', label: h.trackRecordVip },
    ];
  }

  if (!pair) return null;

  return (
    <div className="mb-4 flex items-center">
      <div className="inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-xl bg-[#08131A] border border-white/10">
        {pair.map((item) => {
          const active =
            activeTab === item.tab ||
            (item.tab === 'live' && activeTab === 'matches') ||
            (item.tab === 'analysis' && activeTab === 'poisson') ||
            (item.tab === 'tools' && activeTab === 'calculators');

          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => setActiveTab(item.tab)}
              className={`flex-1 sm:flex-initial min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#2EE59D] text-[#08131A]'
                  : 'text-[#94a3b8] hover:text-[#F8FAFC] hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
