const fs = require('fs');
const path = require('path');

test('App.js is the web entry shell', () => {
  const src = fs.readFileSync(path.join(__dirname, 'App.js'), 'utf8');
  expect(src).toMatch(/from ["']\.\/shared-ui\/Pages\/Home\/Home["']/);
  expect(src).toMatch(/from ["']\.\/shared-ui\/Pages\/MidiHome\/MidiHome["']/);
  expect(src).toMatch(/installAppDialog/);
  expect(src).not.toMatch(/@daypilot\/modal/);
});
