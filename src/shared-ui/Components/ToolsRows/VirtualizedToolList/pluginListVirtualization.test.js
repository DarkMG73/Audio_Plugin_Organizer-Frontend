import {
  getPluginListColumnCount,
  getPluginRowEstimate,
  getToolsForVirtualRow,
  getVirtualRowCount,
  toolRowPropsAreEqual,
} from './pluginListVirtualization';

describe('pluginListVirtualization', () => {
  test('essentials and full grids follow the list container width', () => {
    expect(getPluginListColumnCount(1600, 'essentials')).toBe(4);
    expect(getPluginListColumnCount(1199, 'essentials')).toBe(3);
    expect(getPluginListColumnCount(699, 'essentials')).toBe(2);
    expect(getPluginListColumnCount(419, 'essentials')).toBe(1);
    expect(getPluginListColumnCount(1600, 'grid')).toBe(4);
    expect(getPluginListColumnCount(1600, 'full')).toBe(3);
    expect(getPluginListColumnCount(1000, 'full')).toBe(3);
    expect(getPluginListColumnCount(999, 'full')).toBe(2);
    expect(getPluginListColumnCount(640, 'full')).toBe(2);
    expect(getPluginListColumnCount(639, 'full')).toBe(1);
  });

  test('list and compact stay one column', () => {
    expect(getPluginListColumnCount(1200, 'list')).toBe(1);
    expect(getPluginListColumnCount(1200, 'compact')).toBe(1);
    expect(getPluginListColumnCount(1200, 'lines')).toBe(1);
  });

  test('compact rows are shorter than essentials cards', () => {
    expect(getPluginRowEstimate('compact', false)).toBeLessThan(
      getPluginRowEstimate('essentials', false),
    );
    expect(getPluginRowEstimate('list', false)).toBeLessThan(
      getPluginRowEstimate('full', false),
    );
    expect(getPluginRowEstimate('list', false)).toBeGreaterThan(
      getPluginRowEstimate('compact', false),
    );
  });

  test('chunks a 300-plugin grid into 75 rows of four', () => {
    const tools = Array.from({ length: 300 }, (_, i) => [`id-${i}`, `Plugin ${i}`]);
    expect(getVirtualRowCount(tools.length, 4)).toBe(75);
    expect(getToolsForVirtualRow(tools, 0, 4)).toEqual([
      ['id-0', 'Plugin 0'],
      ['id-1', 'Plugin 1'],
      ['id-2', 'Plugin 2'],
      ['id-3', 'Plugin 3'],
    ]);
    expect(getToolsForVirtualRow(tools, 74, 4)).toHaveLength(4);
  });

  test('memo comparator keeps the same tool object and openAll', () => {
    const tool = { name: 'Pro-Q 3' };
    expect(
      toolRowPropsAreEqual(
        { keyOne: 'a', openAll: false, tool },
        { keyOne: 'a', openAll: false, tool },
      ),
    ).toBe(true);
    expect(
      toolRowPropsAreEqual(
        { keyOne: 'a', openAll: false, tool },
        { keyOne: 'a', openAll: true, tool },
      ),
    ).toBe(false);
    expect(
      toolRowPropsAreEqual(
        { keyOne: 'a', openAll: false, tool, displayFormat: 'essentials' },
        { keyOne: 'a', openAll: false, tool, displayFormat: 'list' },
      ),
    ).toBe(false);
  });
});
