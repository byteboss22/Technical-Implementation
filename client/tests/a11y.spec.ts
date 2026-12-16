import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Accessibility & keyboard compliance gate', () => {
  test('has no WCAG 2.1 AA violations at 1, 2 and 3 column widths', async ({ page }, testInfo) => {
    const runtimeErrors: string[] = [];
    page.on('pageerror', error => runtimeErrors.push(error.message));
    await page.goto('/');
    const cards = page.getByRole('main').getByRole('article');
    await expect(cards.first()).toBeVisible();
    await expect(page.getByRole('status')).toContainText('Showing');
    await expect(page.getByRole('region', { name: 'Listings' })).toHaveAttribute('aria-busy', 'false');
    await expect(page.getByRole('complementary', { name: /Sponsored/ })).toBeVisible();

    for (const { width, columns } of [{ width: 390, columns: 1 }, { width: 768, columns: 2 }, { width: 1440, columns: 3 }]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect(cards.first()).toBeVisible();
      const grid = page.getByRole('main').locator('ul').first();
      await expect.poll(() => grid.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(' ').length)).toBe(columns);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      await testInfo.attach(`axe-${width}.json`, { body: JSON.stringify(results, null, 2), contentType: 'application/json' });
      await testInfo.attach(`listings-${columns}-columns.png`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
      expect(results.violations).toEqual([]);
    }
    expect(runtimeErrors, 'Unhandled browser JavaScript errors').toEqual([]);
  });

  test('supports keyboard navigation, filtering and the favorite toggle', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('article').first()).toBeVisible();
    const sponsor = page.getByRole('complementary', { name: /Sponsored/ });
    await expect(sponsor).toBeVisible();

    // The skip link is intentionally the first stop; preserve it in the gate.
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to listings' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('textbox', { name: 'Minimum price' })).toBeFocused();
    await page.keyboard.type('800000');
    await expect(page).toHaveURL(/minPrice=800000/);
    await expect(page.getByRole('status')).toContainText('matching your filters');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('combobox', { name: 'Property type' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Reset filters' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('status')).toContainText('Showing all');
    await page.keyboard.press('Tab');
    await expect(sponsor.getByRole('link')).toBeFocused();
    await expect(sponsor.getByRole('link')).toHaveAccessibleName(/opens in a new tab/);
    await page.keyboard.press('Tab');
    const card = page.getByRole('article').first();
    await expect(card.getByRole('link')).toBeFocused();
    await page.keyboard.press('Tab');
    const favorite = card.getByRole('button', { name: /^Favorite / });
    await expect(favorite).toBeFocused();
    await expect(favorite).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Space');
    await expect(favorite).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(favorite).toHaveAttribute('aria-pressed', 'false');
  });
});
