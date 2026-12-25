import { act, renderHook } from '@testing-library/react';
import useMidiFilters from './useMidiFilters';
import { FILTER_DEBOUNCE_MS } from '../useDebouncedValue';

const items = [
  {
    id: 'a',
    name: 'House Piano',
    role: 'chords',
    style: 'house',
    quality: 'must-use',
    bpm: 120,
    pack: 'House Pack',
  },
  {
    id: 'b',
    name: 'Trap Hats',
    role: 'rhythm',
    style: 'trap',
    quality: 'low-quality',
    bpm: 140,
    pack: 'Trap',
  },
];

describe('useMidiFilters', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('returns every row until filters debounce in', () => {
    const { result } = renderHook(() => useMidiFilters(items));
    expect(result.current.visibleCount).toBe(2);

    act(() => {
      result.current.toggleFilter('role', 'chords');
    });
    expect(result.current.visibleCount).toBe(2);

    act(() => {
      jest.advanceTimersByTime(FILTER_DEBOUNCE_MS);
    });
    expect(result.current.visibleCount).toBe(1);
    expect(result.current.filteredItems[0].id).toBe('a');
  });

  test('Hide Low Quality and clearFilters restore the full list', () => {
    const { result } = renderHook(() => useMidiFilters(items));
    act(() => {
      result.current.setHideLowQuality(true);
    });
    act(() => {
      jest.advanceTimersByTime(FILTER_DEBOUNCE_MS);
    });
    expect(result.current.visibleCount).toBe(1);

    act(() => {
      result.current.clearFilters();
    });
    act(() => {
      jest.advanceTimersByTime(FILTER_DEBOUNCE_MS);
    });
    expect(result.current.visibleCount).toBe(2);
    expect(result.current.hideLowQuality).toBe(false);
  });
});
