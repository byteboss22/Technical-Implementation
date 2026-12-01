import { useId } from 'react';
import {
  DEFAULT_FILTERS,
  type FilterErrors,
  type FilterValues,
  type PropertyTypeFilter,
} from '../lib/filters';

export { DEFAULT_FILTERS, type FilterValues, type PropertyTypeFilter };

const PROPERTY_TYPE_OPTIONS: { value: PropertyTypeFilter; label: string }[] = [
  { value: 'all', label: 'All types' },
  { value: 'single-family', label: 'Single-family home' },
  { value: 'condo', label: 'Condo' },
  { value: 'townhouse', label: 'Townhouse' },
];

export interface SearchFiltersProps {
  value: FilterValues;
  onChange: (next: FilterValues) => void;
  errors?: FilterErrors;
}

/** Controlled filter form. Every control has an explicit <label htmlFor>. */
export function SearchFilters({ value, onChange, errors = {} }: SearchFiltersProps) {
  const minPriceId = useId();
  const minPriceHintId = useId();
  const minPriceErrorId = useId();
  const typeId = useId();

  const fieldClass = 'mt-1 block min-h-target w-full rounded-md border bg-white px-3 text-ink';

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
          // type="text" + inputMode="numeric": numeric keypad on mobile, but the
          // raw string reaches validation (type="number" reports "" for input
          // like "500k" or "5-") and the mouse wheel can't change the value.
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value.minPrice}
          aria-invalid={errors.minPrice ? true : undefined}
          aria-describedby={
            errors.minPrice ? `${minPriceErrorId} ${minPriceHintId}` : minPriceHintId
          }
          onChange={(e) => onChange({ ...value, minPrice: e.target.value })}
          className={`${fieldClass} ${errors.minPrice ? 'border-2 border-red-700' : 'border-slate-400'}`}
        />
        {/* Always rendered so the live region exists before an error is inserted. */}
        <p
          id={minPriceErrorId}
          aria-live="polite"
          className="mt-1 text-sm font-medium text-red-700"
        >
          {errors.minPrice}
        </p>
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
          className={`${fieldClass} border-slate-400`}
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
