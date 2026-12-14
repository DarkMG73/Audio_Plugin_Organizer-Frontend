const fs = require('fs');
const path = require('path');

describe('Home unique ids', () => {
  test('version actions do not share create-entry-btn', () => {
    const src = fs.readFileSync(path.join(__dirname, 'Home.js'), 'utf8');
    expect(src).not.toMatch(/id=["']create-entry-btn["']/);
    expect(src).toMatch(/id=["']download-update-btn["']/);
    expect(src).toMatch(/id=["']remind-later-btn["']/);
    expect(src).toMatch(/id=["']remind-week-btn["']/);
    expect(src).toMatch(/id=["']skip-release-btn["']/);
  });
});
