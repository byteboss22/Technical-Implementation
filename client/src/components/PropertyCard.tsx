import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Property } from '@shared/types';
import { track, useImpression } from '../lib/tracking';
import { formatPrice, formatNumber } from '../lib/format';

export interface PropertyCardProps {
  property: Property;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  /** Heading level for the card title; default h3 (cards sit under an h2 "Listings"). */
  headingLevel?: 'h2' | 'h3' | 'h4';
  /** Enables partner analytics for this page view (impression + click). */
  pageViewId?: string;
  /** Listings query string, so "Back to listings" on the detail page restores it. */
  fromSearch?: string;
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
  pageViewId,
  fromSearch = '',
}: PropertyCardProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const fallback = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect fill="#e2e8f0" width="800" height="450"/><text fill="#475569" font-family="sans-serif" font-size="24" x="50%" y="50%" text-anchor="middle" dominant-baseline="middle">Property Photo Unavailable</text></svg>')}`;
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);
  const { id, title, address, price, bedrooms, bathrooms, squareFeet, imageUrl, imageAlt, featured } =
    property;

  const subject = pageViewId
    ? { subjectType: 'property' as const, subjectId: id, placement: 'grid' as const, pageViewId }
    : null;
  useImpression(ref, subject);

  return (
    <article
      ref={ref}
      aria-labelledby={titleId}
      className={`relative flex h-full flex-col overflow-hidden rounded-lg border bg-white shadow-sm transition-shadow hover:shadow-md ${featured ? 'border-2 border-ink' : 'border-slate-200'}`}
    >
      {/* Content precedes the photo in the DOM so screen readers hear the
          title first; `order-first` on the image keeps the photo on top. */}
      <div className="flex flex-1 flex-col gap-2 break-words p-4">
        <Heading id={titleId} className="text-lg font-semibold leading-snug">
          <Link
            to={`/properties/${id}`}
            state={{ fromSearch }}
            onClick={() => subject && track({ kind: 'click', ...subject })}
            className="text-brand underline-offset-2 after:absolute after:inset-0 after:content-[''] hover:text-brand-hover hover:underline"
          >
            {title}
          </Link>
        </Heading>

        {featured && (
          // Featured Property Spot is paid: say so visibly (FTC endorsement
          // guidance) and to screen readers.
          <p className="pointer-events-none absolute left-3 top-3 rounded-full bg-ink px-3 py-1 text-sm font-semibold text-white shadow">
            Featured<span className="sr-only">, paid placement</span>
          </p>
        )}

        <p className="text-xl font-bold">{formatPrice(price)}</p>

        <p className="text-muted">
          {address.street}, {address.city}, {address.state} {address.zipCode}
        </p>

        <ul aria-label="Home details" className="mt-auto flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <li>{bedrooms} {bedrooms === 1 ? 'bed' : 'beds'}</li>
          <li>{bathrooms} {bathrooms === 1 ? 'bath' : 'baths'}</li>
          <li>{formatNumber(squareFeet)} sq ft</li>
        </ul>
      </div>

      <img
        src={failedImage === imageUrl ? fallback : imageUrl}
        onError={() => setFailedImage(imageUrl)}
        alt={imageAlt}
        width={800}
        height={450}
        loading="lazy"
        className="order-first aspect-video w-full object-cover"
      />

      <button
        type="button"
        aria-pressed={isFavorite}
        // Street address keeps the name unique if two listings share a title.
        // The name stays fixed; aria-pressed carries the on/off state.
        aria-label={`Favorite ${title}, ${address.street}`}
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
