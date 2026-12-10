import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PropertyCard } from './PropertyCard';
import { featuredProperty, property } from '../test/fixtures';
import { expectNoAxeViolations } from '../test/axe';
import { renderWithRouter } from '../test/render';

function renderCard(isFavorite = false, p = property) {
  const onToggleFavorite = vi.fn();
  const utils = renderWithRouter(
    <PropertyCard property={p} isFavorite={isFavorite} onToggleFavorite={onToggleFavorite} />
  );
  return { ...utils, onToggleFavorite };
}

describe('PropertyCard: Featured Property Spot', () => {
  it('shows a visible Featured badge that screen readers hear as a paid placement', () => {
    renderCard(false, featuredProperty);
    const card = screen.getByRole('article', { name: featuredProperty.title });
    expect(card).toHaveTextContent('Featured, paid placement');
    expect(screen.getByText('Featured')).toBeVisible();
  });

  it('shows no badge on regular listings', () => {
    renderCard();
    expect(screen.queryByText(/Featured/)).not.toBeInTheDocument();
  });

  it('keeps exactly two tab stops and no axe violations when featured', async () => {
    const user = userEvent.setup();
    const { container } = renderCard(false, featuredProperty);
    await user.tab();
    expect(screen.getByRole('link')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button')).toHaveFocus();
    await expectNoAxeViolations(container);
  });
});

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

  it('replaces a dead photo, preserves its alt and 16:9 space, and accepts a repaired URL', () => {
    const { rerender, onToggleFavorite } = renderCard();
    const image = screen.getByRole('img', { name: property.imageAlt });
    fireEvent.error(image);
    expect(image.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/);
    expect(decodeURIComponent(image.getAttribute('src')!)).toContain('Property Photo Unavailable');
    expect(image).toHaveAttribute('alt', property.imageAlt);
    expect(image).toHaveClass('aspect-video');
    const fallback = image.getAttribute('src');
    fireEvent.error(image);
    expect(image).toHaveAttribute('src', fallback!);
    rerender(<PropertyCard property={{ ...property, imageUrl: '/repaired.jpg' }} isFavorite={false} onToggleFavorite={onToggleFavorite} />);
    expect(image).toHaveAttribute('src', '/repaired.jpg');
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
    // Street address keeps names unique when titles repeat (Gemini review #4)
    const button = screen.getByRole('button', {
      name: 'Favorite Mid-Century Modern Villa, 1428 Elm Avenue',
    });
    expect(button).toHaveAttribute('aria-pressed', 'false');

    rerender(
      <PropertyCard property={property} isFavorite onToggleFavorite={onToggleFavorite} />
    );
    expect(button).toHaveAttribute('aria-pressed', 'true');
    // The name must not change with state; aria-pressed carries it.
    expect(button).toHaveAccessibleName('Favorite Mid-Century Modern Villa, 1428 Elm Avenue');
  });

  it('puts the title before the photo in reading order (Gemini review #5)', () => {
    renderCard();
    const heading = screen.getByRole('heading', { level: 3 });
    const img = screen.getByRole('img');
    expect(heading.compareDocumentPosition(img) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(img).toHaveClass('order-first'); // still shown on top visually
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
