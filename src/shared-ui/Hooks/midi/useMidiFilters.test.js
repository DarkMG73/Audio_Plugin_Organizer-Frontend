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

  test('song considering chip and compatible toggle filter after debounce', () => {
    const songItems = [
      {
        id: 'a',
        name: 'House Piano',
        key: 'C',
        keyMode: 'major',
        bpm: 120,
        usages: [{ kind: 'used', songName: 'Sunset' }],
      },
      {
        id: 'c',
        name: 'Soul Keys',
        key: 'A',
        keyMode: 'minor',
        bpm: 118,
        usages: [{ kind: 'considering', songName: 'Sunset' }],
      },
    ];
    const { result } = renderHook(() =>
      useMidiFilters(songItems, undefined, {
        songName: 'Sunset',
        key: 'C',
        keyMode: 'major',
        bpm: 120,
        compatible: true,
      }),
    );
    act(() => {
      jest.advanceTimersByTime(FILTER_DEBOUNCE_MS);
    });
    expect(result.current.visibleCount).toBe(2);

    act(() => {
      result.current.toggleSongChip('considering');
    });
    act(() => {
      jest.advanceTimersByTime(FILTER_DEBOUNCE_MS);
    });
    expect(result.current.visibleCount).toBe(1);
    expect(result.current.filteredItems[0].id).toBe('c');
    expect(result.current.songUsageKind).toBe('considering');
  });

  test('counts and pack facets include every non-system ancestor folder', () => {
    const nested = [
      {
        id: 'n',
        name: 'Hook',
        path: '/Users/me/Music/Niko Emotions/Cmin/House/120bpm/hook.mid',
        pack: '120bpm',
      },
    ];
    const { result } = renderHook(() => useMidiFilters(nested));
    expect(result.current.facets.packs.map((item) => item.value)).toEqual([
      '120bpm',
      'Cmin',
      'House',
      'Niko Emotions',
    ]);
    expect(result.current.counts.pack['Niko Emotions']).toBe(1);
    expect(result.current.counts.pack['120bpm']).toBe(1);
    expect(result.current.counts.quality.possibility).toBe(1);
    expect(result.current.counts.usage.unused).toBe(1);
  });
});
