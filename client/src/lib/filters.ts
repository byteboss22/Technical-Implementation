import type { Property } from '@shared/types';

export type PropertyTypeFilter = Property['propertyType'] | 'all';

export interface FilterValues {
  /** Kept as a string so the input can be empty or mid-edit; validated before use. */
  minPrice: string;
  propertyType: PropertyTypeFilter;
}

export interface FilterErrors {
  minPrice?: string;
}

export const DEFAULT_FILTERS: FilterValues = { minPrice: '', propertyType: 'all' };

export const PROPERTY_TYPES: readonly Property['propertyType'][] = [
  'single-family',
  'condo',
  'townhouse',
];

/** Matches server/src/validation.ts. */
export const MAX_PRICE = 100_000_000;

export function validateMinPrice(raw: string): string | undefined {
  const value = raw.trim();
  if (value === '') return undefined;
  if (!/^\d+$/.test(value)) return 'Enter a whole number of dollars, 0 or more, without commas.';
  if (Number(value) > MAX_PRICE) return 'Enter an amount of $100,000,000 or less.';
  return undefined;
}

export function validateFilters(filters: FilterValues): FilterErrors {
  const minPrice = validateMinPrice(filters.minPrice);
  return minPrice ? { minPrice } : {};
}

export function isValid(filters: FilterValues): boolean {
  return Object.keys(validateFilters(filters)).length === 0;
}

function isPropertyTypeFilter(value: string): value is PropertyTypeFilter {
  return value === 'all' || (PROPERTY_TYPES as readonly string[]).includes(value);
}

/** Reads filters from a URL query string, silently dropping invalid values. */
export function parseFilters(search: string): FilterValues {
  const params = new URLSearchParams(search);
  const minPrice = (params.get('minPrice') ?? '').trim();
  const propertyType = params.get('propertyType') ?? 'all';
  return {
    minPrice: validateMinPrice(minPrice) ? '' : minPrice,
    propertyType: isPropertyTypeFilter(propertyType) ? propertyType : 'all',
  };
}

/** Serialises filters to the query string shared by the page URL and the API. */
export function toQueryString(filters: FilterValues): string {
  const params = new URLSearchParams();
  const minPrice = filters.minPrice.trim();
  if (minPrice) params.set('minPrice', minPrice);
  if (filters.propertyType !== 'all') params.set('propertyType', filters.propertyType);
  return params.toString();
}
