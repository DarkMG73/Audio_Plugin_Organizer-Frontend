const fs = require('fs');
const path = require('path');

describe('Home add plugins entry', () => {
  test('Home mounts AddPluginsSheet and no longer mounts AddATool on the page', () => {
    const src = fs.readFileSync(path.join(__dirname, 'Home.js'), 'utf8');
    expect(src).toMatch(/AddPluginsSheet/);
    expect(src).not.toMatch(/<AddATool/);
  });

  test('ToolsRows empty state opens the sheet instead of AudioPluginSelector', () => {
    const src = fs.readFileSync(
      path.join(
        __dirname,
        '../../Components/ToolsRows/ToolsRows/ToolsRows.js',
      ),
      'utf8',
    );
    expect(src).toMatch(/Scan this Mac/);
    expect(src).toMatch(/Browse catalog/);
    expect(src).not.toMatch(/AudioPluginSelector/);
  });
});
