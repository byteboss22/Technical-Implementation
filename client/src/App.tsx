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
