import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedValue } from './useDebouncedValue';
import { FAVORITES_KEY, useFavorites } from './useFavorites';

describe('useDebouncedValue', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('only emits the latest value after the delay', () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 300), {
      initialProps: { v: 'a' },
    });
    rerender({ v: 'ab' });
    act(() => vi.advanceTimersByTime(200));
    rerender({ v: 'abc' });
    act(() => vi.advanceTimersByTime(200));
    expect(result.current).toBe('a'); // timer restarted on each change

    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe('abc');
  });
});

describe('useFavorites', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('persists to localStorage and restores on remount', () => {
    const first = renderHook(() => useFavorites());
    act(() => first.result.current.toggleFavorite('prop-101'));
    expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual(['prop-101']);
    first.unmount();

    const second = renderHook(() => useFavorites());
    expect(second.result.current.favorites.has('prop-101')).toBe(true);
    expect(second.result.current.persisted).toBe(true);
  });

  it('ignores corrupt stored data', () => {
    localStorage.setItem(FAVORITES_KEY, '{not json');
    const { result } = renderHook(() => useFavorites());
    expect(result.current.favorites.size).toBe(0);
  });

  it('falls back to in-memory state when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const { result } = renderHook(() => useFavorites());
    act(() => result.current.toggleFavorite('prop-102'));
    expect(result.current.favorites.has('prop-102')).toBe(true);
    expect(result.current.persisted).toBe(false);
  });

  it('syncs when another tab changes favorites', () => {
    const { result } = renderHook(() => useFavorites());
    act(() => {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(['prop-103']));
      window.dispatchEvent(new StorageEvent('storage', { key: FAVORITES_KEY }));
    });
    expect(result.current.favorites.has('prop-103')).toBe(true);
  });
});
