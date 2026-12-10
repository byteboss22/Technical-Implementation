import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import type { LoadErrorKind } from '../api';

const panelClass = 'rounded-lg border border-slate-300 bg-slate-50 p-6';
const buttonClass =
  'mt-4 inline-flex min-h-target items-center rounded-md bg-brand px-4 font-semibold text-white hover:bg-brand-hover aria-disabled:cursor-wait aria-disabled:opacity-70';

/**
 * A status panel that, if it is removed while it holds focus, hands focus to
 * `focusFallbackRef` so keyboard and screen-reader users aren't dropped on
 * <body>. Covers every removal path (a click on Try again or Clear filters,
 * or an automatic reconnect) and never moves focus the user put elsewhere.
 * The layout-effect cleanup runs before React removes the panel's DOM nodes,
 * so `contains(document.activeElement)` still sees the focused button.
 */
function Panel({
  children,
  focusFallbackRef,
  alert = false,
}: {
  children: ReactNode;
  alert?: boolean;
  focusFallbackRef?: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    const fallback = focusFallbackRef?.current; // the Listings heading never unmounts
    return () => {
      if (node?.contains(document.activeElement)) fallback?.focus();
    };
  }, [focusFallbackRef]);

  return (
    <div ref={ref} className={alert ? "rounded-lg border border-red-300 bg-red-50 p-6 text-red-900" : panelClass}>
      {children}
    </div>
  );
}

export interface EmptyStateProps {
  /** Omit when no filters are applied: there is nothing to clear. */
  onClear?: () => void;
  focusFallbackRef?: RefObject<HTMLElement | null>;
}

export function EmptyState({ onClear, focusFallbackRef }: EmptyStateProps) {
  if (!onClear) {
    return (
      <Panel focusFallbackRef={focusFallbackRef}>
        <h3 className="text-lg font-semibold">No homes are listed right now</h3>
        <p className="mt-1 text-muted">Please check back soon.</p>
      </Panel>
    );
  }
  return (
    <Panel focusFallbackRef={focusFallbackRef}>
      <h3 className="text-lg font-semibold">No homes match these filters</h3>
      <p className="mt-1 text-muted">Try a lower minimum price or a different property type.</p>
      <button type="button" onClick={onClear} className={buttonClass}>
        Clear filters
      </button>
    </Panel>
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
    title: 'Service Temporarily Unavailable',
    body: 'Unable to load property listings right now. Our database may be temporarily offline.',
  },
  'not-found': {
    title: "We couldn't find that",
    body: 'It may have been removed. Please try again in a moment.',
  },
};

export interface ErrorStateProps {
  kind: LoadErrorKind;
  onRetry: () => void;
  /** True while a retry is in flight. Uses aria-disabled so focus stays on the button. */
  retrying: boolean;
  focusFallbackRef?: RefObject<HTMLElement | null>;
}

export function ErrorState({ kind, onRetry, retrying, focusFallbackRef }: ErrorStateProps) {
  const { title, body } = ERROR_COPY[kind];
  return (
    <Panel focusFallbackRef={focusFallbackRef} alert>
      <div role="alert" aria-live="assertive">
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="mt-1">{body}</p>
      </div>
      <button
        type="button"
        aria-disabled={retrying || undefined}
        onClick={() => {
          if (!retrying) onRetry();
        }}
        className={buttonClass}
      >
        {retrying ? 'Retrying…' : 'Retry Connection'}
      </button>
    </Panel>
  );
}
