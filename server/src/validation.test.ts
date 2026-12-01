import { describe, expect, it } from 'vitest';
import { parsePropertyQuery } from './validation';

describe('parsePropertyQuery', () => {
  it('accepts an empty query', () => {
    expect(parsePropertyQuery({})).toEqual({ ok: true, value: {} });
  });

  it('parses valid filters', () => {
    expect(parsePropertyQuery({ minPrice: '500000', propertyType: 'condo' })).toEqual({
      ok: true,
      value: { minPrice: 500000, propertyType: 'condo' },
    });
  });

  it('treats blank values and "all" as no filter', () => {
    expect(parsePropertyQuery({ minPrice: '', propertyType: 'all' })).toEqual({
      ok: true,
      value: {},
    });
  });

  it.each([['-5'], ['1.5'], ['abc'], ['1e6'], [['1', '2']]])('rejects minPrice %j', (minPrice) => {
    expect(parsePropertyQuery({ minPrice })).toMatchObject({ ok: false });
  });

  it('rejects minPrice above the maximum', () => {
    expect(parsePropertyQuery({ minPrice: '100000001' })).toMatchObject({ ok: false });
  });

  it.each([['castle'], [['condo', 'townhouse']]])('rejects propertyType %j', (propertyType) => {
    expect(parsePropertyQuery({ propertyType })).toMatchObject({ ok: false });
  });
});
