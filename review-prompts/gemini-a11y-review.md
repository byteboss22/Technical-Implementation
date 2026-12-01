You are an accessibility specialist reviewing a React listing page for assistive-technology behaviour (VoiceOver, NVDA, JAWS, TalkBack, keyboard-only users, voice control, 200–400% zoom). Review only the code I paste. Focus on edge cases automated tools miss: live-region timing (a `role="status"` count that updates after a 300 ms debounce; a field error inside an always-rendered `aria-live="polite"` region), focus management when the empty/error panel is replaced by results, `aria-pressed` toggle buttons named "Favorite <title>", `aria-disabled` on a retrying button, the stretched-link card pattern with screen-reader browse modes, the "Sponsored" landmark naming, `type="number"` inputs with screen readers and voice control, reduced motion, and reflow at 320 CSS px. For each issue give the AT/browser pairing affected, the WCAG 2.1 criterion, how to reproduce it, and a fix. Say "no issue" where behaviour is correct.

The code to review follows.

## client/src/App.tsx

```tsx
import { useEffect, useRef, useState } from 'react';
import type { Sponsor } from '@shared/types';
import { fetchSponsor } from './api';
import { PropertyCard } from './components/PropertyCard';
import { SponsorBanner } from './components/SponsorBanner';
import { SearchFilters } from './components/SearchFilters';
import { EmptyState, ErrorState } from './components/LoadStates';
import { useDebouncedValue } from './hooks/useDebouncedValue';
import { useFavorites } from './hooks/useFavorites';
import { useProperties, type PropertiesState } from './hooks/useProperties';
import { useSyncQueryToUrl, useUrlFilters } from './hooks/useUrlFilters';
import { DEFAULT_FILTERS, isValid, toQueryString, validateFilters } from './lib/filters';

export const DEBOUNCE_MS = 300;

/** Text for the polite live region. Loading isn't announced once results exist. */
export function describeResults({ status, data, dataQuery, error }: PropertiesState): string {
  if (status !== 'success' && error) {
    return error.kind === 'offline'
      ? "You're offline. Properties couldn't be loaded."
      : "Properties couldn't be loaded.";
  }
  if (!data) return 'Loading properties…';
  const n = data.length;
  const noun = n === 1 ? 'property' : 'properties';
  if (dataQuery) {
    return n === 0
      ? 'No properties match your filters.'
      : `Showing ${n} ${noun} matching your filters.`;
  }
  return n === 0 ? 'No properties are listed right now.' : `Showing all ${n} ${noun}.`;
}

export default function App({ debounceMs = DEBOUNCE_MS }: { debounceMs?: number }) {
  const [filters, setFilters] = useUrlFilters();
  const errors = validateFilters(filters);
  const applied = useDebouncedValue(filters, debounceMs);
  // null = invalid input: keep showing the last good results instead of refetching
  const queryString = isValid(applied) ? toQueryString(applied) : null;
  useSyncQueryToUrl(queryString);

  const properties = useProperties(queryString);
  const { status, data, error, retry } = properties;
  const { favorites, toggleFavorite, persisted } = useFavorites();
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);

  // When the panel holding focus (empty/error) is replaced by results, move
  // focus to the Listings heading instead of letting it fall to <body>.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusHeadingOnResult = useRef(false);
  useEffect(() => {
    if (status === 'success' && focusHeadingOnResult.current) {
      focusHeadingOnResult.current = false;
      headingRef.current?.focus();
    }
  }, [status, data]);

  useEffect(() => {
    const controller = new AbortController();
    fetchSponsor(controller.signal)
      .then(setSponsor)
      .catch(() => setSponsor(null)); // ads are optional: hide on failure
    return () => controller.abort();
  }, []);

  const loading = status === 'loading';
  const showError = status !== 'success' && error !== null;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2"
      >
        Skip to listings
      </a>

      <header className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-4">
          <h1 className="text-2xl font-bold">Neighborhood Homes</h1>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_18rem]">
        <main id="main" tabIndex={-1} className="flex flex-col gap-6">
          <SearchFilters value={filters} onChange={setFilters} errors={errors} />

          <section aria-labelledby="listings-heading" aria-busy={loading}>
            <h2
              id="listings-heading"
              ref={headingRef}
              tabIndex={-1}
              className="text-xl font-semibold"
            >
              Listings
            </h2>
            <p role="status" className="mb-4 mt-1 text-muted">
              {describeResults(properties)}
            </p>
            {!persisted && (
              <p className="mb-4 text-sm text-muted">
                Your browser is blocking storage, so favorites will only last until you leave
                this page.
              </p>
            )}

            {showError ? (
              <ErrorState
                kind={error.kind}
                retrying={loading}
                onRetry={() => {
                  focusHeadingOnResult.current = true;
                  retry();
                }}
              />
            ) : data && data.length === 0 ? (
              <EmptyState
                onClear={() => {
                  focusHeadingOnResult.current = true;
                  setFilters(DEFAULT_FILTERS);
                }}
              />
            ) : (
              <ul
                className={`grid gap-6 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}
              >
                {data?.map((p) => (
                  <li key={p.id}>
                    <PropertyCard
                      property={p}
                      isFavorite={favorites.has(p.id)}
                      onToggleFavorite={toggleFavorite}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>

        {sponsor && (
          <div>
            <SponsorBanner sponsor={sponsor} />
          </div>
        )}
      </div>
    </>
  );
}
```

## client/src/components/PropertyCard.tsx

```tsx
import { useId } from 'react';
import type { Property } from '@shared/types';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const number = new Intl.NumberFormat('en-US');

export interface PropertyCardProps {
  property: Property;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  /** Heading level for the card title; default h3 (cards sit under an h2 "Listings"). */
  headingLevel?: 'h2' | 'h3' | 'h4';
}

/**
 * Whole card is clickable via the title link's ::after overlay (one link, one
 * tab stop, one sensible accessible name). The favorite button sits above the
 * overlay (z-10) so it stays an independent control.
 */
export function PropertyCard({
  property,
  isFavorite,
  onToggleFavorite,
  headingLevel: Heading = 'h3',
}: PropertyCardProps) {
  const titleId = useId();
  const { id, title, address, price, bedrooms, bathrooms, squareFeet, imageUrl, imageAlt } =
    property;

  return (
    <article
      aria-labelledby={titleId}
      className="relative flex h-full flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <img
        src={imageUrl}
        alt={imageAlt}
        width={800}
        height={600}
        loading="lazy"
        className="aspect-[4/3] w-full object-cover"
      />

      <div className="flex flex-1 flex-col gap-2 p-4">
        <Heading id={titleId} className="text-lg font-semibold leading-snug">
          <a
            href={`/properties/${id}`}
            className="text-brand underline-offset-2 after:absolute after:inset-0 after:content-[''] hover:text-brand-hover hover:underline"
          >
            {title}
          </a>
        </Heading>

        <p className="text-xl font-bold">{currency.format(price)}</p>

        <p className="text-muted">
          {address.street}, {address.city}, {address.state} {address.zipCode}
        </p>

        <ul aria-label="Home details" className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <li>{bedrooms} {bedrooms === 1 ? 'bed' : 'beds'}</li>
          <li>{bathrooms} {bathrooms === 1 ? 'bath' : 'baths'}</li>
          <li>{number.format(squareFeet)} sq ft</li>
        </ul>
      </div>

      <button
        type="button"
        aria-pressed={isFavorite}
        aria-label={`Favorite ${title}`}
        onClick={() => onToggleFavorite(id)}
        className="absolute right-3 top-3 z-10 inline-flex min-h-target min-w-target items-center justify-center rounded-full bg-white/95 shadow ring-1 ring-slate-300 hover:bg-white"
      >
        <svg
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
          className={`h-6 w-6 ${isFavorite ? 'fill-favorite text-favorite' : 'fill-none text-ink'}`}
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinejoin="round"
            d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3.2 5 6.6 5c2 0 3.6 1.1 4.4 2.6h2C13.8 6.1 15.4 5 17.4 5c3.4 0 5.6 3.4 4.2 6.7C19.5 16.4 12 21 12 21z"
          />
        </svg>
      </button>
    </article>
  );
}
```

## client/src/components/SponsorBanner.tsx

```tsx
import { useId } from 'react';
import type { Sponsor } from '@shared/types';

export interface SponsorBannerProps {
  sponsor: Sponsor;
}

/**
 * Complementary landmark, named "Sponsored <business>" so screen reader users
 * can tell paid content apart from listings before they reach the link.
 */
export function SponsorBanner({ sponsor }: SponsorBannerProps) {
  const tagId = useId();
  const headingId = useId();
  const { businessName, headline, ctaText, targetUrl, logoUrl, logoAlt } = sponsor;

  return (
    <aside
      aria-labelledby={`${tagId} ${headingId}`}
      className="flex flex-col gap-4 rounded-lg border border-sponsor-border bg-sponsor-bg p-4 sm:flex-row sm:items-center"
    >
      <img
        src={logoUrl}
        alt={logoAlt}
        width={64}
        height={64}
        className="h-16 w-16 shrink-0 rounded object-cover"
      />

      <div className="flex-1">
        <p id={tagId} className="text-xs font-semibold uppercase tracking-wide text-sponsor-label">
          Sponsored
        </p>
        <h2 id={headingId} className="text-lg font-semibold">
          {businessName}
        </h2>
        <p>{headline}</p>
      </div>

      <a
        href={targetUrl}
        rel="sponsored noopener"
        className="inline-flex min-h-target items-center justify-center rounded-md bg-brand px-4 font-semibold text-white hover:bg-brand-hover"
      >
        {ctaText}
        <span className="sr-only"> with {businessName}</span>
      </a>
    </aside>
  );
}
```

## client/src/components/SearchFilters.tsx

```tsx
import { useId } from 'react';
import {
  DEFAULT_FILTERS,
  type FilterErrors,
  type FilterValues,
  type PropertyTypeFilter,
} from '../lib/filters';

export { DEFAULT_FILTERS, type FilterValues, type PropertyTypeFilter };

const PROPERTY_TYPE_OPTIONS: { value: PropertyTypeFilter; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'single-family', label: 'Single-family home' },
  { value: 'condo', label: 'Condo' },
  { value: 'townhouse', label: 'Townhouse' },
];

