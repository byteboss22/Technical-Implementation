import type {
  LeadRequest,
  Property,
  PropertyDetail,
  Sponsor,
  SponsorPlacement,
} from '@shared/types';

export const API_BASE: string = import.meta.env.VITE_API_BASE_URL ?? '/api';

export type LoadErrorKind = 'offline' | 'network' | 'server' | 'not-found';

export class LoadError extends Error {
  readonly kind: LoadErrorKind;
  constructor(kind: LoadErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, init);
  } catch (err) {
    if (init.signal?.aborted) throw err;
    // fetch only rejects on network failure; tell "offline" apart from "server unreachable"
    throw new LoadError(navigator.onLine ? 'network' : 'offline', 'Request failed');
  }
  if (res.status === 404) throw new LoadError('not-found', 'Not found');
  if (!res.ok) {
    let message = `Server responded with ${res.status}`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body?.error) message = body.error;
    } catch {
      // non-JSON error body
    }
    throw new LoadError('server', message);
  }
  return res.json() as Promise<T>;
}

export function fetchProperties(queryString: string, signal?: AbortSignal) {
  return request<Property[]>(`/properties${queryString ? `?${queryString}` : ''}`, { signal });
}

export function fetchProperty(id: string, signal?: AbortSignal) {
  return request<PropertyDetail>(`/properties/${encodeURIComponent(id)}`, { signal });
}

export function fetchSponsor(placement: SponsorPlacement = 'header', signal?: AbortSignal) {
  return request<Sponsor>(`/sponsors?placement=${placement}`, { signal });
}

/** A prospect's draft callout, from an outreach preview link. */
export function fetchSponsorPreview(token: string, signal?: AbortSignal) {
  return request<Sponsor>(`/sponsors/preview/${encodeURIComponent(token)}`, { signal });
}

/** Sponsor CTA href: a counting redirect to the sponsor's UTM-tagged URL. */
export function sponsorClickUrl(sponsor: Sponsor, pageViewId: string) {
  if (sponsor.preview) return sponsor.targetUrl; // previews are never counted
  return `${API_BASE}/go/sponsor/${encodeURIComponent(sponsor.id)}?pv=${pageViewId}`;
}

export function sendLead(lead: LeadRequest) {
  return request<{ ok: true; agentName?: string }>('/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
  });
}
