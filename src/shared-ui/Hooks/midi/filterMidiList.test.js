import {
  barBucket,
  displayMidiName,
  effectiveMidiField,
  filterMidiItems,
  flattenMidiGroups,
  groupMidiItems,
  hasActiveMidiFilters,
  matchesMidiSearch,
  midiFacetOptions,
  midiFilterOptionCounts,
  packsOf,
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
  test('displayMidiName replaces underscores with spaces', () => {
    expect(displayMidiName('Cmin_90bpm_Piano_lofi')).toBe(
      'Cmin 90bpm Piano lofi',
    );
    expect(displayMidiName('Hook__Fill')).toBe('Hook Fill');
  });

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

  test('song chips keep considering and used to the current song', () => {
    expect(
      filterMidiItems(library, {
        songUsageKind: 'considering',
        songName: 'Sunset',
      }).map((item) => item.id),
    ).toEqual(['c']);
    expect(
      filterMidiItems(library, {
        songUsageKind: 'used',
        songName: 'Sunset',
      }).map((item) => item.id),
    ).toEqual(['a']);
  });

  test('compatible toggle keeps relative-key and nearby-BPM files', () => {
    const compatible = filterMidiItems(library, {
      compatible: true,
      songName: 'Sunset',
      songKey: 'A',
      songKeyMode: 'minor',
      songBpm: 120,
    });
    expect(compatible.map((item) => item.id)).toEqual(['a']);
    expect(
      hasActiveMidiFilters({
        compatible: true,
        songName: 'Sunset',
        songKey: 'A',
        songBpm: 120,
      }),
    ).toBe(true);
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

  test('a nested file belongs to every non-system parent pack', () => {
    const nested = row({
      id: 'n',
      name: 'Emotions Hook',
      pack: '120bpm',
      path: '/Users/me/Music/Niko Emotions/Cmin/House/120bpm/hook.mid',
      usages: [],
      tags: [],
    });
    expect(packsOf(nested)).toEqual([
      'Niko Emotions',
      'Cmin',
      'House',
      '120bpm',
    ]);
    expect(
      filterMidiItems([nested, ...library], {
        filters: { pack: ['Niko Emotions'] },
      }).map((item) => item.id),
    ).toEqual(['n']);
    expect(
      filterMidiItems([nested], { filters: { pack: ['House'] } }).map(
        (item) => item.id,
      ),
    ).toEqual(['n']);
    expect(
      filterMidiItems([nested], { search: 'niko' }).map((item) => item.id),
    ).toEqual(['n']);
    const grouped = groupMidiItems([nested], 'pack');
    expect(grouped.map((group) => group.label)).toEqual([
      'Niko Emotions',
      'Cmin',
      'House',
      '120bpm',
    ]);
    expect(grouped.every((group) => group.items[0].id === 'n')).toBe(true);
    const packRows = flattenMidiGroups(grouped);
    expect(packRows.filter((entry) => entry.type === 'item')).toHaveLength(4);
    expect(
      new Set(
        packRows
          .filter((entry) => entry.type === 'item')
          .map((entry) => entry.id),
      ).size,
    ).toBe(4);
    const facets = midiFacetOptions([nested]);
    expect(facets.packs.map((option) => option.value)).toEqual([
      '120bpm',
      'Cmin',
      'House',
      'Niko Emotions',
    ]);
    expect(facets.packs.map((option) => option.label)).toEqual([
      '120bpm',
      'Cmin',
      'House',
      'Niko Emotions',
    ]);
    expect(
      facets.packs.some((option) => option.value.includes('/Users')),
    ).toBe(false);
    const counts = midiFilterOptionCounts([nested]);
    expect(counts.pack['Niko Emotions']).toBe(1);
    expect(counts.pack['120bpm']).toBe(1);
    expect(counts.quality['must-use']).toBe(1);
  });

  test('ignored pack folders leave search and grouping of other packs alone', () => {
    const nested = row({
      id: 'n',
      name: 'Emotions Hook',
      pack: '120bpm',
      path: '/Users/me/Music/Niko Emotions/Cmin/House/120bpm/hook.mid',
      usages: [],
      tags: [],
    });
    const rules = { extra: ['House'], allowed: [] };
    expect(packsOf(nested, rules)).toEqual([
      'Niko Emotions',
      'Cmin',
      '120bpm',
    ]);
    expect(
      groupMidiItems([nested], 'pack', rules).map((group) => group.label),
    ).toEqual(['Niko Emotions', 'Cmin', '120bpm']);
    expect(
      midiFacetOptions([nested], rules).packs.map((option) => option.value),
    ).toEqual(['120bpm', 'Cmin', 'Niko Emotions']);
    expect(
      filterMidiItems([nested], { search: 'house' }, rules).map(
        (item) => item.id,
      ),
    ).toEqual(['n']);
    expect(
      filterMidiItems(
        [nested],
        { filters: { pack: ['House'] } },
        rules,
      ),
    ).toEqual([]);
  });
});
