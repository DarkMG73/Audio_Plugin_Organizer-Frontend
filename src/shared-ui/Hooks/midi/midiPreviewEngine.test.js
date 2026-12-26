import {
  createMidiPreviewEngine,
  flattenNotes,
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
});
