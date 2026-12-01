import { describe, expect, it } from 'vitest';
import { parseFilters, toQueryString, validateFilters, validateMinPrice } from './filters';

describe('validateMinPrice', () => {
  it.each(['', '0', '500000', '100000000', ' 750000 '])('accepts %j', (v) => {
    expect(validateMinPrice(v)).toBeUndefined();
  });

  it.each(['-5', '1.5', '1e6', 'abc', '500,000'])('rejects %j as not a whole number', (v) => {
    expect(validateMinPrice(v)).toMatch(/whole number/);
  });

  it('rejects amounts above the maximum', () => {
    expect(validateMinPrice('100000001')).toMatch(/100,000,000 or less/);
  });
});

describe('parseFilters', () => {
  it('reads valid params', () => {
    expect(parseFilters('?minPrice=800000&propertyType=condo')).toEqual({
      minPrice: '800000',
      propertyType: 'condo',
    });
  });

  it('drops invalid or unknown values instead of failing', () => {
    expect(parseFilters('?minPrice=-1&propertyType=castle&foo=bar')).toEqual({
      minPrice: '',
      propertyType: 'all',
    });
  });
});

describe('toQueryString', () => {
  it('omits defaults', () => {
    expect(toQueryString({ minPrice: '', propertyType: 'all' })).toBe('');
  });

  it('round-trips through parseFilters', () => {
    const filters = { minPrice: '500000', propertyType: 'townhouse' as const };
    expect(parseFilters(`?${toQueryString(filters)}`)).toEqual(filters);
  });
});

describe('validateFilters', () => {
  it('returns no errors for valid filters', () => {
    expect(validateFilters({ minPrice: '1', propertyType: 'all' })).toEqual({});
  });
  it('keys errors by field', () => {
    expect(validateFilters({ minPrice: '-1', propertyType: 'all' })).toHaveProperty('minPrice');
  });
});
