import { act, renderHook } from '@testing-library/react';
import useMidiPackIgnores, {
  MIDI_PACK_IGNORES_STORAGE_KEY,
} from './useMidiPackIgnores';
import storage from '../../storage/storage';

jest.mock('../../storage/storage', () => jest.fn(() => Promise.resolve(null)));

describe('useMidiPackIgnores', () => {
  beforeEach(() => {
    storage.mockClear();
    storage.mockResolvedValue(null);
  });

  test('adds extra folder names and allows a system folder', async () => {
    const { result } = renderHook(() => useMidiPackIgnores());
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      result.current.addExtra('MIDI');
      result.current.allowSystem('Music');
    });
    expect(result.current.rules.extra).toEqual(['MIDI']);
    expect(result.current.rules.allowed).toEqual(['Music']);
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      { extra: ['MIDI'], allowed: ['Music'] },
      MIDI_PACK_IGNORES_STORAGE_KEY,
    );
  });
});
