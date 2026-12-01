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
