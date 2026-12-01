import { useCallback, useEffect, useRef, useState } from 'react';
import type { Property } from '@shared/types';
import { fetchProperties, LoadError } from '../api';

export interface PropertiesState {
  status: 'loading' | 'success' | 'error';
  /** Last successful result, kept while a new request is in flight. */
  data: Property[] | null;
  /** Query string `data` belongs to. */
  dataQuery: string | null;
  /** Kept during a retry so the error panel (and the focused Retry button) stays put. */
  error: LoadError | null;
}

/**
 * Loads properties for `queryString`. Pass null to pause (e.g. invalid input).
 * Aborts superseded requests and retries automatically when the browser comes
 * back online after an error.
 */
export function useProperties(queryString: string | null) {
  const [state, setState] = useState<PropertiesState>({
    status: 'loading',
    data: null,
    dataQuery: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);
  const statusRef = useRef(state.status);
  statusRef.current = state.status;

  useEffect(() => {
    if (queryString === null) return;
    const controller = new AbortController();
    setState((s) => ({ ...s, status: 'loading' }));

    fetchProperties(queryString, controller.signal)
      .then((data) => setState({ status: 'success', data, dataQuery: queryString, error: null }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const error = err instanceof LoadError ? err : new LoadError('network', String(err));
        setState((s) => ({ ...s, status: 'error', error }));
      });

    return () => controller.abort();
  }, [queryString, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    const onOnline = () => {
      if (statusRef.current === 'error') retry();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [retry]);

  return { ...state, retry };
}
