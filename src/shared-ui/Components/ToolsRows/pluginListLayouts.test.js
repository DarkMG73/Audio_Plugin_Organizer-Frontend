import {
  asItemList,
  isGridLayout,
  normalizeDisplayFormat,
} from './pluginListLayouts';

describe('pluginListLayouts', () => {
  test('normalizes legacy format ids', () => {
    expect(normalizeDisplayFormat('grid')).toBe('essentials');
    expect(normalizeDisplayFormat('lines')).toBe('list');
    expect(normalizeDisplayFormat('streamlined')).toBe('list');
    expect(normalizeDisplayFormat('minimal')).toBe('compact');
    expect(normalizeDisplayFormat('full')).toBe('full');
    expect(normalizeDisplayFormat('unknown')).toBe('essentials');
  });

  test('grid layouts are essentials and full', () => {
    expect(isGridLayout('essentials')).toBe(true);
    expect(isGridLayout('full')).toBe(true);
    expect(isGridLayout('grid')).toBe(true);
    expect(isGridLayout('list')).toBe(false);
    expect(isGridLayout('compact')).toBe(false);
  });

  test('asItemList flattens values', () => {
    expect(asItemList(['Audio', 'Filter'])).toEqual(['Audio', 'Filter']);
    expect(asItemList('Vibey Analog')).toEqual(['Vibey Analog']);
    expect(asItemList(true)).toEqual(['true']);
    expect(asItemList('')).toEqual([]);
  });

  test('asItemList drops blanks and spacer rows', () => {
    expect(asItemList(['EQ', ' ', '', 'SPACER-User Added ~ User Added'])).toEqual(
      ['EQ'],
    );
    expect(asItemList(['Vibey Analog', ' ', '/', ''])).toEqual(['Vibey Analog']);
    expect(asItemList(['  Digital Precision  ', '—', '-'])).toEqual([
      'Digital Precision',
    ]);
  });
});