export interface SearchFiltersProps {
  value: FilterValues;
  onChange: (next: FilterValues) => void;
  errors?: FilterErrors;
}

/** Controlled filter form. Every control has an explicit <label htmlFor>. */
export function SearchFilters({ value, onChange, errors = {} }: SearchFiltersProps) {
  const minPriceId = useId();
  const minPriceHintId = useId();
  const minPriceErrorId = useId();
  const typeId = useId();

  const fieldClass = 'mt-1 block min-h-target w-full rounded-md border bg-white px-3 text-ink';

  return (
    <form
      role="search"
      aria-label="Filter properties"
      onSubmit={(e) => e.preventDefault()}
      className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
    >
      <div>
        <label htmlFor={minPriceId} className="font-medium">
          Minimum price
        </label>
        <input
          id={minPriceId}
          name="minPrice"
          type="number"
          inputMode="numeric"
          min={0}
          step={10000}
          value={value.minPrice}
          aria-invalid={errors.minPrice ? true : undefined}
          aria-describedby={
            errors.minPrice ? `${minPriceErrorId} ${minPriceHintId}` : minPriceHintId
          }
          onChange={(e) => onChange({ ...value, minPrice: e.target.value })}
          className={`${fieldClass} ${errors.minPrice ? 'border-2 border-red-700' : 'border-slate-400'}`}
        />
        {/* Always rendered so the live region exists before an error is inserted. */}
        <p
          id={minPriceErrorId}
          aria-live="polite"
          className="mt-1 text-sm font-medium text-red-700"
        >
          {errors.minPrice}
        </p>
        <p id={minPriceHintId} className="mt-1 text-sm text-muted">
          In US dollars, for example 500000
        </p>
      </div>

      <div>
        <label htmlFor={typeId} className="font-medium">
          Property type
        </label>
        <select
          id={typeId}
          name="propertyType"
          value={value.propertyType}
          onChange={(e) =>
            onChange({ ...value, propertyType: e.target.value as PropertyTypeFilter })
          }
          className={`${fieldClass} border-slate-400`}
        >
          {PROPERTY_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={() => onChange(DEFAULT_FILTERS)}
        className="min-h-target rounded-md border border-brand px-4 font-semibold text-brand hover:bg-blue-50 sm:mt-7"
      >
        Reset filters
      </button>
    </form>
  );
}
```

## client/src/components/LoadStates.tsx

```tsx
import type { LoadErrorKind } from '../api';

const panelClass = 'rounded-lg border border-slate-300 bg-slate-50 p-6';
const buttonClass =
  'mt-4 inline-flex min-h-target items-center rounded-md bg-brand px-4 font-semibold text-white hover:bg-brand-hover aria-disabled:cursor-wait aria-disabled:opacity-70';

export function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className={panelClass}>
      <h3 className="text-lg font-semibold">No homes match these filters</h3>
      <p className="mt-1 text-muted">Try a lower minimum price or a different property type.</p>
      <button type="button" onClick={onClear} className={buttonClass}>
        Clear filters
      </button>
    </div>
  );
}

