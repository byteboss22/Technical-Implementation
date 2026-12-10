import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { SponsorBanner } from './SponsorBanner';
import { sponsor } from '../test/fixtures';
import { expectNoAxeViolations } from '../test/axe';

describe('SponsorBanner', () => {
  it('is a complementary landmark labelled as sponsored content', () => {
    render(<SponsorBanner sponsor={sponsor} />);
    expect(
      screen.getByRole('complementary', { name: 'Sponsored Pacific Coast Mortgage' })
    ).toBeInTheDocument();
  });

  it('shows the business heading, headline and logo alt text', () => {
    render(<SponsorBanner sponsor={sponsor} />);
    expect(screen.getByRole('heading', { level: 2, name: sponsor.businessName })).toBeInTheDocument();
    expect(screen.getByText(sponsor.headline)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: sponsor.logoAlt })).toBeInTheDocument();
  });

  it('shows the NMLS ID on mortgage ads, and nothing when there is none', () => {
    const { rerender } = render(<SponsorBanner sponsor={sponsor} />);
    expect(screen.getByText('NMLS #DEMO-0001')).toBeVisible();
    rerender(<SponsorBanner sponsor={{ ...sponsor, category: 'insurance', nmlsId: null }} />);
    expect(screen.queryByText(/NMLS/)).not.toBeInTheDocument();
  });

  it('has a CTA link whose name starts with the visible text and names the sponsor', () => {
    render(<SponsorBanner sponsor={sponsor} />);
    const cta = screen.getByRole('link');
    // WCAG 2.5.3 Label in Name: accessible name begins with the visible label
    expect(cta).toHaveAccessibleName('Check Eligibility with Pacific Coast Mortgage (opens in a new tab)');
    expect(cta).toHaveAttribute('href', sponsor.targetUrl);
    expect(cta).toHaveAttribute('target', '_blank');
    expect(cta).toHaveAttribute('rel', expect.stringContaining('noopener'));
    expect(cta).toHaveAttribute('rel', expect.stringContaining('sponsored'));
  });

  it('CTA is reachable by keyboard', async () => {
    const user = userEvent.setup();
    render(<SponsorBanner sponsor={sponsor} />);
    await user.tab();
    expect(screen.getByRole('link')).toHaveFocus();
  });

  it('has no axe violations', async () => {
    const { container } = render(<SponsorBanner sponsor={sponsor} />);
    await expectNoAxeViolations(container);
  });
});
