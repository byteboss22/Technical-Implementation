import { useEffect, useRef, useState } from 'react';
import { useNavigationType, useSearchParams } from 'react-router-dom';
import { useDebouncedValue } from './useDebouncedValue';
import {
  isValid,
  parseFilters,
  toQueryString,
  validateFilters,
  type FilterValues,
} from '../lib/filters';

const FILTER_KEYS = ['minPrice', 'propertyType'] as const;

/** The filter part of a URL search string, normalised (other params ignored). */
function filterQueryOf(params: URLSearchParams) {
  return toQueryString(parseFilters(params.toString()));
}

/**
 * Filter state for the listings page:
 * - seeded from the URL, and follows back/forward navigation
 * - `applied` is debounced; `errors` come from it so they don't flash mid-typing
 * - `queryString` is null while input is invalid (keep the last good results)
 * - the applied query is mirrored into the URL with replace, keeping any
 *   other params such as ?sponsorPreview
 */
export function useFilters(debounceMs: number) {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = filterQueryOf(searchParams);
  const [filters, setFilters] = useState<FilterValues>(() => parseFilters(urlQuery));
  const lastWritten = useRef(urlQuery);

  // URL changed by back/forward (POP) or a link (PUSH): adopt it. Our own
  // writes are REPLACE navigations and must be ignored: the router can deliver
  // an older write after the user has typed more, which would wipe their input.
  const navigationType = useNavigationType();
  useEffect(() => {
    if (navigationType === 'REPLACE') return;
    if (urlQuery !== lastWritten.current) {
      lastWritten.current = urlQuery;
      setFilters(parseFilters(urlQuery));
    }
  }, [urlQuery, navigationType]);

  const applied = useDebouncedValue(filters, debounceMs);
  const errors = validateFilters(applied);
  const queryString = isValid(applied) ? toQueryString(applied) : null;

  useEffect(() => {
    if (queryString === null || queryString === lastWritten.current) return;
    lastWritten.current = queryString;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        FILTER_KEYS.forEach((k) => next.delete(k));
        new URLSearchParams(queryString).forEach((v, k) => next.set(k, v));
        return next;
      },
      // replace: each debounced keystroke shouldn't add a Back-button entry
      { replace: true, preventScrollReset: true }
    );
  }, [queryString, setSearchParams]);

  return { filters, setFilters, errors, queryString };
}
