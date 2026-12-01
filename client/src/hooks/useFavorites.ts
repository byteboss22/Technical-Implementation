import { useCallback, useEffect, useState } from 'react';

export const FAVORITES_KEY = 'neighborhood-homes:favorites:v1';

function readStored(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FAVORITES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set(); // storage blocked (private mode, policy) or corrupt JSON
  }
}

function writeStored(ids: Set<string>): boolean {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify([...ids]));
    return true;
  } catch {
    return false;
  }
}

/**
 * Favorites persisted to localStorage, falling back to in-memory state when
 * storage is unavailable (`persisted` tells the UI which). Stays in sync
 * across tabs via the `storage` event.
 */
export function useFavorites() {
  const [favorites, setFavorites] = useState<Set<string>>(readStored);
  const [persisted, setPersisted] = useState(true);

  useEffect(() => {
    setPersisted(writeStored(favorites));
  }, [favorites]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === FAVORITES_KEY) setFavorites(readStored());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return { favorites, toggleFavorite, persisted };
}
