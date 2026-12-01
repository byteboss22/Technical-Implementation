import axe from 'axe-core';
import { expect } from 'vitest';

/**
 * Runs axe-core against a rendered container and fails with readable output.
 * `region` is off because components are tested outside a full page layout.
 * Colour contrast can't be computed in jsdom; Lighthouse covers it in Week 4.
 */
export async function expectNoAxeViolations(container: Element) {
  const results = await axe.run(container, { rules: { region: { enabled: false }, 'color-contrast': { enabled: false } } });
  const summary = results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`
  );
  expect(summary).toEqual([]);
}
