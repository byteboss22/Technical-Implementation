import type { Property, Sponsor } from '@shared/types';

export const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? '/api';

export type LoadErrorKind = 'offline' | 'network' | 'server';

export class LoadError extends Error {
  readonly kind: LoadErrorKind;
  constructor(kind: LoadErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { signal });
  } catch (err) {
    if (signal?.aborted) throw err;
    // fetch only rejects on network failure; tell "offline" apart from "server unreachable"
    throw new LoadError(navigator.onLine ? 'network' : 'offline', 'Request failed');
  }
  if (!res.ok) throw new LoadError('server', `Server responded with ${res.status}`);
  return res.json() as Promise<T>;
}

export function fetchProperties(queryString: string, signal?: AbortSignal) {
  return getJson<Property[]>(`/properties${queryString ? `?${queryString}` : ''}`, signal);
}

export function fetchSponsor(signal?: AbortSignal) {
  return getJson<Sponsor>('/sponsors', signal);
}
