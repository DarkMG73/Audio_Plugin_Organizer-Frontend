import {
  clampTranspose,
  createMidiPreviewEngine,
  flattenNotes,
  playbackTimeScale,
  previewDurationSec,
} from './midiPreviewEngine';

function fakeAudioContext() {
  const nodes = [];
  const makeNode = (extra) => {
    const node = {
      connect: jest.fn(),
      start: jest.fn(),
      stop: jest.fn(),
      frequency: {
        value: 0,
        setValueAtTime: jest.fn(),
        exponentialRampToValueAtTime: jest.fn(),
      },
      gain: {
        value: 1,
        setValueAtTime: jest.fn(),
        linearRampToValueAtTime: jest.fn(),
        exponentialRampToValueAtTime: jest.fn(),
      },
      type: 'sine',
      ...extra,
    };
    nodes.push(node);
    return node;
  };
  return {
    currentTime: 1,
    sampleRate: 44100,
    state: 'running',
    destination: {},
    resume: jest.fn(() => Promise.resolve()),
    createGain: () => makeNode(),
    createOscillator: () => makeNode(),
    createBiquadFilter: () => makeNode(),
    createBuffer: (channels, length) => ({
      getChannelData: () => new Float32Array(length),
    }),
    createBufferSource: () => makeNode({ buffer: null }),
    nodes,
  };
}

describe('midiPreviewEngine', () => {
  test('flattens pitched and drum notes in time order', () => {
    const notes = flattenNotes({
      tracks: [
        {
          isDrum: false,
          notes: [{ midi: 64, time: 0.5, duration: 0.2, velocity: 90 }],
        },
        {
          isDrum: true,
          notes: [{ midi: 36, time: 0, duration: 0.1, velocity: 100 }],
        },
      ],
    });
    expect(notes.map((note) => note.midi)).toEqual([36, 64]);
    expect(notes[0].isDrum).toBe(true);
    expect(notes[1].isDrum).toBe(false);
  });

  test('schedules oscillators for a short clip', () => {
    const ctx = fakeAudioContext();
    const engine = createMidiPreviewEngine({ AudioContext: function Audio() { return ctx; } });
    const result = engine.play({
      durationSec: 0.5,
      tracks: [
        {
          isDrum: false,
          notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 100 }],
        },
      ],
    });
    expect(result.ok).toBe(true);
    expect(engine.isPlaying()).toBe(true);
    expect(ctx.nodes.some((node) => typeof node.start === 'function' && node.start.mock.calls.length)).toBe(
      true,
    );
    engine.stop();
    expect(engine.isPlaying()).toBe(false);
  });

  test('transposes pitched notes and leaves drums on their GM numbers', () => {
    const notes = flattenNotes(
      {
        tracks: [
          {
            isDrum: false,
            notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 90 }],
          },
          {
            isDrum: true,
            notes: [{ midi: 36, time: 0, duration: 0.1, velocity: 100 }],
          },
        ],
      },
      { transpose: 2 },
    );
    expect(notes.find((note) => !note.isDrum).midi).toBe(62);
    expect(notes.find((note) => note.isDrum).midi).toBe(36);
  });

  test('clamps transposed pitches to the MIDI range', () => {
    expect(clampTranspose(20)).toBe(12);
    expect(clampTranspose(-20)).toBe(-12);
    const high = flattenNotes(
      {
        tracks: [
          {
            isDrum: false,
            notes: [{ midi: 127, time: 0, duration: 0.2, velocity: 90 }],
          },
        ],
      },
      { transpose: 12 },
    );
    const low = flattenNotes(
      {
        tracks: [
          {
            isDrum: false,
            notes: [{ midi: 0, time: 0, duration: 0.2, velocity: 90 }],
          },
        ],
      },
      { transpose: -12 },
    );
    expect(high[0].midi).toBe(127);
    expect(low[0].midi).toBe(0);
  });

  test('time-stretches pitched and drum notes to the song BPM', () => {
    expect(playbackTimeScale(120, 60)).toBe(2);
    expect(playbackTimeScale(120, 240)).toBe(0.5);
    const preview = {
      durationSec: 2,
      bpm: 120,
      tracks: [
        {
          isDrum: false,
          notes: [{ midi: 60, time: 1, duration: 0.4, velocity: 90 }],
        },
        {
          isDrum: true,
          notes: [{ midi: 36, time: 1, duration: 0.1, velocity: 100 }],
        },
      ],
    };
    const notes = flattenNotes(preview, {
      matchTempo: true,
      songBpm: 60,
    });
    const pitched = notes.find((note) => !note.isDrum);
    const drum = notes.find((note) => note.isDrum);
    expect(pitched.time).toBe(2);
    expect(pitched.duration).toBeCloseTo(0.8);
    expect(drum.time).toBe(2);
    expect(drum.duration).toBeCloseTo(0.2);
    expect(previewDurationSec(preview, { matchTempo: true, songBpm: 60 })).toBe(
      4,
    );
    const untouched = flattenNotes(preview, { songBpm: 60 });
    expect(untouched[0].time).toBe(1);
  });

  test('reports clipped playback progress', () => {
    const ctx = fakeAudioContext();
    const engine = createMidiPreviewEngine({
      AudioContext: function Audio() {
        return ctx;
      },
    });
    engine.play({
      durationSec: 2,
      tracks: [
        {
          isDrum: false,
          notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 100 }],
        },
      ],
    });
    expect(engine.getProgress().ratio).toBe(0);
    ctx.currentTime = 1.54;
    const progress = engine.getProgress();
    expect(progress.currentSec).toBeCloseTo(0.5);
    expect(progress.durationSec).toBe(2);
    expect(progress.ratio).toBeCloseTo(0.25);
    expect(progress.notes).toHaveLength(1);
    engine.stop();
    expect(engine.getProgress().durationSec).toBe(0);
  });

  test('applies transpose and tempo match when playing', () => {
    const ctx = fakeAudioContext();
    const engine = createMidiPreviewEngine({
      AudioContext: function Audio() {
        return ctx;
      },
    });
    engine.play(
      {
        durationSec: 2,
        bpm: 120,
        tracks: [
          {
            isDrum: false,
            notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 100 }],
          },
        ],
      },
      { transpose: 3, matchTempo: true, songBpm: 60 },
    );
    const progress = engine.getProgress();
    expect(progress.durationSec).toBe(4);
    expect(progress.notes[0].midi).toBe(63);
    expect(progress.notes[0].duration).toBeCloseTo(0.4);
    engine.stop();
  });

  test('resumes from a start ratio after a live option change', () => {
    const ctx = fakeAudioContext();
    const engine = createMidiPreviewEngine({
      AudioContext: function Audio() {
        return ctx;
      },
    });
    engine.play({
      durationSec: 2,
      tracks: [
        {
          isDrum: false,
          notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 100 }],
        },
      ],
    });
    ctx.currentTime = 2;
    engine.play(
      {
        durationSec: 2,
        tracks: [
          {
            isDrum: false,
            notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 100 }],
          },
        ],
      },
      { transpose: 2, startAtRatio: 0.5 },
    );
    const progress = engine.getProgress();
    expect(progress.currentSec).toBeCloseTo(1);
    expect(progress.ratio).toBeCloseTo(0.5);
    expect(progress.notes[0].midi).toBe(62);
    engine.stop();
  });
});
