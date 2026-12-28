import { act, renderHook } from '@testing-library/react';
import useMidiIgnoredRoots, {
  MIDI_IGNORED_ROOTS_STORAGE_KEY,
  isIgnoredRootPath,
  parseIgnoredRoots,
} from './useMidiIgnoredRoots';
import storage from '../../storage/storage';

jest.mock('../../storage/storage', () => jest.fn(() => Promise.resolve(null)));

describe('useMidiIgnoredRoots', () => {
  beforeEach(() => {
    storage.mockClear();
    storage.mockResolvedValue(null);
  });

  test('parseIgnoredRoots drops blanks and duplicates', () => {
    expect(
      parseIgnoredRoots({
        roots: ['/Users/me/Music/Skip', '/Users/me/Music/Skip/', '', '  '],
      }),
    ).toEqual({ roots: ['/Users/me/Music/Skip'] });
    expect(isIgnoredRootPath('/Users/me/Music/Skip/loop.mid', [
      '/Users/me/Music/Skip',
    ])).toBe(true);
    expect(
      isIgnoredRootPath('/Users/me/Music/Keep/loop.mid', [
        '/Users/me/Music/Skip',
      ]),
    ).toBe(false);
  });

  test('adds and removes ignored folder paths', async () => {
    const { result } = renderHook(() => useMidiIgnoredRoots());
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      result.current.addRoot('/Users/me/Music/Skip');
    });
    expect(result.current.roots).toEqual(['/Users/me/Music/Skip']);
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      { roots: ['/Users/me/Music/Skip'] },
      MIDI_IGNORED_ROOTS_STORAGE_KEY,
    );
    act(() => {
      result.current.removeRoot('/Users/me/Music/Skip');
    });
    expect(result.current.roots).toEqual([]);
  });
});
