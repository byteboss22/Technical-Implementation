import { useEffect, useState } from 'react';
import type { Property, Sponsor } from '@shared/types';
import { PropertyCard } from './components/PropertyCard';
import { SponsorBanner } from './components/SponsorBanner';
import { DEFAULT_FILTERS, SearchFilters, type FilterValues } from './components/SearchFilters';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

// Week 2 wiring only: Week 3 adds debouncing, URL sync, aria-live counts,
// empty/error states and persistent favorites.
export default function App() {
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [properties, setProperties] = useState<Property[]>([]);
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (filters.minPrice) params.set('minPrice', filters.minPrice);
    if (filters.propertyType !== 'all') params.set('propertyType', filters.propertyType);

    fetch(`${API_BASE}/properties?${params}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setProperties)
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Failed to load properties', err);
      });
    return () => controller.abort();
  }, [filters]);

  useEffect(() => {
    fetch(`${API_BASE}/sponsors`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setSponsor)
      .catch(() => setSponsor(null));
  }, []);

  const toggleFavorite = (id: string) =>
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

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
          <SearchFilters value={filters} onChange={setFilters} />

          <section aria-labelledby="listings-heading">
            <h2 id="listings-heading" className="mb-4 text-xl font-semibold">
              Listings
            </h2>
            <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {properties.map((p) => (
                <li key={p.id}>
                  <PropertyCard
                    property={p}
                    isFavorite={favorites.has(p.id)}
                    onToggleFavorite={toggleFavorite}
                  />
                </li>
              ))}
            </ul>
          </section>
        </main>

        {sponsor && (
          <div className="lg:pt-0">
            <SponsorBanner sponsor={sponsor} />
          </div>
        )}
      </div>
    </>
  );
}
