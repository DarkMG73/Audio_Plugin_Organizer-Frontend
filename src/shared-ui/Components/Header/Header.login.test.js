const fs = require('fs');
const path = require('path');

describe('one Login surface', () => {
  test('Header hosts LoginStatus and other product surfaces open the panel', () => {
    const header = fs.readFileSync(path.join(__dirname, 'Header.js'), 'utf8');
    expect(header).toMatch(/LoginStatus/);
    expect(header).toMatch(/openLoginPanel/);
    expect(header).toMatch(/toggleAdminPanel/);
    expect(header).toMatch(/user\.isAdmin/);

    const toolsList = fs.readFileSync(
      path.join(
        __dirname,
        '../ToolsRows/ToolsRowsList/ToolsRowsList.js',
      ),
      'utf8',
    );
    expect(toolsList).not.toMatch(/LoginStatus/);
    expect(toolsList).toMatch(/Master catalog/);

    const addATool = fs.readFileSync(
      path.join(__dirname, '../AddATool/AddATool.js'),
      'utf8',
    );
    expect(addATool).not.toMatch(/LoginStatus/);
    expect(addATool).toMatch(/openLoginPanel/);
  });
});
