import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import type { PropertyDetail, Sponsor } from '@shared/types';
import { LoadError, fetchProperty, fetchSponsor } from '../api';
import { ContactAgentDialog, type ContactKind } from '../components/ContactAgentDialog';
import { SponsorBanner } from '../components/SponsorBanner';
import { useFavorites } from '../hooks/useFavorites';
import { formatNumber, formatPrice } from '../lib/format';
import { useFocusOnNavigate, usePageTitle } from '../lib/page';
import { usePageViewId } from '../lib/tracking';

type State =
  | { status: 'loading' }
  | { status: 'success'; property: PropertyDetail }
  | { status: 'error'; error: LoadError };

const TYPE_LABEL: Record<PropertyDetail['propertyType'], string> = {
  'single-family': 'Single-family home',
  condo: 'Condo',
  townhouse: 'Townhouse',
};

const buttonClass =
  'inline-flex min-h-target items-center justify-center rounded-md px-4 font-semibold';

export function PropertyPage() {
  const { id = '' } = useParams();
  const location = useLocation();
  const fromSearch = (location.state as { fromSearch?: string } | null)?.fromSearch ?? '';
  const pageViewId = usePageViewId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const detailsId = useId();

  const [state, setState] = useState<State>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  const [contact, setContact] = useState<ContactKind | null>(null);
  const { favorites, toggleFavorite } = useFavorites();

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading' });
    fetchProperty(id, controller.signal)
      .then((property) => setState({ status: 'success', property }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          error: err instanceof LoadError ? err : new LoadError('network', String(err)),
        });
      });
    return () => controller.abort();
  }, [id, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    fetchSponsor('detail', controller.signal)
      .then(setSponsor)
      .catch(() => setSponsor(null)); // ads are optional: hide on failure
    return () => controller.abort();
  }, []);

  const title =
    state.status === 'success'
      ? state.property.title
      : state.status === 'error'
        ? state.error.kind === 'not-found'
          ? 'Property not found'
          : "This property couldn't be loaded"
        : 'Loading property…';
  usePageTitle(state.status === 'loading' ? '' : title);
  useFocusOnNavigate(headingRef, state.status !== 'loading');

  const closeContact = useCallback(() => setContact(null), []);

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-6 lg:grid-cols-[1fr_18rem]">
      <main id="main" className="min-w-0">
        <Link
          to={{ pathname: '/', search: fromSearch }}
          className="inline-flex min-h-target items-center font-medium text-brand underline underline-offset-2 hover:text-brand-hover"
        >
          <svg aria-hidden="true" focusable="false" viewBox="0 0 20 20" className="mr-1 h-4 w-4 fill-current">
            <path d="M9.7 4.3a1 1 0 0 1 0 1.4L6.4 9H16a1 1 0 1 1 0 2H6.4l3.3 3.3a1 1 0 0 1-1.4 1.4l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 0 1 1.4 0z" />
          </svg>
          Back to listings
        </Link>

        <h1 id="main-heading" ref={headingRef} tabIndex={-1} className="mt-2 text-3xl font-bold">
          {title}
        </h1>

        {state.status === 'loading' && (
          <p role="status" className="mt-2 text-muted">
            Loading property details…
          </p>
        )}

        {state.status === 'error' && (
          <div className="mt-4 rounded-lg border border-slate-300 bg-slate-50 p-6">
            <p>
              {state.error.kind === 'not-found'
                ? 'This listing may have sold or been removed.'
                : state.error.kind === 'offline'
                  ? "You're offline. Check your connection and try again."
                  : 'Something went wrong. Please try again.'}
            </p>
            {state.error.kind !== 'not-found' && (
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className={`${buttonClass} mt-4 bg-brand text-white hover:bg-brand-hover`}
              >
                Try again
              </button>
            )}
          </div>
        )}

        {state.status === 'success' && (
          <PropertyBody
            property={state.property}
            detailsId={detailsId}
            isFavorite={favorites.has(state.property.id)}
            onToggleFavorite={toggleFavorite}
            onContact={setContact}
          />
        )}
      </main>

      {sponsor && (
        <div className="min-w-0">
          <SponsorBanner sponsor={sponsor} pageViewId={pageViewId} layout="stacked" />
        </div>
      )}

      {state.status === 'success' && state.property.agent?.directContact && (
        <ContactAgentDialog
          kind={contact}
          property={state.property}
          agent={state.property.agent}
          onClose={closeContact}
        />
      )}
    </div>
  );
}

