import {
  bpmFromFileName,
  bpmIsCompatible,
  keysAreCompatible,
  midiIsCompatible,
  pitchClassOf,
  relativePitchClass,
} from './midiCompatible';

describe('midiCompatible', () => {
  test('treats enharmonic pitch classes as the same key', () => {
    expect(pitchClassOf('C#')).toBe(pitchClassOf('Db'));
    expect(pitchClassOf('Gb')).toBe(pitchClassOf('F#'));
    expect(keysAreCompatible('C#', 'major', 'Db', 'major')).toBe(true);
    expect(keysAreCompatible('C', 'minor', 'C', 'major')).toBe(true);
  });

  test('matches relative major and minor', () => {
    expect(relativePitchClass(0, 'major')).toBe(9);
    expect(relativePitchClass(9, 'minor')).toBe(0);
    expect(keysAreCompatible('A', 'minor', 'C', 'major')).toBe(true);
    expect(keysAreCompatible('C', 'major', 'A', 'minor')).toBe(true);
    expect(keysAreCompatible('A', 'major', 'C', 'major')).toBe(false);
  });

  test('BPM matches within 5, or 8 percent from a filename BPM', () => {
    expect(bpmFromFileName('hook_128bpm_Cmin.mid')).toBe(128);
    expect(
      bpmIsCompatible({ bpm: 125, fieldSources: { bpm: 'midi-meta' } }, 120),
    ).toBe(true);
    expect(
      bpmIsCompatible({ bpm: 126, fieldSources: { bpm: 'midi-meta' } }, 120),
    ).toBe(false);
    expect(
      bpmIsCompatible({ bpm: 110, fieldSources: { bpm: 'filename' } }, 120),
    ).toBe(false);
    expect(
      bpmIsCompatible({ bpm: 111, fieldSources: { bpm: 'filename' } }, 120),
    ).toBe(true);
    expect(
      bpmIsCompatible({ fileName: 'loop_110bpm.mid' }, 120),
    ).toBe(false);
    expect(
      bpmIsCompatible({ fileName: 'loop_128bpm.mid' }, 125),
    ).toBe(true);
  });

  test('compatible requires key and BPM when both are set on the song', () => {
    const row = {
      key: 'A',
      keyMode: 'minor',
      bpm: 120,
      fieldSources: { bpm: 'midi-meta' },
    };
    expect(
      midiIsCompatible(row, { key: 'C', keyMode: 'major', bpm: 120 }),
    ).toBe(true);
    expect(
      midiIsCompatible(row, { key: 'C', keyMode: 'major', bpm: 90 }),
    ).toBe(false);
    expect(
      midiIsCompatible(
        { ...row, key: 'D' },
        { key: 'C', keyMode: 'major', bpm: 120 },
      ),
    ).toBe(false);
    expect(midiIsCompatible(row, { key: '', keyMode: '', bpm: '' })).toBe(true);
  });
});
