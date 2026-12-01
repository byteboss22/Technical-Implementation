import { useEffect, useState } from 'react';
import { parseFilters, type FilterValues } from '../lib/filters';

/** Filter state seeded from the URL; follows back/forward navigation. */
export function useUrlFilters() {
  const [filters, setFilters] = useState<FilterValues>(() => parseFilters(window.location.search));

  useEffect(() => {
    const onPopState = () => setFilters(parseFilters(window.location.search));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return [filters, setFilters] as const;
}

/**
 * Mirrors the applied query string into the address bar. Uses replaceState so
 * each debounced keystroke doesn't add a Back-button entry.
 */
export function useSyncQueryToUrl(queryString: string | null) {
  useEffect(() => {
    if (queryString === null) return; // invalid input: leave the URL on the last good query
    const { pathname, search, hash } = window.location;
    const next = queryString ? `?${queryString}` : '';
    if (next !== search) {
      window.history.replaceState(window.history.state, '', `${pathname}${next}${hash}`);
    }
  }, [queryString]);
}
