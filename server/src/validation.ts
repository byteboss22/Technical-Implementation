// Query validation for GET /api/properties. Keep in sync with shared/types.ts
// (Property['propertyType']) and client/src/lib/filters.ts.
export const PROPERTY_TYPES = ['single-family', 'condo', 'townhouse'] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

/** Upper bound keeps values inside Postgres INT and matches the client's limit. */
export const MAX_PRICE = 100_000_000;

export interface PropertyQuery {
  minPrice?: number;
  propertyType?: PropertyType;
}

export type ParseResult = { ok: true; value: PropertyQuery } | { ok: false; error: string };

export function parsePropertyQuery(query: Record<string, unknown>): ParseResult {
  const value: PropertyQuery = {};
  const { minPrice, propertyType } = query;

  if (minPrice !== undefined && minPrice !== '') {
    if (typeof minPrice !== 'string' || !/^\d+$/.test(minPrice)) {
      return { ok: false, error: 'minPrice must be a whole number of 0 or more' };
    }
    const n = Number(minPrice);
    if (n > MAX_PRICE) {
      return { ok: false, error: `minPrice must be ${MAX_PRICE} or less` };
    }
    value.minPrice = n;
  }

  if (propertyType !== undefined && propertyType !== '' && propertyType !== 'all') {
    if (
      typeof propertyType !== 'string' ||
      !(PROPERTY_TYPES as readonly string[]).includes(propertyType)
    ) {
      return { ok: false, error: `propertyType must be one of: all, ${PROPERTY_TYPES.join(', ')}` };
    }
    value.propertyType = propertyType as PropertyType;
  }

  return { ok: true, value };
}
