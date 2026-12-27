import { act, renderHook } from '@testing-library/react';
import useMidiPlayer from './useMidiPlayer';
import { previewMidi } from './midiIpc';
import { getMidiPreviewEngine } from './midiPreviewEngine';

jest.mock('./midiIpc', () => ({
  previewMidi: jest.fn(),
}));

jest.mock('./midiPreviewEngine', () => {
  const actual = jest.requireActual('./midiPreviewEngine');
  const engine = {
    play: jest.fn(() => ({ ok: true })),
    stop: jest.fn(),
    clear: jest.fn(),
    setLoop: jest.fn(),
    setClick: jest.fn(),
    setClickVolume: jest.fn(),
    isPlaying: jest.fn(() => false),
    getProgress: jest.fn(() => ({
      currentSec: 0,
      durationSec: 0,
      ratio: 0,
      notes: [],
    })),
  };
  return {
    ...actual,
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
    engine.clear.mockReset();
    engine.setLoop.mockReset();
    engine.setClick.mockReset();
    engine.setClickVolume.mockReset();
    engine.getProgress.mockReset();
    engine.getProgress.mockReturnValue({
      currentSec: 0.5,
      durationSec: 2,
      ratio: 0.25,
      notes: [],
    });
  });

  test('loads a preview and starts the engine', async () => {
    const onPlayed = jest.fn();
    const { result } = renderHook(() => useMidiPlayer({ onPlayed }));
    await act(async () => {
      await result.current.play({ id: 'a', name: 'House_Piano' });
    });
    expect(previewMidi).toHaveBeenCalledWith('a');
    expect(getMidiPreviewEngine().play).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a', bpm: 120 }),
      expect.objectContaining({
        loop: false,
        transpose: 0,
        matchTempo: false,
        click: false,
        clickVolume: 0.55,
        sourceBpm: 120,
        listedBpm: null,
      }),
    );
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
    expect(result.current.playingId).toBe('a');
    expect(result.current.status).toBe('idle');
    expect(getMidiPreviewEngine().stop).toHaveBeenCalled();
  });

  test('keeps the dock after the clip ends', async () => {
    const { result } = renderHook(() => useMidiPlayer());
    await act(async () => {
      await result.current.play({ id: 'a', name: 'Loop' });
    });
    const options = getMidiPreviewEngine().play.mock.calls[0][1];
    act(() => {
      options.onEnded();
    });
    expect(result.current.playingId).toBe('a');
    expect(result.current.playingName).toBe('Loop');
    expect(result.current.status).toBe('idle');
  });

  test('close dismisses the preview dock', async () => {
    const { result } = renderHook(() => useMidiPlayer());
    await act(async () => {
      await result.current.play({ id: 'a', name: 'Loop' });
    });
    act(() => {
      result.current.close();
    });
    expect(result.current.playingId).toBe(null);
    expect(result.current.playingName).toBe('');
    expect(result.current.status).toBe('idle');
    expect(getMidiPreviewEngine().clear).toHaveBeenCalled();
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
    expect(result.current.playingId).toBe('missing');
  });

  test('replays the current clip when transpose or tempo match changes', async () => {
    const { result } = renderHook(() => useMidiPlayer({ songBpm: 90 }));
    await act(async () => {
      await result.current.play({ id: 'a', name: 'House_Piano' });
    });
    expect(result.current.hasSongBpm).toBe(true);
    act(() => {
      result.current.setTranspose(3);
      result.current.setMatchTempo(true);
    });
    expect(result.current.transpose).toBe(3);
    expect(result.current.matchTempo).toBe(true);
    expect(getMidiPreviewEngine().play).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a' }),
      expect.objectContaining({
        transpose: 3,
        matchTempo: true,
        songBpm: 90,
        sourceBpm: 120,
        startAtRatio: 0.25,
      }),
    );
  });

  test('passes the listed file BPM so preview is not stuck at 120', async () => {
    const { result } = renderHook(() => useMidiPlayer());
    await act(async () => {
      await result.current.play({ id: 'a', name: 'Hook_180bpm', bpm: 180 });
    });
    expect(getMidiPreviewEngine().play).toHaveBeenCalledWith(
      expect.objectContaining({ bpm: 120 }),
      expect.objectContaining({
        matchTempo: false,
        sourceBpm: 120,
        listedBpm: 180,
      }),
    );
  });

  test('toggles click and volume on the running engine', async () => {
    const { result } = renderHook(() => useMidiPlayer());
    await act(async () => {
      await result.current.play({ id: 'a', name: 'House_Piano' });
    });
    const playCount = getMidiPreviewEngine().play.mock.calls.length;
    act(() => {
      result.current.setClick(true);
      result.current.setClickVolume(0.2);
    });
    expect(result.current.click).toBe(true);
    expect(result.current.clickVolume).toBe(0.2);
    expect(getMidiPreviewEngine().setClick).toHaveBeenCalledWith(true);
    expect(getMidiPreviewEngine().setClickVolume).toHaveBeenCalledWith(0.2);
    expect(getMidiPreviewEngine().play.mock.calls.length).toBe(playCount);
  });
});