const ERROR_COPY: Record<LoadErrorKind, { title: string; body: string }> = {
  offline: {
    title: "You're offline",
    body: 'Listings will reload automatically when your connection comes back.',
  },
  network: {
    title: "We couldn't reach the server",
    body: 'Check your connection, then try again.',
  },
  server: {
    title: 'Something went wrong on our end',
    body: 'Please try again in a moment.',
  },
};

export interface ErrorStateProps {
  kind: LoadErrorKind;
  onRetry: () => void;
  /** True while a retry is in flight. Uses aria-disabled so focus stays on the button. */
  retrying: boolean;
}

export function ErrorState({ kind, onRetry, retrying }: ErrorStateProps) {
  const { title, body } = ERROR_COPY[kind];
  return (
    <div className={panelClass}>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-muted">{body}</p>
      <button
        type="button"
        aria-disabled={retrying || undefined}
        onClick={() => {
          if (!retrying) onRetry();
        }}
        className={buttonClass}
      >
        {retrying ? 'Retrying…' : 'Try again'}
      </button>
    </div>
  );
}
```

## client/index.html

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta
      name="description"
      content="Browse homes for sale by price and property type, and save your favorites."
    />
    <meta name="theme-color" content="#1d4ed8" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://images.unsplash.com" />
    <title>Neighborhood Homes | Homes for sale</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

## client/src/hooks/useProperties.ts

```ts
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
```

## client/src/hooks/useFavorites.ts

```ts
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
```
