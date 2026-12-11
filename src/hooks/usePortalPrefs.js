import { useState, useCallback } from 'react';

const FAV_KEY = 'pjgs.portal.favorites.v1';
const RECENT_KEY = 'pjgs.portal.recent.v1';

function safeReadArray(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function safeWriteArray(key, arr) {
  try {
    window.localStorage.setItem(key, JSON.stringify(arr));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function usePortalPrefs() {
  const [favorites, setFavorites] = useState(() => safeReadArray(FAV_KEY));
  const [recent, setRecent] = useState(() => safeReadArray(RECENT_KEY));

  const toggleFavorite = useCallback((slug) => {
    setFavorites((prev) => {
      const next = prev.includes(slug) ? prev.filter((id) => id !== slug) : [slug, ...prev];
      safeWriteArray(FAV_KEY, next);
      return next;
    });
  }, []);

  const recordRecent = useCallback((slug) => {
    setRecent((prev) => {
      const next = [slug, ...prev.filter((id) => id !== slug)].slice(0, 6);
      safeWriteArray(RECENT_KEY, next);
      return next;
    });
  }, []);

  return { favorites, recent, toggleFavorite, recordRecent };
}
