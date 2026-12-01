import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { SponsorBanner } from '../components/SponsorBanner';
import { PropertyCard } from '../components/PropertyCard';
import { renderWithRouter } from '../test/render';
import { featuredProperty, previewSponsor, sponsor } from '../test/fixtures';
import { flushEvents, VIEWABLE_MS } from './tracking';

const PV = '0b6f5f4e-1c2d-4e3f-8a9b-0c1d2e3f4a5b';

/** Controllable IntersectionObserver: call `show(ratio)` to simulate scrolling. */
let observers: { cb: IntersectionObserverCallback; el?: Element }[] = [];
function show(ratio: number) {
  act(() => {
    for (const o of observers) {
      o.cb(
        [{ isIntersecting: ratio > 0, intersectionRatio: ratio, target: o.el } as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    }
  });
}

let fetchMock: Mock;
const sentEvents = () =>
  fetchMock.mock.calls
    .filter(([u]) => String(u).endsWith('/events'))
    .flatMap(([, init]) => JSON.parse(init.body).events);

beforeEach(() => {
  vi.useFakeTimers();
  observers = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      private entry: { cb: IntersectionObserverCallback; el?: Element };
      constructor(cb: IntersectionObserverCallback) {
        this.entry = { cb };
        observers.push(this.entry);
      }
      observe(el: Element) {
        this.entry.el = el;
      }
      disconnect() {
        observers = observers.filter((o) => o !== this.entry);
      }
    }
  );
  fetchMock = vi.fn(() => Promise.resolve({ ok: true, status: 202, json: async () => ({}) }));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('impression tracking', () => {
  it('counts a sponsor once it is at least 50% visible for 1 second', () => {
    renderWithRouter(<SponsorBanner sponsor={sponsor} pageViewId={PV} />);
    show(0.6);
    act(() => vi.advanceTimersByTime(VIEWABLE_MS));
    act(() => flushEvents());
    expect(sentEvents()).toEqual([
      { kind: 'impression', subjectType: 'sponsor', subjectId: 'spon-01', placement: 'header', pageViewId: PV },
    ]);
  });

  it('does not count a placement scrolled away before 1 second', () => {
    renderWithRouter(<SponsorBanner sponsor={sponsor} pageViewId={PV} />);
    show(0.6);
    act(() => vi.advanceTimersByTime(VIEWABLE_MS - 200));
    show(0);
    act(() => vi.advanceTimersByTime(VIEWABLE_MS));
    act(() => flushEvents());
    expect(sentEvents()).toEqual([]);
  });

  it('does not count less than 50% visibility', () => {
    renderWithRouter(<SponsorBanner sponsor={sponsor} pageViewId={PV} />);
    show(0.3);
    act(() => vi.advanceTimersByTime(VIEWABLE_MS * 2));
    act(() => flushEvents());
    expect(sentEvents()).toEqual([]);
  });

  it('sends batched events automatically after a short delay', () => {
    renderWithRouter(<PropertyCard property={featuredProperty} isFavorite={false} onToggleFavorite={() => {}} pageViewId={PV} />);
    show(1);
    act(() => vi.advanceTimersByTime(VIEWABLE_MS + 2000));
    expect(sentEvents()).toEqual([
      { kind: 'impression', subjectType: 'property', subjectId: 'prop-104', placement: 'grid', pageViewId: PV },
    ]);
  });

  it('never tracks previews, and their CTA goes straight to the target', () => {
    renderWithRouter(<SponsorBanner sponsor={previewSponsor} pageViewId={PV} />);
    expect(observers).toHaveLength(0);
    expect(screen.getByRole('link')).toHaveAttribute('href', 'https://example.com/apex');
    expect(screen.getByText(/Preview: not live yet/)).toBeVisible();
  });

  it.each([
    ['Global Privacy Control', 'globalPrivacyControl', true],
    ['Do Not Track', 'doNotTrack', '1'],
    ['automated browsers (navigator.webdriver)', 'webdriver', true],
  ])('does not track with %s', (_label, prop, value) => {
    Object.defineProperty(navigator, prop, { value, configurable: true });
    try {
      renderWithRouter(<SponsorBanner sponsor={sponsor} pageViewId={PV} />);
      show(1);
      act(() => vi.advanceTimersByTime(VIEWABLE_MS));
      act(() => flushEvents());
      expect(sentEvents()).toEqual([]);
    } finally {
      delete (navigator as unknown as Record<string, unknown>)[prop];
    }
  });
});

describe('click tracking', () => {
  it('routes the sponsor CTA through the counting redirect with the page-view id', () => {
    renderWithRouter(<SponsorBanner sponsor={sponsor} pageViewId={PV} />);
    expect(screen.getByRole('link')).toHaveAttribute('href', `/api/go/sponsor/spon-01?pv=${PV}`);
  });

  it('records a click when a listing card is opened', () => {
    renderWithRouter(<PropertyCard property={featuredProperty} isFavorite={false} onToggleFavorite={() => {}} pageViewId={PV} />);
    fireEvent.click(screen.getByRole('link', { name: featuredProperty.title }));
    act(() => flushEvents());
    expect(sentEvents()).toEqual([
      { kind: 'click', subjectType: 'property', subjectId: 'prop-104', placement: 'grid', pageViewId: PV },
    ]);
  });
});
