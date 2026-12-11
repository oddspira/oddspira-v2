import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const WATCHLIST_STORAGE_KEY = 'oddspira_watchlist_v1';

/**
 * Normalizes fixture IDs so "api-12345", "apif-12345", and "12345" resolve to the same watched match
 * across QuickRadar48h (/radar-48h, /) and LiveMatchesBoard (/live).
 */
export function normalizeWatchMatchId(rawId: string | number | undefined | null): string {
  const s = String(rawId || '').trim();
  if (!s) return '';
  const stripped = s.replace(/^(api|apif)-/i, '');
  if (/^\d+$/.test(stripped)) {
    return `api-${stripped}`;
  }
  return s;
}

interface WatchlistContextValue {
  watchlistIds: string[];
  isWatched: (matchId: string | number | undefined | null) => boolean;
  toggleWatch: (matchId: string | number | undefined | null) => void;
  clearWatchlist: () => void;
  count: number;
}

const WatchlistContext = createContext<WatchlistContextValue>({
  watchlistIds: [],
  isWatched: () => false,
  toggleWatch: () => {},
  clearWatchlist: () => {},
  count: 0,
});

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const [watchlistIds, setWatchlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WATCHLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return Array.from(
            new Set(
              parsed
                .map((id) => normalizeWatchMatchId(id))
                .filter(Boolean)
            )
          );
        }
      }
    } catch {
      // ignore localStorage read errors
    }
    return [];
  });

  const persistIds = useCallback((next: string[]) => {
    try {
      localStorage.setItem(WATCHLIST_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore localStorage write errors
    }
  }, []);

  const isWatched = useCallback(
    (matchId: string | number | undefined | null) => {
      const norm = normalizeWatchMatchId(matchId);
      if (!norm) return false;
      return watchlistIds.includes(norm);
    },
    [watchlistIds]
  );

  const toggleWatch = useCallback(
    (matchId: string | number | undefined | null) => {
      const norm = normalizeWatchMatchId(matchId);
      if (!norm) return;
      setWatchlistIds((prev) => {
        const next = prev.includes(norm)
          ? prev.filter((id) => id !== norm)
          : [norm, ...prev].slice(0, 80);
        persistIds(next);
        return next;
      });
    },
    [persistIds]
  );

  const clearWatchlist = useCallback(() => {
    setWatchlistIds([]);
    persistIds([]);
  }, [persistIds]);

  const value = useMemo<WatchlistContextValue>(
    () => ({
      watchlistIds,
      isWatched,
      toggleWatch,
      clearWatchlist,
      count: watchlistIds.length,
    }),
    [watchlistIds, isWatched, toggleWatch, clearWatchlist]
  );

  return (
    <WatchlistContext.Provider value={value}>
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist(): WatchlistContextValue {
  return useContext(WatchlistContext);
}
