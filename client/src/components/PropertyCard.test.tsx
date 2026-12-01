import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PropertyCard } from './PropertyCard';
import { property } from '../test/fixtures';
import { expectNoAxeViolations } from '../test/axe';

function renderCard(isFavorite = false) {
  const onToggleFavorite = vi.fn();
  const utils = render(
    <PropertyCard property={property} isFavorite={isFavorite} onToggleFavorite={onToggleFavorite} />
  );
  return { ...utils, onToggleFavorite };
}

describe('PropertyCard', () => {
  it('is an article named by its title heading', () => {
    renderCard();
    expect(screen.getByRole('article', { name: property.title })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: property.title })).toBeInTheDocument();
  });

  it('exposes exactly one link, named by the title, pointing at the detail page', () => {
    renderCard();
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAccessibleName(property.title);
    expect(links[0]).toHaveAttribute('href', '/properties/prop-101');
  });

  it('shows image alt text, formatted price, address and details', () => {
    renderCard();
    expect(screen.getByRole('img', { name: property.imageAlt })).toBeInTheDocument();
    expect(screen.getByText('$1,250,000')).toBeInTheDocument();
    expect(screen.getByText('1428 Elm Avenue, Pasadena, CA 91104')).toBeInTheDocument();
    const details = screen.getByRole('list', { name: 'Home details' });
    expect(details).toHaveTextContent('3 beds');
    expect(details).toHaveTextContent('2 baths');
    expect(details).toHaveTextContent('2,100 sq ft');
  });

  it('has an independent favorite toggle that reports its pressed state', () => {
    const { rerender, onToggleFavorite } = renderCard(false);
    const button = screen.getByRole('button', { name: `Favorite ${property.title}` });
    expect(button).toHaveAttribute('aria-pressed', 'false');

    rerender(
      <PropertyCard property={property} isFavorite onToggleFavorite={onToggleFavorite} />
    );
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('is keyboard operable: Tab reaches link then favorite; Enter and Space toggle', async () => {
    const user = userEvent.setup();
    const { onToggleFavorite } = renderCard();

    await user.tab();
    expect(screen.getByRole('link')).toHaveFocus();

    await user.tab();
    const button = screen.getByRole('button');
    expect(button).toHaveFocus();

    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onToggleFavorite).toHaveBeenCalledTimes(2);
    expect(onToggleFavorite).toHaveBeenCalledWith('prop-101');

    await user.tab();
    expect(document.body).toHaveFocus(); // no hidden extra tab stops
  });

  it('has no axe violations (not favorited and favorited)', async () => {
    const { container, rerender, onToggleFavorite } = renderCard(false);
    await expectNoAxeViolations(container);
    rerender(<PropertyCard property={property} isFavorite onToggleFavorite={onToggleFavorite} />);
    await expectNoAxeViolations(container);
  });
});
