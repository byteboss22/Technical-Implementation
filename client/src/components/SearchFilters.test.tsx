import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_FILTERS, SearchFilters, type FilterValues } from './SearchFilters';
import { expectNoAxeViolations } from '../test/axe';

/** Stateful wrapper so typing behaves like it does in the app. */
function Harness({ onChange }: { onChange?: (v: FilterValues) => void }) {
  const [value, setValue] = useState(DEFAULT_FILTERS);
  return (
    <SearchFilters
      value={value}
      onChange={(next) => {
        setValue(next);
        onChange?.(next);
      }}
    />
  );
}

describe('SearchFilters', () => {
  it('is a search landmark', () => {
    render(<Harness />);
    expect(screen.getByRole('search', { name: 'Filter properties' })).toBeInTheDocument();
  });

  it('binds every control to an explicit label, with a hint on min price', () => {
    render(<Harness />);
    const price = screen.getByLabelText('Minimum price');
    // text + numeric keypad: raw input reaches validation (Gemini review #1)
    expect(price).toHaveAttribute('type', 'text');
    expect(price).toHaveAttribute('inputmode', 'numeric');
    expect(price).toHaveAccessibleDescription('In US dollars, for example 500000');
    expect(screen.getByLabelText('Property type').tagName).toBe('SELECT');
  });

  it('reports changes from typing and selecting', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.type(screen.getByLabelText('Minimum price'), '500000');
    expect(onChange).toHaveBeenLastCalledWith({ minPrice: '500000', propertyType: 'all' });

    await user.selectOptions(screen.getByLabelText('Property type'), 'condo');
    expect(onChange).toHaveBeenLastCalledWith({ minPrice: '500000', propertyType: 'condo' });
  });

  it('Reset restores defaults', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(screen.getByLabelText('Minimum price'), '9');
    await user.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(screen.getByLabelText('Minimum price')).toHaveValue('');
    expect(screen.getByLabelText('Property type')).toHaveValue('all');
  });

  it('keyboard order is price → type → reset, and Enter does not reload the page', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.tab();
    expect(screen.getByLabelText('Minimum price')).toHaveFocus();
    await user.tab();
    expect(screen.getByLabelText('Property type')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Reset filters' })).toHaveFocus();

    const notPrevented = fireEvent.submit(screen.getByRole('search'));
    expect(notPrevented).toBe(false);
  });

  it('has no axe violations', async () => {
    const { container } = render(<Harness />);
    await expectNoAxeViolations(container);
  });
});
