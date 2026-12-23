const fs = require('fs');
const path = require('path');

describe('Home add plugins entry', () => {
  test('Home mounts AddPluginsSheet and no longer mounts AddATool on the page', () => {
    const src = fs.readFileSync(path.join(__dirname, 'Home.js'), 'utf8');
    expect(src).toMatch(/AddPluginsSheet/);
    expect(src).not.toMatch(/<AddATool/);
  });

  test('catalog selector shows a loading state before the empty message', () => {
    const src = fs.readFileSync(
      path.join(
        __dirname,
        '../../Components/AudioPluginSelector/AudioPluginSelector.js',
      ),
      'utf8',
    );
    expect(src).toMatch(/catalogLoading/);
    expect(src).toMatch(/Loading the catalog/);
  });

  test('Manual add in the sheet uses ManualPluginForm', () => {
    const src = fs.readFileSync(
      path.join(
        __dirname,
        '../../Components/AddPlugins/AddPluginsSheet.js',
      ),
      'utf8',
    );
    expect(src).toMatch(/ManualPluginForm/);
  });

  test('AddPluginsSheet portals to document.body', () => {
    const src = fs.readFileSync(
      path.join(
        __dirname,
        '../../Components/AddPlugins/AddPluginsSheet.js',
      ),
      'utf8',
    );
    expect(src).toMatch(/createPortal/);
    expect(src).toMatch(/document\.body/);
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
    expect(src).toMatch(/empty-library/);
    expect(src).not.toMatch(/AudioPluginSelector/);
  });
});
