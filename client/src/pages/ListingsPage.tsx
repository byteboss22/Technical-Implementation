import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import type { Sponsor } from '@shared/types';
import { fetchSponsor, fetchSponsorPreview } from '../api';
import { PropertyCard } from '../components/PropertyCard';
import { SponsorBanner } from '../components/SponsorBanner';
import { SearchFilters } from '../components/SearchFilters';
import { EmptyState, ErrorState } from '../components/LoadStates';
import { useFavorites } from '../hooks/useFavorites';
import { useFilters } from '../hooks/useFilters';
import { useProperties, type PropertiesState } from '../hooks/useProperties';
import { DEFAULT_FILTERS } from '../lib/filters';
import { usePageTitle, useFocusOnNavigate } from '../lib/page';
import { usePageViewId } from '../lib/tracking';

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

/**
 * Landmark order: [banner] → search → Sponsored (complementary) → main.
 * The Header Showcase sponsor sits directly beneath the filters, as sold,
 * while staying a top-level landmark rather than nesting inside <main>.
 */
export function ListingsPage({ debounceMs = DEBOUNCE_MS }: { debounceMs?: number }) {
  usePageTitle('Homes for sale in Pasadena and Los Angeles');
  const { search } = useLocation();
  const [searchParams] = useSearchParams();
  const previewToken = searchParams.get('sponsorPreview');
  const pageViewId = usePageViewId();

  const { filters, setFilters, errors, queryString } = useFilters(debounceMs);
  const properties = useProperties(queryString);
  const { status, data, dataQuery, error, retry } = properties;
  const { favorites, toggleFavorite, persisted } = useFavorites();
  // undefined = still loading (space is reserved), null = no sponsor
  const [sponsor, setSponsor] = useState<Sponsor | null | undefined>(undefined);

  // Skip-link target, focus target after navigation, and where focus goes if
  // an empty/error panel is removed while focused (see Panel in LoadStates.tsx).
  const headingRef = useRef<HTMLHeadingElement>(null);
  useFocusOnNavigate(headingRef);

  useEffect(() => {
    const controller = new AbortController();
    const load = previewToken
      ? fetchSponsorPreview(previewToken, controller.signal)
      : fetchSponsor('header', controller.signal);
    load.then(setSponsor).catch(() => setSponsor(null)); // ads are optional: hide on failure
    return () => controller.abort();
  }, [previewToken]);

  const loading = status === 'loading';
  const showError = status !== 'success' && error !== null;
  const anyFeatured = data?.some((p) => p.featured) ?? false;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6">
      <SearchFilters value={filters} onChange={setFilters} errors={errors} />

      {sponsor === undefined ? (
        // Reserve the banner's height while it loads so the listings below
        // don't jump down when it arrives (Cumulative Layout Shift).
        <div aria-hidden="true" data-testid="sponsor-slot" className="min-h-[16.5rem] sm:min-h-[6.5rem]" />
      ) : (
        sponsor && <SponsorBanner sponsor={sponsor} pageViewId={pageViewId} />
      )}

      <main id="main" className="min-w-0">
        <section aria-labelledby="listings-heading" aria-busy={loading}>
          <h2 id="listings-heading" ref={headingRef} tabIndex={-1} className="text-xl font-semibold">
            Listings
          </h2>
          <p role="status" className="mb-1 mt-1 text-muted">
            {describeResults(properties)}
          </p>
          {anyFeatured && (
            <p className="mb-4 text-sm text-muted">Listings marked Featured are paid placements.</p>
          )}
          {!persisted && (
            <p className="mb-4 text-sm text-muted">
              Your browser is blocking storage, so favorites will only last until you leave this
              page.
            </p>
          )}

          {showError ? (
            <ErrorState
              kind={error.kind}
              retrying={loading}
              onRetry={retry}
              focusFallbackRef={headingRef}
            />
          ) : data && data.length === 0 ? (
            <EmptyState
              onClear={dataQuery ? () => setFilters(DEFAULT_FILTERS) : undefined}
              focusFallbackRef={headingRef}
            />
          ) : (
            <ul
              className={`mt-4 grid gap-6 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}
            >
              {data?.map((p) => (
                <li key={p.id}>
                  <PropertyCard
                    property={p}
                    isFavorite={favorites.has(p.id)}
                    onToggleFavorite={toggleFavorite}
                    pageViewId={pageViewId}
                    fromSearch={search}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
