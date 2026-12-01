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

      <div className="min-w-0 flex-1 break-words">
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
