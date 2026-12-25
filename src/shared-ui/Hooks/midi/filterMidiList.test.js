import {
  barBucket,
  effectiveMidiField,
  filterMidiItems,
  flattenMidiGroups,
  groupMidiItems,
  hasActiveMidiFilters,
  matchesMidiSearch,
  sortMidiItems,
} from './filterMidiList';

function row(overrides) {
  return {
    id: 'a',
    name: 'House Piano',
    key: 'C',
    keyMode: 'major',
    bpm: 120,
    barCount: 8,
    role: 'chords',
    instruments: ['piano'],
    style: 'house',
    pack: 'House Pack',
    quality: 'must-use',
    notes: 'warm pad',
    path: '/Users/me/Music/House Pack/House_Piano.mid',
    usages: [{ kind: 'used', songName: 'Sunset' }],
    tags: ['loop'],
    ...overrides,
  };
}

const library = [
  row({ id: 'a' }),
  row({
    id: 'b',
    name: 'Trap Hats',
    key: 'A',
    keyMode: 'minor',
    bpm: 140,
    barCount: 4,
    role: 'rhythm',
    instruments: ['hihat', 'drums'],
    style: 'trap',
    pack: 'Trap',
    quality: 'low-quality',
    notes: '',
    path: '/Users/me/Music/Trap/Trap_Hats.mid',
    usages: [],
    tags: [],
  }),
  row({
    id: 'c',
    name: 'Soul Keys',
    key: 'F',
    keyMode: 'minor',
    bpm: 90,
    barCount: 16,
    role: 'chords',
    instruments: ['keys'],
    style: 'soul',
    pack: 'Soul',
    quality: 'possibility',
    notes: 'rhodes',
    path: '/Users/me/Music/Soul/Soul_Keys.mid',
    usages: [{ kind: 'considering', songName: 'Sunset' }],
    tags: [],
  }),
];

describe('filterMidiList', () => {
  test('prefers user overrides for display fields', () => {
    expect(
      effectiveMidiField(
        row({ overrides: { name: 'My Piano', bpm: 118 } }),
        'name',
      ),
    ).toBe('My Piano');
    expect(
      effectiveMidiField(row({ overrides: { bpm: 118 } }), 'bpm'),
    ).toBe(118);
    expect(effectiveMidiField(row(), 'name')).toBe('House Piano');
  });

  test('ANDs across categories and ORs within a category', () => {
    const bothRoles = filterMidiItems(library, {
      filters: { role: ['chords', 'rhythm'] },
    });
    expect(bothRoles.map((item) => item.id).sort()).toEqual(['a', 'b', 'c']);

    const houseChords = filterMidiItems(library, {
      filters: { role: ['chords'], style: ['house'] },
    });
    expect(houseChords.map((item) => item.id)).toEqual(['a']);
  });

  test('search looks at name, pack, notes, songs, style, instrument, tags, and filename', () => {
    expect(matchesMidiSearch(library[0], 'house piano')).toBe(true);
    expect(filterMidiItems(library, { search: 'sunset' }).map((item) => item.id).sort()).toEqual(
      ['a', 'c'],
    );
    expect(filterMidiItems(library, { search: 'Trap_Hats' }).map((item) => item.id)).toEqual(
      ['b'],
    );
    expect(filterMidiItems(library, { search: 'loop' }).map((item) => item.id)).toEqual(
      ['a'],
    );
    expect(filterMidiItems(library, { search: 'rhodes' }).map((item) => item.id)).toEqual(
      ['c'],
    );
  });

  test('Hide Low Quality drops low-quality rows', () => {
    expect(
      filterMidiItems(library, { hideLowQuality: true }).map((item) => item.id).sort(),
    ).toEqual(['a', 'c']);
  });

  test('BPM range and bar buckets filter numerically', () => {
    expect(barBucket(8)).toBe('8');
    expect(barBucket(40)).toBe('32+');
    expect(
      filterMidiItems(library, { bpmMin: 100, bpmMax: 130 }).map((item) => item.id),
    ).toEqual(['a']);
    expect(
      filterMidiItems(library, { filters: { bars: ['8'] } }).map((item) => item.id),
    ).toEqual(['a']);
    expect(
      filterMidiItems(library, { filters: { bars: ['16'] } }).map((item) => item.id),
    ).toEqual(['c']);
  });

  test('usage unused / considering / used and song name', () => {
    expect(
      filterMidiItems(library, { filters: { usage: ['unused'] } }).map(
        (item) => item.id,
      ),
    ).toEqual(['b']);
    expect(
      filterMidiItems(library, { filters: { usage: ['used'] } }).map(
        (item) => item.id,
      ),
    ).toEqual(['a']);
    expect(
      filterMidiItems(library, { filters: { song: ['Sunset'] } }).map(
        (item) => item.id,
      ).sort(),
    ).toEqual(['a', 'c']);
  });

  test('sorts by name, BPM, quality, and key', () => {
    expect(sortMidiItems(library, 'name').map((item) => item.id)).toEqual([
      'a',
      'c',
      'b',
    ]);
    expect(sortMidiItems(library, 'bpm').map((item) => item.id)).toEqual([
      'c',
      'a',
      'b',
    ]);
    expect(sortMidiItems(library, 'quality').map((item) => item.id)).toEqual([
      'a',
      'c',
      'b',
    ]);
    expect(sortMidiItems(library, 'key').map((item) => item.id)).toEqual([
      'a',
      'c',
      'b',
    ]);
  });

  test('groups by pack and flattens headers', () => {
    const grouped = groupMidiItems(sortMidiItems(library, 'name'), 'pack');
    expect(grouped.map((group) => group.label).sort()).toEqual([
      'House Pack',
      'Soul',
      'Trap',
    ]);
    const rows = flattenMidiGroups(grouped);
    expect(rows.some((entry) => entry.type === 'group')).toBe(true);
    expect(rows.filter((entry) => entry.type === 'item')).toHaveLength(3);
  });

  test('hasActiveMidiFilters treats search, hide-low-quality, and BPM as active', () => {
    expect(hasActiveMidiFilters({ filters: {} })).toBe(false);
    expect(hasActiveMidiFilters({ search: 'piano' })).toBe(true);
    expect(hasActiveMidiFilters({ hideLowQuality: true })).toBe(true);
    expect(hasActiveMidiFilters({ bpmMin: '' })).toBe(false);
    expect(hasActiveMidiFilters({ bpmMin: 80 })).toBe(true);
    expect(hasActiveMidiFilters({ filters: { role: ['chords'] } })).toBe(true);
  });
});
