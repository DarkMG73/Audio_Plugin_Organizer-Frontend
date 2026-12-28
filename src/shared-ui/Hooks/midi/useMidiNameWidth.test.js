import { act, renderHook } from '@testing-library/react';
import useMidiNameWidth, {
  MIDI_NAME_WIDTH_STORAGE_KEY,
} from './useMidiNameWidth';
import storage from '../../storage/storage';
import {
  DEFAULT_MIDI_NAME_WIDTH,
  MAX_MIDI_NAME_WIDTH,
  MIN_MIDI_NAME_WIDTH,
} from './midiListLayout';

jest.mock('../../storage/storage', () => jest.fn(() => Promise.resolve(null)));

describe('useMidiNameWidth', () => {
  beforeEach(() => {
    storage.mockClear();
    storage.mockResolvedValue(null);
  });

  test('loads a stored name width and commits a clamped value', async () => {
    storage.mockResolvedValueOnce({ nameWidth: 360 });
    const { result } = renderHook(() => useMidiNameWidth());
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.nameWidth).toBe(360);

    act(() => {
      result.current.commitWidth(900);
    });
    expect(result.current.nameWidth).toBe(MAX_MIDI_NAME_WIDTH);
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      { nameWidth: MAX_MIDI_NAME_WIDTH },
      MIDI_NAME_WIDTH_STORAGE_KEY,
    );
  });

  test('resets to the compact default width', async () => {
    const { result } = renderHook(() => useMidiNameWidth());
    await act(async () => {
      await Promise.resolve();
    });
    act(() => {
      result.current.commitWidth(MIN_MIDI_NAME_WIDTH);
    });
    act(() => {
      result.current.resetWidth();
    });
    expect(result.current.nameWidth).toBe(DEFAULT_MIDI_NAME_WIDTH);
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      { nameWidth: DEFAULT_MIDI_NAME_WIDTH },
      MIDI_NAME_WIDTH_STORAGE_KEY,
    );
  });
});
