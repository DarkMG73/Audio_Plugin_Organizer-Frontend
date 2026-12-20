import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import fs from 'fs';
import path from 'path';
import Admin from './Admin';
import { getAdminNotes, updateAdminNotes } from '../../storage/adminDB';
import {
  getAppVersionHistory,
  updateAppVersions,
} from '../../storage/versionDB';

jest.mock('../../storage/storage', () => ({
  __esModule: true,
  default: jest.fn(() => null),
}));

jest.mock('../../storage/adminDB', () => ({
  __esModule: true,
  getAdminNotes: jest.fn(() => Promise.resolve('')),
  updateAdminNotes: jest.fn(() => Promise.resolve({ status: 200 })),
}));

jest.mock('../../storage/versionDB', () => ({
  __esModule: true,
  updateAppVersions: jest.fn(() =>
    Promise.resolve({ status: 200, data: { doc: {} } }),
  ),
  getAppVersionHistory: jest.fn(() =>
    Promise.resolve({ status: 200, data: { items: [] } }),
  ),
  preflightAppVersions: jest.fn(() =>
    Promise.resolve({ status: 200, data: { ok: true } }),
  ),
  unpublishAppVersions: jest.fn(() =>
    Promise.resolve({ status: 200, data: { doc: {} } }),
  ),
}));

jest.mock('../../UI/Form/FormInput/FormInput', () => {
  return function FormInputMock({ inputDataObj, formNumber, onChange, elmid }) {
    const name = formNumber + '#' + inputDataObj.name;
    return (
      <label htmlFor={name}>
        {inputDataObj.title}
        <input
          id={name}
          name={name}
          type={inputDataObj.type || 'text'}
          defaultValue={inputDataObj.preFilledData || ''}
          data-elmid={elmid}
          onChange={onChange}
        />
      </label>
    );
  };
});

const liveVersions = {
  desktopVersion: '0.9.9',
  desktopVersionReleaseDate: '12/19/2026 21:40',
  desktopVersionMsg: 'live desktop msg',
  desktopVersionDownloadLink:
    'https://www.glassinteractive.com/download-the-audio-plugin-organizer',
  desktopManifestUrl: '',
  webVersion: '1.0.0',
  webVersionReleaseDate: '12/19/2026',
  webVersionMsg: 'live web msg',
  localData: { versionNumber: '0.9.9', platform: 'web' },
};

async function renderAdmin(appVersions = liveVersions) {
  let view;
  await act(async () => {
    view = render(
      <Admin appVersions={appVersions} user={{ isAdmin: true }} />,
    );
  });
  return view;
}

function changeField(label, value) {
  fireEvent.change(screen.getByLabelText(label), {
    target: {
      name: 'VFORM#' + label,
      value,
    },
  });
}

describe('Admin named fields and push gate', () => {
  beforeEach(() => {
    getAdminNotes.mockReturnValue(Promise.resolve(''));
    updateAdminNotes.mockReturnValue(Promise.resolve({ status: 200 }));
    getAppVersionHistory.mockReturnValue(
      Promise.resolve({ status: 200, data: { items: [] } }),
    );
    updateAppVersions.mockReturnValue(
      Promise.resolve({ status: 200, data: { doc: {} } }),
    );
    window.DayPilot = {
      confirm: jest.fn(() => Promise.resolve({ canceled: false })),
      alert: jest.fn(() => Promise.resolve()),
    };
  });

  afterEach(() => {
    cleanup();
  });

  test('does not build version inputs from Object.entries(appVersions)', () => {
    const src = fs.readFileSync(path.join(__dirname, 'Admin.js'), 'utf8');
    expect(src).not.toMatch(/Object\.entries\(appVersions\)/);
    expect(src).toMatch(/desktopVersion/);
    expect(src).toMatch(/webVersion/);
    expect(src).toMatch(/desktopManifestUrl/);
  });

  test('Push is absent when both versions equal live', async () => {
    await renderAdmin();
    expect(
      screen.queryByRole('button', { name: /Push New Version/i }),
    ).not.toBeInTheDocument();
  });

  test('Push is present when desktop is newer and web equals live', async () => {
    await renderAdmin();
    changeField('desktopVersion', '0.9.10');
    expect(
      screen.getByRole('button', { name: /Push New Version/i }),
    ).toBeInTheDocument();
  });

  test('Push is absent when desktop is newer and web is older than live', async () => {
    await renderAdmin();
    changeField('desktopVersion', '0.9.10');
    changeField('webVersion', '0.9.10');
    expect(
      screen.queryByRole('button', { name: /Push New Version/i }),
    ).not.toBeInTheDocument();
  });

  test('Save copy posts mode save and live version numbers', async () => {
    await renderAdmin();
    changeField('desktopVersionMsg', 'updated copy');
    fireEvent.click(screen.getByRole('button', { name: /Save copy/i }));
    await waitFor(() => {
      expect(updateAppVersions).toHaveBeenCalled();
    });
    const [dataObj, options] = updateAppVersions.mock.calls[0];
    expect(options.mode).toBe('save');
    expect(dataObj.desktopVersion).toBe('0.9.9');
    expect(dataObj.webVersion).toBe('1.0.0');
    expect(dataObj.desktopVersionMsg).toBe('updated copy');
  });
});
