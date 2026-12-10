import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { Property } from '@shared/types';
import App from './App';
import { renderWithRouter } from './test/render';
import {
  detailSponsor,
  previewSponsor,
  propertyDetail,
  sponsor,
  property as villa,
} from './test/fixtures';
import { expectNoAxeViolations } from './test/axe';

const loft: Property = {
  ...villa,
  id: 'prop-102',
  title: 'Downtown High-Rise Loft',
  price: 789000,
  propertyType: 'condo',
};
const craftsman: Property = {
  ...villa,
  id: 'prop-103',
  title: 'Craftsman Family Residence',
  price: 915000,
};
const ALL = [villa, craftsman, loft];

type Reply = { status: number; body?: unknown } | 'network-error';

function reply(r: Reply) {
  if (r === 'network-error') return Promise.reject(new TypeError('Failed to fetch'));
  return Promise.resolve({ ok: r.status < 400, status: r.status, json: async () => r.body });
}

/** Fake API that filters like the server. Push to `queue` to override the next replies. */
function installApi() {
  const queue: Reply[] = [];
  const fetchMock: Mock = vi.fn((input: string) => {
    const url = new URL(input, 'http://localhost');
    if (url.pathname.endsWith('/sponsors')) {
      return reply({
        status: 200,
        body: url.searchParams.get('placement') === 'detail' ? detailSponsor : sponsor,
      });
    }
    if (url.pathname.startsWith('/api/sponsors/preview/')) {
      return url.pathname.endsWith('/good-token')
        ? reply({ status: 200, body: previewSponsor })
        : reply({ status: 404 });
    }
    if (url.pathname === '/api/events') return reply({ status: 202, body: { accepted: 1 } });
    if (url.pathname === '/api/leads') return reply({ status: 201, body: { ok: true } });
    if (url.pathname.startsWith('/api/properties/')) {
      return url.pathname.endsWith('/prop-101')
        ? reply({ status: 200, body: propertyDetail })
        : reply({ status: 404, body: { error: 'Property not found' } });
    }
    const next = queue.shift();
    if (next) return reply(next);
    const min = Number(url.searchParams.get('minPrice') ?? 0);
    const type = url.searchParams.get('propertyType');
    const body = ALL.filter((p) => p.price >= min && (!type || p.propertyType === type));
    return reply({ status: 200, body });
  });
  vi.stubGlobal('fetch', fetchMock);
  const calls = () => fetchMock.mock.calls.map(([u]) => String(u));
  const propertyCalls = () => calls().filter((u) => /\/properties(\?|$)/.test(u));
  return { queue, propertyCalls, calls, fetchMock };
}

const status = () => screen.getByRole('status');
const minPrice = () => screen.getByLabelText('Minimum price');
const propertyType = () => screen.getByLabelText('Property type');

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('App: search, URL sync and live results', () => {
  it('loads all properties and announces the count politely', async () => {
    installApi();
    renderWithRouter(<App />);
    expect(status()).toHaveTextContent('Loading properties…');
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3 properties.'));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(status()).toHaveAttribute('role', 'status'); // implicit aria-live="polite"
  });

  it('restores filters from the URL on load', async () => {
    window.history.replaceState(null, '', '/?propertyType=condo');
    const { propertyCalls } = installApi();
    renderWithRouter(<App />);
    expect(propertyType()).toHaveValue('condo');
    await waitFor(() =>
      expect(status()).toHaveTextContent('Showing 1 property matching your filters.')
    );
    expect(propertyCalls()).toEqual(['/api/properties?propertyType=condo']);
  });

  it('debounces typing into a single request and syncs the URL', async () => {
    const user = userEvent.setup();
    const { propertyCalls } = installApi();
    renderWithRouter(<App />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));

    await user.type(minPrice(), '800000');
    await waitFor(() =>
      expect(status()).toHaveTextContent('Showing 2 properties matching your filters.')
    );
    expect(propertyCalls()).toEqual(['/api/properties', '/api/properties?minPrice=800000']);
    expect(window.location.search).toBe('?minPrice=800000');
    // Regression: the URL update must not pull focus out of the field.
    expect(minPrice()).toHaveFocus();
  });

  it('follows back/forward navigation', async () => {
    installApi();
    renderWithRouter(<App />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    act(() => {
      window.history.pushState(null, '', '/?propertyType=condo');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(propertyType()).toHaveValue('condo');
    await waitFor(() => expect(status()).toHaveTextContent('Showing 1 property'));
  });
});

describe('App: validation', () => {
  it('flags an invalid price, keeps the last results and does not refetch', async () => {
    const { propertyCalls } = installApi();
    renderWithRouter(<App debounceMs={0} />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));

    fireEvent.change(minPrice(), { target: { value: '-5' } });
    await waitFor(() => expect(minPrice()).toHaveAttribute('aria-invalid', 'true'));
    expect(minPrice()).toHaveAccessibleDescription(
      expect.stringContaining('Enter a whole number of dollars')
    );

    await new Promise((r) => setTimeout(r, 20));
    expect(propertyCalls()).toHaveLength(1);
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(window.location.search).toBe('');

    fireEvent.change(minPrice(), { target: { value: '200000000' } });
    await waitFor(() =>
      expect(minPrice()).toHaveAccessibleDescription(expect.stringContaining('100,000,000 or less'))
    );
  });

  it('flags text a number input would silently drop, e.g. "500k" (Gemini review #1)', async () => {
    const user = userEvent.setup();
    const { propertyCalls } = installApi();
    renderWithRouter(<App debounceMs={0} />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));

    await user.type(minPrice(), '500k');
    expect(minPrice()).toHaveValue('500k');
    await waitFor(() => expect(minPrice()).toHaveAttribute('aria-invalid', 'true'));
    expect(propertyCalls()).not.toContain('/api/properties?minPrice=500k');
  });

  it('waits for typing to pause before showing the error (Gemini review #6)', async () => {
    installApi();
    renderWithRouter(<App debounceMs={300} />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));

    fireEvent.change(minPrice(), { target: { value: '-' } });
    expect(minPrice()).not.toHaveAttribute('aria-invalid'); // not mid-keystroke
    fireEvent.change(minPrice(), { target: { value: '-500' } });
    await waitFor(() => expect(minPrice()).toHaveAttribute('aria-invalid', 'true'));
  });
});

