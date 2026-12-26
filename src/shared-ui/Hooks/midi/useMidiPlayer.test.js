import { act, renderHook } from '@testing-library/react';
import useMidiPlayer from './useMidiPlayer';
import { previewMidi } from './midiIpc';
import { getMidiPreviewEngine } from './midiPreviewEngine';

jest.mock('./midiIpc', () => ({
  previewMidi: jest.fn(),
}));

jest.mock('./midiPreviewEngine', () => {
  const engine = {
    play: jest.fn(() => ({ ok: true })),
    stop: jest.fn(),
    setLoop: jest.fn(),
    isPlaying: jest.fn(() => false),
  };
  return {
    getMidiPreviewEngine: () => engine,
  };
});

describe('useMidiPlayer', () => {
  beforeEach(() => {
    previewMidi.mockReset();
    previewMidi.mockResolvedValue({
      ok: true,
      preview: {
        id: 'a',
        durationSec: 1,
        bpm: 120,
        tracks: [
          {
            isDrum: false,
            notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 90 }],
          },
        ],
      },
    });
    const engine = getMidiPreviewEngine();
    engine.play.mockReset();
    engine.play.mockImplementation(() => ({ ok: true }));
    engine.stop.mockReset();
    engine.setLoop.mockReset();
  });

  test('loads a preview and starts the engine', async () => {
    const onPlayed = jest.fn();
    const { result } = renderHook(() => useMidiPlayer({ onPlayed }));
    await act(async () => {
      await result.current.play({ id: 'a', name: 'House_Piano' });
    });
    expect(previewMidi).toHaveBeenCalledWith('a');
    expect(getMidiPreviewEngine().play).toHaveBeenCalled();
    expect(result.current.playingId).toBe('a');
    expect(result.current.playingName).toBe('House Piano');
    expect(result.current.status).toBe('playing');
    expect(onPlayed).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({ lastPlayedAt: expect.any(String) }),
    );
  });

  test('toggle stops the same clip', async () => {
    const { result } = renderHook(() => useMidiPlayer());
    await act(async () => {
      await result.current.play({ id: 'a', name: 'Loop' });
    });
    act(() => {
      result.current.toggle({ id: 'a', name: 'Loop' });
    });
    expect(result.current.playingId).toBe(null);
    expect(result.current.status).toBe('idle');
    expect(getMidiPreviewEngine().stop).toHaveBeenCalled();
  });

  test('shows the IPC error when preview is refused', async () => {
    previewMidi.mockResolvedValueOnce({
      ok: false,
      error: 'Unknown MIDI file.',
    });
    const { result } = renderHook(() => useMidiPlayer());
    await act(async () => {
      await result.current.play({ id: 'missing' });
    });
    expect(result.current.status).toBe('error');
    expect(result.current.error).toBe('Unknown MIDI file.');
    expect(result.current.playingId).toBe(null);
  });
});
