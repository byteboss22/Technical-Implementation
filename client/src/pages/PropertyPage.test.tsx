import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { PropertyDetail } from '@shared/types';
import App from '../App';
import { renderWithRouter } from '../test/render';
import { agent, detailSponsor, propertyDetail } from '../test/fixtures';
import { expectNoAxeViolations } from '../test/axe';

type Reply = { status: number; body?: unknown };
const reply = (r: Reply) =>
  Promise.resolve({ ok: r.status < 400, status: r.status, json: async () => r.body });

const noContact: PropertyDetail = {
  ...propertyDetail,
  id: 'prop-103',
  title: 'Craftsman Family Residence',
  agent: { ...agent, id: 'agent-02', fullName: 'Marcus Reyes', directContact: false },
};

let fetchMock: Mock;
let leadReply: Reply;

beforeEach(() => {
  localStorage.clear();
  leadReply = { status: 201, body: { ok: true, agentName: 'Dana Whitfield' } };
  fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input, 'http://localhost');
    if (url.pathname === '/api/sponsors') return reply({ status: 200, body: detailSponsor });
    if (url.pathname === '/api/leads' && init?.method === 'POST') return reply(leadReply);
    if (url.pathname === '/api/properties/prop-101') return reply({ status: 200, body: propertyDetail });
    if (url.pathname === '/api/properties/prop-103') return reply({ status: 200, body: noContact });
    return reply({ status: 404, body: { error: 'Not found' } });
  });
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function openPage(path: string) {
  window.history.replaceState(null, '', path);
  return renderWithRouter(<App />);
}