describe('App: empty and error states', () => {
  it('shows an empty state whose Clear button resets filters and moves focus', async () => {
    const user = userEvent.setup();
    installApi();
    renderWithRouter(<App debounceMs={0} />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));

    await user.selectOptions(propertyType(), 'townhouse');
    await waitFor(() => expect(status()).toHaveTextContent('No properties match your filters.'));
    expect(screen.getByRole('heading', { name: 'No homes match these filters' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    expect(propertyType()).toHaveValue('all');
    expect(screen.getByRole('heading', { name: 'Listings' })).toHaveFocus();
  });

  it('recovers from a server error via Retry Connection, keeping focus managed', async () => {
    const user = userEvent.setup();
    const { queue } = installApi();
    queue.push({ status: 500, body: { error: 'Internal server error' } });
    const { container } = renderWithRouter(<App />);

    await waitFor(() => expect(status()).toHaveTextContent("Properties couldn't be loaded."));
    expect(screen.getByRole('heading', { name: 'Service Temporarily Unavailable' })).toBeVisible();

    expect(screen.getByRole('alert')).toHaveTextContent('Service Temporarily Unavailable');
    await expectNoAxeViolations(container);
    expect(screen.getByRole('banner')).toBeVisible();
    expect(screen.getByRole('search')).toBeVisible();
    screen.getByRole('button', { name: 'Retry Connection' }).focus();
    await user.keyboard('{Enter}');
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Listings' })).toHaveFocus();
  });

  it('does not steal focus when a failed retry later recovers in the background (Gemini review #2)', async () => {
    const user = userEvent.setup();
    const { queue } = installApi();
    queue.push({ status: 500 }, { status: 500 }); // initial load and the manual retry both fail
    renderWithRouter(<App />);

    await screen.findByRole('heading', { name: 'Service Temporarily Unavailable' });
    await user.click(screen.getByRole('button', { name: 'Retry Connection' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Retry Connection' })).toBeVisible());

    // User moves on to the form; then the connection comes back.
    await user.click(minPrice());
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    expect(minPrice()).toHaveFocus();
  });

  it('moves focus to Listings when an automatic reconnect removes the focused Retry Connection button (ChatGPT review #2)', async () => {
    const user = userEvent.setup();
    const onLine = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    const { queue } = installApi();
    queue.push('network-error');
    renderWithRouter(<App />);

    await screen.findByRole('heading', { name: "You're offline" });
    await user.click(minPrice());
    await user.tab(); // price -> type
    await user.tab(); // type -> reset
    await user.tab(); // reset -> sponsor CTA (banner sits between filters and listings)
    await user.tab(); // sponsor CTA -> Retry Connection
    expect(screen.getByRole('button', { name: 'Retry Connection' })).toHaveFocus();

    onLine.mockReturnValue(true);
    act(() => {
      window.dispatchEvent(new Event('online')); // no click: the app retries on its own
    });
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    expect(screen.getByRole('heading', { name: 'Listings' })).toHaveFocus();
  });

  it('offers no Clear button when nothing is filtered and nothing is listed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((u: string) =>
        reply(u.includes('/sponsors') ? { status: 404 } : { status: 200, body: [] })
      )
    );
    renderWithRouter(<App />);
    await waitFor(() => expect(status()).toHaveTextContent('No properties are listed right now.'));
    expect(screen.getByRole('heading', { name: 'No homes are listed right now' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });

  it('explains an offline failure and retries automatically when back online', async () => {
    const onLine = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    const { queue, propertyCalls } = installApi();
    queue.push('network-error');
    renderWithRouter(<App />);

    await waitFor(() => expect(status()).toHaveTextContent("You're offline."));
    expect(screen.getByRole('heading', { name: "You're offline" })).toBeVisible();

    onLine.mockReturnValue(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    expect(propertyCalls()).toHaveLength(2);
  });

  it('distinguishes "server unreachable" from offline', async () => {
    const { queue } = installApi();
    queue.push('network-error');
    renderWithRouter(<App />);
    expect(
      await screen.findByRole('heading', { name: "We couldn't reach the server" })
    ).toBeVisible();
  });

  it('hides the sponsor slot if the sponsor request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((u: string) =>
        u.includes('/sponsors') ? reply({ status: 500 }) : reply({ status: 200, body: ALL })
      )
    );
    renderWithRouter(<App />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});

describe('App: favorites', () => {
  it('persists favorites across reloads', async () => {
    const user = userEvent.setup();
    installApi();
    const { unmount } = renderWithRouter(<App />);
    const card = await screen.findByRole('article', { name: villa.title });
    await user.click(
      within(card).getByRole('button', { name: `Favorite ${villa.title}, ${villa.address.street}` })
    );
    unmount();

    renderWithRouter(<App />);
    const again = await screen.findByRole('article', { name: villa.title });
    expect(within(again).getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('tells the user when favorites cannot be saved', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    installApi();
    renderWithRouter(<App />);
    expect(await screen.findByText(/favorites will only last until you leave/)).toBeVisible();
  });
});

describe('App: accessibility', () => {
  it('skip link targets the Listings heading, past the filters (ChatGPT review #1)', async () => {
    const user = userEvent.setup();
    installApi();
    renderWithRouter(<App />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));

    await user.tab();
    const skip = screen.getByRole('link', { name: 'Skip to listings' });
    expect(skip).toHaveFocus(); // first Tab stop
    expect(skip).toHaveAttribute('href', '#listings-heading');
    const target = screen.getByRole('heading', { name: 'Listings' });
    expect(target).toHaveAttribute('id', 'listings-heading');
    expect(target).toHaveAttribute('tabindex', '-1'); // focusable by fragment navigation
  });

  it('has no axe violations with results loaded', async () => {
    installApi();
    const { container } = renderWithRouter(<App />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    await screen.findByRole('complementary');
    await expectNoAxeViolations(container);
  });
});

describe('App: marketing placements', () => {
  it('puts the Header Showcase sponsor directly beneath the filters, as a top-level landmark', async () => {
    installApi();
    renderWithRouter(<App />);
    const aside = await screen.findByRole('complementary', { name: 'Sponsored Pacific Coast Mortgage' });
    const search = screen.getByRole('search');
    const main = screen.getByRole('main');
    expect(search.compareDocumentPosition(aside) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(aside.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(main.contains(aside)).toBe(false);
  });

  it('discloses that Featured listings are paid placements', async () => {
    const { queue } = installApi();
    queue.push({ status: 200, body: [{ ...villa, featured: true }, craftsman] });
    renderWithRouter(<App />);
    expect(await screen.findByText('Listings marked Featured are paid placements.')).toBeVisible();
    expect(screen.getByRole('article', { name: villa.title })).toHaveTextContent('Featured, paid placement');
  });

  it('shows a prospect their sponsor preview from an outreach link, and keeps it while filtering', async () => {
    const user = userEvent.setup();
    window.history.replaceState(null, '', '/?sponsorPreview=good-token');
    installApi();
    renderWithRouter(<App debounceMs={0} />);
    const aside = await screen.findByRole('complementary', { name: 'Sponsored Apex Lending Group' });
    expect(within(aside).getByText(/Preview: not live yet/)).toBeVisible();

    await user.selectOptions(propertyType(), 'condo');
    await waitFor(() => expect(window.location.search).toContain('propertyType=condo'));
    expect(window.location.search).toContain('sponsorPreview=good-token');
    expect(screen.getByRole('complementary', { name: 'Sponsored Apex Lending Group' })).toBeVisible();
  });

  it('shows no sponsor for an unknown preview token', async () => {
    window.history.replaceState(null, '', '/?sponsorPreview=bad-token');
    installApi();
    renderWithRouter(<App />);
    await waitFor(() => expect(status()).toHaveTextContent('Showing all 3'));
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  });
});
