import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Admin from './Admin';
import Storage from '../../storage/storage';
import { getAdminNotes, updateAdminNotes } from '../../storage/adminDB';
import { getAppVersionHistory } from '../../storage/versionDB';
import authReducer from '../../store/authSlice';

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

jest.mock('../../UI/Form/FormInput/FormInput', () => () => null);

function renderAdmin() {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        user: { isAdmin: true },
        authToken: false,
        refreshUser: false,
        loginPanelOpen: false,
        loginPanelMode: 'login',
        adminPanelOpen: true,
      },
    },
  });
  return render(
    <Provider store={store}>
      <Admin appVersions={{ desktopVersion: '0.9.9' }} user={{ isAdmin: true }} />
    </Provider>,
  );
}

function mockStorageGet(value) {
  Storage.mockImplementation((action) => {
    if (action === 'GET') return value;
    return undefined;
  });
}

async function expectCheckboxesWork() {
  fireEvent.click(screen.getByRole('button', { name: /Announce a release/i }));
  fireEvent.click(screen.getByRole('button', { name: /Desktop and web/i }));
  const checkboxes = await waitFor(() => {
    const found = screen.getAllByRole('checkbox', { hidden: true });
    expect(found.length).toBeGreaterThan(0);
    return found;
  });
  const checkbox = checkboxes[0];
  expect(checkbox.checked).toBe(false);
  fireEvent.click(checkbox);
  expect(checkbox.checked).toBe(true);
}

describe('Admin release checklist Storage GET', () => {
  beforeEach(() => {
    getAdminNotes.mockReturnValue(Promise.resolve(''));
    updateAdminNotes.mockReturnValue(Promise.resolve({ status: 200 }));
    getAppVersionHistory.mockReturnValue(
      Promise.resolve({ status: 200, data: { items: [] } }),
    );
  });

  afterEach(() => {
    cleanup();
    Storage.mockReset();
  });

  test('Promise resolving to an array does not throw and checkboxes still toggle', async () => {
    mockStorageGet(Promise.resolve(['foo']));
    renderAdmin();
    await expectCheckboxesWork();
  });

  test('non-array object does not throw and checkboxes still toggle', async () => {
    mockStorageGet({});
    renderAdmin();
    await expectCheckboxesWork();
  });

  test('null does not throw and checkboxes still toggle', async () => {
    mockStorageGet(null);
    renderAdmin();
    await expectCheckboxesWork();
  });
});
