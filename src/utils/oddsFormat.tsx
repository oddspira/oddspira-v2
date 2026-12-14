import React, { createContext, useContext, useState } from 'react';
import { Language } from '../types';

export type OddsFormat = 'DEC' | 'US' | 'UK';

const STORAGE_KEY = 'oddspira_odds_format';

const STANDARD_UK_FRACTIONS: Array<[number, string]> = [
  [1.05, '1/20'],
  [1.08, '1/12'],
  [1.1, '1/10'],
  [1.12, '1/8'],
  [1.14, '1/7'],
  [1.17, '1/6'],
  [1.2, '1/5'],
  [1.22, '2/9'],
  [1.25, '1/4'],
  [1.28, '2/7'],
  [1.3, '3/10'],
  [1.33, '1/3'],
  [1.36, '4/11'],
  [1.4, '2/5'],
  [1.44, '4/9'],
  [1.5, '1/2'],
  [1.53, '8/15'],
  [1.57, '4/7'],
  [1.62, '8/13'],
  [1.67, '4/6'],
  [1.7, '7/10'],
  [1.73, '8/11'],
  [1.75, '3/4'],
  [1.8, '4/5'],
  [1.83, '5/6'],
  [1.85, '17/20'],
  [1.91, '10/11'],
  [1.95, '19/20'],
  [2.0, '1/1'],
  [2.05, '21/20'],
  [2.1, '11/10'],
  [2.15, '23/20'],
  [2.2, '6/5'],
  [2.25, '5/4'],
  [2.3, '13/10'],
  [2.38, '11/8'],
  [2.4, '7/5'],
  [2.5, '6/4'],
  [2.6, '8/5'],
  [2.63, '13/8'],
  [2.7, '17/10'],
  [2.75, '7/4'],
  [2.8, '9/5'],
  [2.88, '15/8'],
  [3.0, '2/1'],
  [3.1, '21/10'],
  [3.2, '11/5'],
  [3.25, '9/4'],
  [3.3, '23/10'],
  [3.4, '12/5'],
  [3.5, '5/2'],
  [3.6, '13/5'],
  [3.75, '11/4'],
  [3.8, '14/5'],
  [4.0, '3/1'],
  [4.2, '16/5'],
  [4.33, '10/3'],
  [4.5, '7/2'],
  [5.0, '4/1'],
  [5.5, '9/2'],
  [6.0, '5/1'],
  [6.5, '11/2'],
  [7.0, '6/1'],
  [7.5, '13/2'],
  [8.0, '7/1'],
  [9.0, '8/1'],
  [10.0, '9/1'],
  [11.0, '10/1'],
  [13.0, '12/1'],
  [15.0, '14/1'],
  [17.0, '16/1'],
  [21.0, '20/1'],
];

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function formatOdds(decimalOdds: number, format: OddsFormat = 'DEC'): string {
  const val = Number(decimalOdds);
  if (!Number.isFinite(val) || val <= 1.0) {
    return format === 'US' ? '-10000' : format === 'UK' ? '1/100' : '1.01';
  }

  if (format === 'DEC') {
    return val.toFixed(2);
  }

  if (format === 'US') {
    if (val >= 2.0) {
      const american = Math.round((val - 1) * 100);
      return `+${american}`;
    }
    const american = -Math.round(100 / Math.max(0.01, val - 1));
    return `${american}`;
  }

  // UK Fractional
  for (const [dec, label] of STANDARD_UK_FRACTIONS) {
    if (Math.abs(val - dec) <= 0.018) {
      return label;
    }
  }
  const net = Math.max(0.01, val - 1);
  if (net >= 10) {
    return `${Math.round(net)}/1`;
  }
  const denom = 20;
  const numer = Math.max(1, Math.round(net * denom));
  const d = gcd(numer, denom);
  return `${numer / d}/${denom / d}`;
}

