import { useEffect, useMemo, type RefObject } from 'react';
import type { TrackEvent } from '@shared/types';
import { API_BASE } from '../api';

/**
 * Privacy-friendly partner analytics (Marketing Phase 5).
 * - No cookies, no storage, no personal data: each page view gets a random ID
 *   used only to count unique clicks.
 * - Off when the browser sends Global Privacy Control or Do Not Track.
 * - An impression counts once per page view, when at least half the placement
 *   is on screen for one second (the common viewability standard).
 */

export function trackingAllowed(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  // navigator.webdriver: automated browsers (test runners, audit tools). New
  // headless Chrome has a normal user agent, so the server's bot filter can't
  // catch it; partners must never be billed on our own audit traffic.
  return !(nav.globalPrivacyControl === true || nav.doNotTrack === '1' || nav.webdriver === true);
}

export function newPageViewId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // RFC 4122 v4 fallback for non-secure contexts
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** A fresh page-view ID for each mount of a page component. */
export function usePageViewId(): string {
  return useMemo(() => newPageViewId(), []);
}

const MAX_BATCH = 25;
let queue: TrackEvent[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
const seen = new Set<string>();

export function flushEvents() {
  if (timer) clearTimeout(timer);
  timer = undefined;
  while (queue.length) {
    const batch = queue.splice(0, MAX_BATCH);
    const body = JSON.stringify({ events: batch });
    const url = `${API_BASE}/events`;
    const sent =
      typeof navigator.sendBeacon === 'function' &&
      navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
    if (!sent) {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => undefined); // analytics must never break the page
    }
  }
}

if (typeof window !== 'undefined') {
  // Last chance to send queued impressions when the tab is hidden or closed.
  window.addEventListener('pagehide', flushEvents);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushEvents();
  });
}

/** Queues an event; the same kind/subject is only sent once per page view. */
export function track(event: TrackEvent) {
  if (!trackingAllowed()) return;
  const key = `${event.pageViewId}:${event.kind}:${event.subjectType}:${event.subjectId}`;
  if (seen.has(key)) return;
  seen.add(key);
  queue.push(event);
  if (!timer) timer = setTimeout(flushEvents, 2000);
}

/** Test helper. */
export function resetTracking() {
  queue = [];
  seen.clear();
  if (timer) clearTimeout(timer);
  timer = undefined;
}

export const VIEWABLE_RATIO = 0.5;
export const VIEWABLE_MS = 1000;

/**
 * Records one impression for `subject` once `ref` has been at least 50%
 * visible for 1 second. Pass `subject: null` to disable (e.g. previews).
 */
export function useImpression(
  ref: RefObject<Element | null>,
  subject: Omit<TrackEvent, 'kind'> | null
) {
  const key = subject && `${subject.pageViewId}:${subject.subjectType}:${subject.subjectId}`;
  useEffect(() => {
    const el = ref.current;
    if (!el || !subject || typeof IntersectionObserver === 'undefined') return;
    let dwell: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio >= VIEWABLE_RATIO) {
          dwell ??= setTimeout(() => {
            track({ kind: 'impression', ...subject });
            observer.disconnect();
          }, VIEWABLE_MS);
        } else if (dwell) {
          clearTimeout(dwell);
          dwell = undefined;
        }
      },
      { threshold: [0, VIEWABLE_RATIO, 1] }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      if (dwell) clearTimeout(dwell);
    };
    // `key` captures every field of `subject` that matters
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, key]);
}
