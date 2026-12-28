import {
  DEFAULT_PLUGIN_SORT,
  SORT_COMPANY_AZ,
  SORT_COMPANY_ZA,
  SORT_NAME_AZ,
  SORT_NAME_ZA,
  SORT_NEW_FIRST,
  normalizePluginSort,
  sortPlugins,
} from './pluginSort';

const catalog = [
  { name: 'Pro-Q 3', company: 'FabFilter' },
  { name: 'ValhallaRoom', company: 'Valhalla' },
  { name: 'Ozone', company: 'iZotope' },
];

const scanRows = [
  { id: 'lib', status: 'inLibrary', hit: { name: 'Pro-Q 3', company: 'FabFilter' } },
  { id: 'new', status: 'new', hit: { name: 'Mystery EQ', company: 'Acme' } },
  { id: 'cat', status: 'inCatalog', hit: { name: 'ValhallaRoom', company: 'Valhalla' } },
  {
    id: 'ignored',
    status: 'new',
    ignored: true,
    hit: { name: 'Skip Me', company: 'Zed' },
  },
];

describe('pluginSort', () => {
  test('unknown values fall back to name A–Z', () => {
    expect(normalizePluginSort('nope')).toBe(DEFAULT_PLUGIN_SORT);
    expect(normalizePluginSort(SORT_NEW_FIRST)).toBe(DEFAULT_PLUGIN_SORT);
    expect(normalizePluginSort(SORT_NEW_FIRST, { allowNewFirst: true })).toBe(
      SORT_NEW_FIRST,
    );
  });

  test('sorts catalog plugins by name and company', () => {
    expect(sortPlugins(catalog, SORT_NAME_AZ).map((item) => item.name)).toEqual([
      'Ozone',
      'Pro-Q 3',
      'ValhallaRoom',
    ]);
    expect(sortPlugins(catalog, SORT_NAME_ZA).map((item) => item.name)).toEqual([
      'ValhallaRoom',
      'Pro-Q 3',
      'Ozone',
    ]);
    expect(
      sortPlugins(catalog, SORT_COMPANY_AZ).map((item) => item.company),
    ).toEqual(['FabFilter', 'iZotope', 'Valhalla']);
    expect(
      sortPlugins(catalog, SORT_COMPANY_ZA).map((item) => item.company),
    ).toEqual(['Valhalla', 'iZotope', 'FabFilter']);
  });

  test('New first puts new plugins ahead of catalog, library, and ignored', () => {
    expect(
      sortPlugins(scanRows, SORT_NEW_FIRST, { allowNewFirst: true }).map(
        (row) => row.id,
      ),
    ).toEqual(['new', 'cat', 'lib', 'ignored']);
  });
});
