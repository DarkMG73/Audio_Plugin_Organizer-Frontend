import {
  DEFAULT_MIDI_NAME_WIDTH,
  MAX_MIDI_NAME_WIDTH,
  MIN_MIDI_NAME_WIDTH,
  clampMidiNameWidth,
  parseMidiNameWidth,
} from './midiListLayout';

describe('midiListLayout', () => {
  test('clamps name width to the allowed range', () => {
    expect(clampMidiNameWidth(220)).toBe(220);
    expect(clampMidiNameWidth(40)).toBe(MIN_MIDI_NAME_WIDTH);
    expect(clampMidiNameWidth(900)).toBe(MAX_MIDI_NAME_WIDTH);
    expect(clampMidiNameWidth('not a number')).toBe(DEFAULT_MIDI_NAME_WIDTH);
  });

  test('parses stored name width objects and numbers', () => {
    expect(parseMidiNameWidth(null)).toBe(DEFAULT_MIDI_NAME_WIDTH);
    expect(parseMidiNameWidth(300)).toBe(300);
    expect(parseMidiNameWidth({ nameWidth: 400 })).toBe(400);
    expect(parseMidiNameWidth({ nameWidth: 12 })).toBe(MIN_MIDI_NAME_WIDTH);
  });
});
