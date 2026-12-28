import { act, renderHook } from '@testing-library/react';
import useMidiSong, {
  MIDI_CURRENT_SONG_STORAGE_KEY,
  parseCurrentSong,
} from './useMidiSong';
import storage from '../../storage/storage';

jest.mock('../../storage/storage', () => jest.fn(() => Promise.resolve(null)));

describe('useMidiSong', () => {
  beforeEach(() => {
    storage.mockClear();
    storage.mockResolvedValue(null);
  });

  test('parseCurrentSong keeps a trimmed name, key, mode, BPM, and compatible', () => {
    expect(parseCurrentSong(null)).toEqual({
      songName: '',
      key: '',
      keyMode: '',
      bpm: '',
      compatible: false,
    });
    expect(
      parseCurrentSong({
        songName: ' Sunset ',
        key: 'C',
        keyMode: 'minor',
        bpm: 128,
        compatible: 1,
      }),
    ).toEqual({
      songName: 'Sunset',
      key: 'C',
      keyMode: 'minor',
      bpm: '128',
      compatible: true,
    });
  });

  test('persists the current song workspace', async () => {
    const { result } = renderHook(() => useMidiSong());
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      result.current.setSongName('Sunset');
      result.current.setKey('C');
      result.current.setCompatible(true);
    });
    expect(result.current.songName).toBe('Sunset');
    expect(result.current.key).toBe('C');
    expect(result.current.compatible).toBe(true);
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      expect.objectContaining({
        songName: 'Sunset',
        key: 'C',
        compatible: true,
      }),
      MIDI_CURRENT_SONG_STORAGE_KEY,
    );
  });
});
