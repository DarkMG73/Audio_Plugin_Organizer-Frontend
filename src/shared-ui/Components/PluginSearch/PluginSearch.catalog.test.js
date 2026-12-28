const fs = require('fs');
const path = require('path');

describe('PluginSearch catalog labels', () => {
  test('distinguishes My library from Master catalog', () => {
    const src = fs.readFileSync(path.join(__dirname, 'PluginSearch.js'), 'utf8');
    expect(src).toMatch(/My library/);
    expect(src).toMatch(/Master catalog/);
    expect(src).toMatch(/Scan this Mac/);
    expect(src).toMatch(/Add plugins/);
  });
});