export function formatOddsWithAt(decimalOdds: number, format: OddsFormat = 'DEC'): string {
  const formatted = formatOdds(decimalOdds, format);
  return format === 'DEC' ? `@${formatted}` : formatted;
}

const LANGUAGE_LOCALE_MAP: Record<Language, string> = {
  bg: 'bg-BG',
  en: 'en-GB',
  es: 'es-ES',
  de: 'de-DE',
  it: 'it-IT',
  pt: 'pt-PT',
  fr: 'fr-FR',
  tr: 'tr-TR',
  pl: 'pl-PL',
  el: 'el-GR',
  ro: 'ro-RO',
  ru: 'ru-RU',
};

export function languageToLocale(language: Language = 'en'): string {
  return LANGUAGE_LOCALE_MAP[language] || 'en-GB';
}

export function formatLocalKickoffTime(
  kickoffIso?: string,
  fallbackStartTime?: string,
  language: Language = 'en'
): string {
  const isBg = language === 'bg';
  const locale = isBg ? 'bg-BG' : language === 'en' ? 'en-GB' : languageToLocale(language);

  if (kickoffIso) {
    const dt = new Date(kickoffIso);
    if (!Number.isNaN(dt.getTime())) {
      const raw = dt.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      return isBg ? raw : raw.replace(/[\s\u00A0\u202F]*ч\.?/gi, '').trim();
    }
  }

  const fallback = String(fallbackStartTime || '').trim();
  const cleaned = fallback.replace(/[\s\u00A0\u202F]*ч\.?/gi, '').trim();
  if (!cleaned) return '--:--';
  return isBg && /^\d{1,2}:\d{2}$/.test(cleaned) ? `${cleaned} ч.` : cleaned;
}

const RELATIVE_AGE_I18N: Record<
  Language,
  { live: string; justNow: string; minAgo: (m: number) => string; hrAgo: (h: number) => string }
> = {
  bg: {
    live: 'На живо',
    justNow: 'На живо · току-що',
    minAgo: (m) => `На живо · преди ${m}м`,
    hrAgo: (h) => `Преди ${h}ч`,
  },
  en: {
    live: 'Live',
    justNow: 'Live · just now',
    minAgo: (m) => `Live · ${m}m ago`,
    hrAgo: (h) => `${h}h ago`,
  },
  es: {
    live: 'En vivo',
    justNow: 'En vivo · ahora mismo',
    minAgo: (m) => `En vivo · hace ${m}m`,
    hrAgo: (h) => `Hace ${h}h`,
  },
  de: {
    live: 'Live',
    justNow: 'Live · gerade eben',
    minAgo: (m) => `Live · vor ${m} Min.`,
    hrAgo: (h) => `Vor ${h} Std.`,
  },
  it: {
    live: 'Live',
    justNow: 'Live · proprio ora',
    minAgo: (m) => `Live · ${m}m fa`,
    hrAgo: (h) => `${h}h fa`,
  },
  pt: {
    live: 'Ao vivo',
    justNow: 'Ao vivo · agora mesmo',
    minAgo: (m) => `Ao vivo · há ${m}m`,
    hrAgo: (h) => `Há ${h}h`,
  },
  fr: {
    live: 'En direct',
    justNow: 'En direct · à l’instant',
    minAgo: (m) => `En direct · il y a ${m}m`,
    hrAgo: (h) => `Il y a ${h}h`,
  },
  tr: {
    live: 'Canlı',
    justNow: 'Canlı · az önce',
    minAgo: (m) => `Canlı · ${m} dk önce`,
    hrAgo: (h) => `${h} sa önce`,
  },
  pl: {
    live: 'Na żywo',
    justNow: 'Na żywo · przed chwilą',
    minAgo: (m) => `Na żywo · ${m} min temu`,
    hrAgo: (h) => `${h} godz. temu`,
  },
  el: {
    live: 'Live',
    justNow: 'Live · μόλις τώρα',
    minAgo: (m) => `Live · πριν ${m} λ.`,
    hrAgo: (h) => `Πριν ${h} ώ.`,
  },
  ro: {
    live: 'Live',
    justNow: 'Live · chiar acum',
    minAgo: (m) => `Live · acum ${m}m`,
    hrAgo: (h) => `Acum ${h}h`,
  },
  ru: {
    live: 'Live',
    justNow: 'Live · только что',
    minAgo: (m) => `Live · ${m} мин. назад`,
    hrAgo: (h) => `${h} ч. назад`,
  },
};

