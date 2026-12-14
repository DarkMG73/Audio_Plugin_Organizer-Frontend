const fs = require('fs');
const path = require('path');

describe('Admin a11y', () => {
  test('does not use the for= attribute in React JSX', () => {
    const src = fs.readFileSync(path.join(__dirname, 'Admin.js'), 'utf8');
    expect(src).not.toMatch(/\sfor=/);
    expect(src).toMatch(/htmlFor=/);
  });
});