function PropertyBody({
  property: p,
  detailsId,
  isFavorite,
  onToggleFavorite,
  onContact,
}: {
  property: PropertyDetail;
  detailsId: string;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onContact: (kind: ContactKind) => void;
}) {
  const agent = p.agent;
  return (
    <>
      {p.featured && (
        <p className="mt-2 inline-block rounded-full bg-ink px-3 py-1 text-sm font-semibold text-white">
          Featured<span className="sr-only">, paid placement</span>
        </p>
      )}
      <p className="mt-2 text-2xl font-bold">{formatPrice(p.price)}</p>
      <p className="text-muted">
        {p.address.street}, {p.address.city}, {p.address.state} {p.address.zipCode}
      </p>

      <img
        src={p.imageUrl}
        alt={p.imageAlt}
        width={800}
        height={600}
        className="mt-4 aspect-[4/3] w-full rounded-lg object-cover"
      />

      <div className="mt-4">
        <button
          type="button"
          aria-pressed={isFavorite}
          onClick={() => onToggleFavorite(p.id)}
          className={`${buttonClass} border border-brand text-brand hover:bg-blue-50`}
        >
          <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 24 24"
            className={`mr-2 h-5 w-5 ${isFavorite ? 'fill-favorite text-favorite' : 'fill-none'}`}
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinejoin="round"
              d="M12 21s-7.5-4.6-9.6-9.3C1 8.4 3.2 5 6.6 5c2 0 3.6 1.1 4.4 2.6h2C13.8 6.1 15.4 5 17.4 5c3.4 0 5.6 3.4 4.2 6.7C19.5 16.4 12 21 12 21z"
            />
          </svg>
          Favorite
        </button>
      </div>

      <section aria-labelledby={detailsId} className="mt-6">
        <h2 id={detailsId} className="text-xl font-semibold">
          About this home
        </h2>
        <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
          <li>{TYPE_LABEL[p.propertyType]}</li>
          <li>{p.bedrooms} {p.bedrooms === 1 ? 'bed' : 'beds'}</li>
          <li>{p.bathrooms} {p.bathrooms === 1 ? 'bath' : 'baths'}</li>
          <li>{formatNumber(p.squareFeet)} sq ft</li>
        </ul>
        {p.description && <p className="mt-3 max-w-prose">{p.description}</p>}
      </section>

      {agent && (
        <section aria-labelledby={`${detailsId}-agent`} className="mt-6 rounded-lg border border-slate-200 p-4">
          <h2 id={`${detailsId}-agent`} className="text-xl font-semibold">
            Listing agent
          </h2>
          <p className="mt-2 font-semibold">{agent.fullName}</p>
          <p className="text-muted">
            {agent.brokerage} · {agent.licenseNumber}
          </p>
          <p className="mt-1">
            <a
              href={`tel:${agent.phone.replace(/[^\d+]/g, '')}`}
              className="text-brand underline underline-offset-2 hover:text-brand-hover"
            >
              {agent.phone}
            </a>
          </p>
          {agent.directContact ? (
            <>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onContact('tour')}
                  className={`${buttonClass} bg-brand text-white hover:bg-brand-hover`}
                >
                  Schedule a tour
                </button>
                <button
                  type="button"
                  onClick={() => onContact('message')}
                  className={`${buttonClass} border border-brand text-brand hover:bg-blue-50`}
                >
                  Message {agent.fullName.split(' ')[0]}
                </button>
              </div>
              <p className="mt-2 text-sm text-muted">
                Your inquiry goes straight to this agent. It&apos;s never sold or shared with other
                agents.
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-muted">Call the listing agent to arrange a viewing.</p>
          )}
        </section>
      )}
    </>
  );
}