export function formatRelativeCacheAge(
  updatedAtMs?: number,
  language: Language | boolean = 'en'
): string {
  const langKey: Language =
    language === true
      ? 'bg'
      : language === false
      ? 'en'
      : language in RELATIVE_AGE_I18N
      ? language
      : 'en';
  const copy = RELATIVE_AGE_I18N[langKey];

  if (!updatedAtMs || !Number.isFinite(updatedAtMs)) {
    return copy.live;
  }
  const diffMin = Math.max(0, Math.round((Date.now() - updatedAtMs) / 60000));
  if (diffMin <= 1) {
    return copy.justNow;
  }
  if (diffMin < 60) {
    return copy.minAgo(diffMin);
  }
  const hrs = Math.round(diffMin / 60);
  return copy.hrAgo(hrs);
}

interface OddsFormatContextValue {
  format: OddsFormat;
  setFormat: (fmt: OddsFormat) => void;
  oddsFormat: OddsFormat;
  setOddsFormat: (fmt: OddsFormat) => void;
  cycleOddsFormat: () => void;
  formatOdds: (decimalOdds: number) => string;
  formatOddsWithAt: (decimalOdds: number) => string;
  fmtOdds: (decimalOdds: number) => string;
  fmtOddsAt: (decimalOdds: number) => string;
}

const OddsFormatContext = createContext<OddsFormatContextValue>({
  format: 'DEC',
  setFormat: () => {},
  oddsFormat: 'DEC',
  setOddsFormat: () => {},
  cycleOddsFormat: () => {},
  formatOdds: (d) => formatOdds(d, 'DEC'),
  formatOddsWithAt: (d) => formatOddsWithAt(d, 'DEC'),
  fmtOdds: (d) => formatOdds(d, 'DEC'),
  fmtOddsAt: (d) => formatOddsWithAt(d, 'DEC'),
});

export function OddsFormatProvider({ children }: { children: React.ReactNode }) {
  const [oddsFormat, setOddsFormatState] = useState<OddsFormat>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'DEC' || saved === 'US' || saved === 'UK') {
        return saved;
      }
    } catch {
      // ignore localStorage read errors
    }
    return 'DEC';
  });

  const setOddsFormat = (fmt: OddsFormat) => {
    setOddsFormatState(fmt);
    try {
      localStorage.setItem(STORAGE_KEY, fmt);
    } catch {
      // ignore localStorage write errors
    }
  };

  const cycleOddsFormat = () => {
    const next: OddsFormat =
      oddsFormat === 'DEC' ? 'US' : oddsFormat === 'US' ? 'UK' : 'DEC';
    setOddsFormat(next);
  };

  const fmt = (d: number) => formatOdds(d, oddsFormat);
  const fmtAt = (d: number) => formatOddsWithAt(d, oddsFormat);

  const value: OddsFormatContextValue = {
    format: oddsFormat,
    setFormat: setOddsFormat,
    oddsFormat,
    setOddsFormat,
    cycleOddsFormat,
    formatOdds: fmt,
    formatOddsWithAt: fmtAt,
    fmtOdds: fmt,
    fmtOddsAt: fmtAt,
  };

  return (
    <OddsFormatContext.Provider value={value}>
      {children}
    </OddsFormatContext.Provider>
  );
}

export function useOddsFormat(): OddsFormatContextValue {
  return useContext(OddsFormatContext);
}
