import {
  applyMidiUsage,
  fieldSourceLabel,
  midiFilesAssignedToSong,
  normalizeMidiUsages,
  removeMidiUsage,
  setMidiOverride,
  songNamesFromItems,
  songUsageCounts,
  usageBadgeLabel,
} from './midiUsages';

describe('midiUsages', () => {
  test('upgrades considering to used for the same song and keeps stored casing', () => {
    const usages = applyMidiUsage(
      [{ kind: 'considering', songName: 'Night Drive' }],
      'used',
      'night drive',
      '2026-01-01T00:00:00.000Z',
    );
    expect(usages).toEqual([
      {
        kind: 'used',
        songName: 'Night Drive',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
  });

  test('keeps considering on a different song', () => {
    const usages = normalizeMidiUsages([
      { kind: 'considering', songName: 'Night Drive' },
      { kind: 'used', songName: 'Skyline' },
    ]);
    expect(usages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'considering', songName: 'Night Drive' }),
        expect.objectContaining({ kind: 'used', songName: 'Skyline' }),
      ]),
    );
    expect(usages).toHaveLength(2);
  });

  test('ignores blank song names', () => {
    expect(applyMidiUsage([], 'used', '   ')).toEqual([]);
  });

  test('removes a song usage without touching other songs', () => {
    const usages = removeMidiUsage(
      [
        { kind: 'used', songName: 'Night Drive' },
        { kind: 'considering', songName: 'Skyline' },
      ],
      'night drive',
    );
    expect(usages).toEqual([
      expect.objectContaining({
        kind: 'considering',
        songName: 'Skyline',
      }),
    ]);
    expect(removeMidiUsage(usages, 'Skyline')).toEqual([]);
    expect(removeMidiUsage(usages, '   ')).toEqual(usages);
  });

  test('lists selected files assigned to the current song', () => {
    expect(
      midiFilesAssignedToSong(
        [
          { id: 'a', usages: [{ kind: 'used', songName: 'Sunset' }] },
          { id: 'b', usages: [{ kind: 'considering', songName: 'Sunset' }] },
          { id: 'c', usages: [{ kind: 'used', songName: 'Skyline' }] },
        ],
        new Set(['a', 'c', 'missing']),
        'sunset',
      ),
    ).toEqual(['a']);
  });

  test('builds badges and unique song names', () => {
    expect(
      usageBadgeLabel({ kind: 'used', songName: 'Sunset' }),
    ).toBe('Used · Sunset');
    expect(
      songNamesFromItems([
        { usages: [{ kind: 'used', songName: 'Sunset' }] },
        { usages: [{ kind: 'considering', songName: 'Skyline' }] },
      ]),
    ).toEqual(['Skyline', 'Sunset']);
    expect(
      songUsageCounts(
        [
          { usages: [{ kind: 'used', songName: 'Sunset' }] },
          { usages: [{ kind: 'considering', songName: 'sunset' }] },
          { usages: [{ kind: 'used', songName: 'Skyline' }] },
        ],
        'Sunset',
      ),
    ).toEqual({ considering: 1, used: 1 });
  });

  test('field source prefers override, then MIDI meta or filename', () => {
    const item = {
      key: 'C',
      overrides: { bpm: 118 },
      fieldSources: { key: 'midi-meta', bpm: 'filename', style: 'filename' },
    };
    expect(fieldSourceLabel(item, 'key')).toBe('from MIDI');
    expect(fieldSourceLabel(item, 'bpm')).toBe('your override');
    expect(fieldSourceLabel(item, 'style')).toBe('from filename');
  });

  test('setMidiOverride writes and clears sparse keys', () => {
    expect(setMidiOverride({ key: 'C' }, 'bpm', 120)).toEqual({
      key: 'C',
      bpm: 120,
    });
    expect(setMidiOverride({ key: 'C', bpm: 120 }, 'bpm', '')).toEqual({
      key: 'C',
    });
  });
});
