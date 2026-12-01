import { useId } from 'react';
import type { Property } from '@shared/types';

export type PropertyTypeFilter = Property['propertyType'] | 'all';

export interface FilterValues {
  /** Kept as a string so the input can be empty; parsed at the API boundary. */
  minPrice: string;
  propertyType: PropertyTypeFilter;
}

export const DEFAULT_FILTERS: FilterValues = { minPrice: '', propertyType: 'all' };

const PROPERTY_TYPE_OPTIONS: { value: PropertyTypeFilter; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'single-family', label: 'Single-family home' },
  { value: 'condo', label: 'Condo' },
  { value: 'townhouse', label: 'Townhouse' },
];

export interface SearchFiltersProps {
  value: FilterValues;
  onChange: (next: FilterValues) => void;
}

/** Controlled filter form. Every control has an explicit <label htmlFor>. */
export function SearchFilters({ value, onChange }: SearchFiltersProps) {
  const minPriceId = useId();
  const minPriceHintId = useId();
  const typeId = useId();

  const fieldClass =
    'mt-1 block min-h-target w-full rounded-md border border-slate-400 bg-white px-3 text-ink';

  return (
    <form
      role="search"
      aria-label="Filter properties"
      onSubmit={(e) => e.preventDefault()}
      className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
    >
      <div>
        <label htmlFor={minPriceId} className="font-medium">
          Minimum price
        </label>
        <input
          id={minPriceId}
          name="minPrice"
          type="number"
          inputMode="numeric"
          min={0}
          step={10000}
          value={value.minPrice}
          aria-describedby={minPriceHintId}
          onChange={(e) => onChange({ ...value, minPrice: e.target.value })}
          className={fieldClass}
        />
        <p id={minPriceHintId} className="mt-1 text-sm text-muted">
          In US dollars, for example 500000
        </p>
      </div>

      <div>
        <label htmlFor={typeId} className="font-medium">
          Property type
        </label>
        <select
          id={typeId}
          name="propertyType"
          value={value.propertyType}
          onChange={(e) =>
            onChange({ ...value, propertyType: e.target.value as PropertyTypeFilter })
          }
          className={fieldClass}
        >
          {PROPERTY_TYPE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </div>

      <button
        type="button"
        onClick={() => onChange(DEFAULT_FILTERS)}
        className="min-h-target rounded-md border border-brand px-4 font-semibold text-brand hover:bg-blue-50 sm:mt-7"
      >
        Reset filters
      </button>
    </form>
  );
}
