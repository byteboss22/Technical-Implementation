import { useId, useRef } from 'react';
import type { Sponsor } from '@shared/types';
import { sponsorClickUrl } from '../api';
import { useImpression } from '../lib/tracking';

export interface SponsorBannerProps {
  sponsor: Sponsor;
  /** Enables impression tracking and the counting click redirect. */
  pageViewId?: string;
  /** "stacked" for narrow columns such as the detail-page sidebar. */
  layout?: 'wide' | 'stacked';
}

/**
 * Complementary landmark, named "Sponsored <business>" so screen reader users
 * can tell paid content apart from listings before they reach the link.
 * Previews (outreach demo links) are labelled as such and never tracked.
 */
export function SponsorBanner({ sponsor, pageViewId, layout = 'wide' }: SponsorBannerProps) {
  const tagId = useId();
  const headingId = useId();
  const ref = useRef<HTMLElement>(null);
  const { businessName, headline, ctaText, logoUrl, logoAlt, preview, placement } = sponsor;

  useImpression(
    ref,
    pageViewId && !preview
      ? { subjectType: 'sponsor', subjectId: sponsor.id, placement, pageViewId }
      : null
  );

  return (
    <aside
      ref={ref}
      aria-labelledby={`${tagId} ${headingId}`}
      className={`flex flex-col gap-4 rounded-lg border border-sponsor-border bg-sponsor-bg p-4 ${layout === 'wide' ? 'sm:flex-row sm:items-center' : ''}`}
    >
      <img
        src={logoUrl}
        alt={logoAlt}
        width={64}
        height={64}
        className="h-16 w-16 shrink-0 rounded object-cover"
      />

      <div className="min-w-0 flex-1 break-words">
        <p id={tagId} className="text-xs font-semibold uppercase tracking-wide text-sponsor-label">
          Sponsored
        </p>
        <h2 id={headingId} className="text-lg font-semibold">
          {businessName}
        </h2>
        <p>{headline}</p>
        {sponsor.nmlsId && (
          // Mortgage advertising must identify the lender's NMLS ID.
          <p className="mt-1 text-sm text-muted">NMLS #{sponsor.nmlsId}</p>
        )}
        {preview && (
          <p className="mt-2 inline-block rounded border border-dashed border-sponsor-label px-2 py-0.5 text-sm font-medium text-sponsor-label">
            Preview: not live yet, and not shown to other visitors
          </p>
        )}
      </div>

      <a
        href={pageViewId ? sponsorClickUrl(sponsor, pageViewId) : sponsor.targetUrl}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="inline-flex min-h-target items-center justify-center rounded-md bg-brand px-4 font-semibold text-white hover:bg-brand-hover"
      >
        {ctaText}
        <span className="sr-only"> with {businessName} (opens in a new tab)</span>
      </a>
    </aside>
  );
}
