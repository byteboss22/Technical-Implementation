import { useEffect, useRef, type RefObject } from 'react';
import { useLocation } from 'react-router-dom';

export const SITE_NAME = 'Neighborhood Homes';

/** Sets document.title (WCAG 2.4.2) for client-side routes. */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}

/**
 * After an in-app navigation to this page, move focus to its main heading so
 * keyboard and screen-reader users start at the new content instead of
 * wherever the old page left them.
 *
 * Runs at most once per page mount: later URL updates on the same page (e.g.
 * filters written with replace) change the location key too, and must never
 * pull focus out of the field the user is typing in. Skipped on the first page
 * load, whose history entry React Router keys "default".
 */
export function useFocusOnNavigate(ref: RefObject<HTMLElement | null>, ready = true) {
  const { key } = useLocation();
  const arrivedByNavigation = useRef(key !== 'default');
  const done = useRef(false);
  useEffect(() => {
    if (!ready || done.current) return;
    done.current = true;
    if (arrivedByNavigation.current) ref.current?.focus();
  }, [ready, ref]);
}
