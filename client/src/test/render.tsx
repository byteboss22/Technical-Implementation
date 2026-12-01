import type { ReactElement, ReactNode } from 'react';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { ROUTER_FUTURE } from '../lib/router';

function RouterWrapper({ children }: { children: ReactNode }) {
  return <BrowserRouter future={ROUTER_FUTURE}>{children}</BrowserRouter>;
}

/**
 * Renders inside a real BrowserRouter so window.location / history behave as
 * in the browser (tests set the URL with history.replaceState first).
 * Uses RTL's `wrapper`, so `rerender` keeps the router too.
 */
export function renderWithRouter(ui: ReactElement) {
  return render(ui, { wrapper: RouterWrapper });
}