describe('Property detail page', () => {
  it('shows the listing, its agent and the detail sponsor beside main content', async () => {
    openPage('/properties/prop-101');
    expect(await screen.findByRole('heading', { level: 1, name: propertyDetail.title })).toBeVisible();
    expect(document.title).toBe('Mid-Century Modern Villa | Neighborhood Homes');
    expect(screen.getByText('$1,250,000')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Listing agent' })).toBeVisible();
    expect(screen.getByRole('link', { name: '(555) 010-0101' })).toHaveAttribute('href', 'tel:5550100101');

    const aside = await screen.findByRole('complementary', { name: 'Sponsored Foothill Shield Home Insurance' });
    const main = screen.getByRole('main');
    expect(main.contains(aside)).toBe(false); // top-level landmark, not nested in main
    expect(fetchMock.mock.calls.map(([u]) => String(u))).toContain('/api/sponsors?placement=detail');
  });

  it('offers Schedule a tour / Message only with the Direct Contact seat', async () => {
    openPage('/properties/prop-103');
    await screen.findByRole('heading', { level: 1, name: 'Craftsman Family Residence' });
    expect(screen.queryByRole('button', { name: 'Schedule a tour' })).not.toBeInTheDocument();
    expect(screen.getByText('Call the listing agent to arrange a viewing.')).toBeVisible();
  });

  it('shows a not-found page for unknown listings', async () => {
    openPage('/properties/prop-999');
    expect(await screen.findByRole('heading', { level: 1, name: 'Property not found' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to listings' })).toHaveAttribute('href', '/');
  });

  it('labels the header as a link home and uses the page title as the only h1', async () => {
    openPage('/properties/prop-101');
    await screen.findByRole('heading', { level: 1, name: propertyDetail.title });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Neighborhood Homes' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-heading');
  });

  it('has no axe violations', async () => {
    const { container } = openPage('/properties/prop-101');
    await screen.findByRole('complementary');
    await expectNoAxeViolations(container);
  });
});

describe('Contact agent dialog', () => {
  async function openDialog(kind: 'Schedule a tour' | 'Message Dana') {
    const user = userEvent.setup();
    openPage('/properties/prop-101');
    const opener = await screen.findByRole('button', { name: kind });
    await user.click(opener);
    const dialog = screen.getByRole('dialog');
    return { user, opener, dialog };
  }

  it('opens as a labelled dialog with focus on the first field', async () => {
    const { dialog } = await openDialog('Schedule a tour');
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAccessibleName('Schedule a tour');
    expect(dialog).toHaveAccessibleDescription(/Goes directly to Dana Whitfield at Arroyo & Oak Realty/);
    expect(within(dialog).getByLabelText('Your name')).toHaveFocus();
    expect(within(dialog).getByLabelText('Message')).toHaveValue(
      "I'd like to tour 1428 Elm Avenue. Times that work for me: "
    );
  });

  it('traps Tab and Shift+Tab inside the dialog', async () => {
    const { user, dialog } = await openDialog('Schedule a tour');
    const close = within(dialog).getByRole('button', { name: 'Close' });
    const submit = within(dialog).getByRole('button', { name: 'Request tour' });

    submit.focus();
    await user.tab(); // past the last control...
    expect(close).toHaveFocus(); // ...wraps to the first

    await user.tab({ shift: true }); // back from the first...
    expect(submit).toHaveFocus(); // ...wraps to the last

    // the honeypot is never reachable
    const tabbable = [];
    for (let i = 0; i < 8; i++) {
      await user.tab();
      tabbable.push(document.activeElement);
    }
    expect(tabbable.every((el) => dialog.contains(el))).toBe(true);
    expect(tabbable.some((el) => el?.getAttribute('autocomplete') === 'off')).toBe(false);
  });

  it('closes on Escape and returns focus to the button that opened it', async () => {
    const { user, opener, dialog } = await openDialog('Message Dana');
    await user.keyboard('{Escape}');
    expect(dialog).not.toHaveAttribute('open');
    expect(opener).toHaveFocus();
  });

  it('closes on Cancel and returns focus', async () => {
    const { user, opener, dialog } = await openDialog('Schedule a tour');
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(dialog).not.toHaveAttribute('open');
    expect(opener).toHaveFocus();
  });

  it('validates fields, marks them invalid and focuses the first problem', async () => {
    const { user, dialog } = await openDialog('Schedule a tour');
    await user.type(within(dialog).getByLabelText('Email'), 'not-an-email');
    await user.click(within(dialog).getByRole('button', { name: 'Request tour' }));

    const name = within(dialog).getByLabelText('Your name');
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription('Enter your name.');
    expect(within(dialog).getByLabelText('Email')).toHaveAccessibleDescription(
      'Enter an email address like name@example.com.'
    );
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes('/leads'))).toBe(false);
  });

  it('sends the inquiry to the listing agent, confirms, and returns focus on Done', async () => {
    const { user, opener, dialog } = await openDialog('Schedule a tour');
    await user.type(within(dialog).getByLabelText('Your name'), 'Test Buyer');
    await user.type(within(dialog).getByLabelText('Email'), 'buyer@example.com');
    await user.type(within(dialog).getByLabelText('Message'), 'Saturday 10am');
    await user.click(within(dialog).getByRole('button', { name: 'Request tour' }));

    const done = await within(dialog).findByRole('button', { name: 'Done' });
    expect(done).toHaveFocus();
    expect(within(dialog).getByRole('status')).toHaveTextContent(
      'Sent. Dana Whitfield will reply to you directly at buyer@example.com.'
    );

    const [, init] = fetchMock.mock.calls.find(([u]) => String(u) === '/api/leads')!;
    expect(JSON.parse(init.body)).toEqual({
      propertyId: 'prop-101',
      kind: 'tour',
      name: 'Test Buyer',
      email: 'buyer@example.com',
      message: "I'd like to tour 1428 Elm Avenue. Times that work for me: Saturday 10am",
      website: '',
    });

    await user.click(done);
    expect(dialog).not.toHaveAttribute('open');
    expect(opener).toHaveFocus();
  });

  it('reports a failed send in an alert and keeps the form', async () => {
    leadReply = { status: 500, body: { error: 'Internal server error' } };
    const { user, dialog } = await openDialog('Message Dana');
    await user.type(within(dialog).getByLabelText('Your name'), 'B');
    await user.type(within(dialog).getByLabelText('Email'), 'b@example.com');
    await user.click(within(dialog).getByRole('button', { name: 'Send message' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent("Your message wasn't sent.");
    expect(within(dialog).getByLabelText('Your name')).toHaveValue('B');
  });

  it('has no axe violations while open', async () => {
    const { dialog } = await openDialog('Schedule a tour');
    await expectNoAxeViolations(dialog);
  });
});

describe('Navigation between pages', () => {
  it('moves focus to the new page heading and restores filters on Back to listings', async () => {
    const user = userEvent.setup();
    fetchMock.mockImplementation((input: string) => {
      const url = new URL(input, 'http://localhost');
      if (url.pathname === '/api/properties') return reply({ status: 200, body: [propertyDetail] });
      if (url.pathname === '/api/properties/prop-101') return reply({ status: 200, body: propertyDetail });
      if (url.pathname === '/api/sponsors') return reply({ status: 404 });
      return reply({ status: 202, body: {} });
    });
    openPage('/?propertyType=single-family');
    await user.click(await screen.findByRole('link', { name: propertyDetail.title }));

    const h1 = await screen.findByRole('heading', { level: 1, name: propertyDetail.title });
    await waitFor(() => expect(h1).toHaveFocus());

    await user.click(screen.getByRole('link', { name: 'Back to listings' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Listings' })).toHaveFocus());
    expect(window.location.search).toBe('?propertyType=single-family');
    expect(screen.getByLabelText('Property type')).toHaveValue('single-family');
  });

  it('shows a not-found page for unknown routes', async () => {
    openPage('/no-such-page');
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    expect(document.title).toBe('Page not found | Neighborhood Homes');
  });
});
