import { act, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import AddPluginsSheet, { defaultAddSheetTab } from './AddPluginsSheet';
import audioToolDataReducer, {
  audioToolDataActions,
} from '../../store/audioToolDataSlice';
import authReducer from '../../store/authSlice';

jest.mock('./ScanThisMacPanel', () => {
  return function ScanThisMacPanelMock() {
    return <div data-testid="scan-this-mac-panel">Scan this Mac panel</div>;
  };
});

jest.mock('../AudioPluginSelector/AudioPluginSelector', () => {
  return function CatalogMock() {
    return <div data-testid="catalog-embed">Catalog</div>;
  };
});

jest.mock('./ManualPluginForm', () => {
  return function FormMock() {
    return <div data-testid="manual-form">Manual form</div>;
  };
});

jest.mock('../AddATool/CSVReader/CSVReader', () => {
  return function CsvMock() {
    return <div data-testid="csv-reader">CSV</div>;
  };
});

function createStore({ isOpen = true, tab = null, user = { isAdmin: false } } = {}) {
  return configureStore({
    reducer: {
      toolsData: audioToolDataReducer,
      auth: authReducer,
    },
    preloadedState: {
      toolsData: {
        allTools: {},
        filteredToolsIds: [],
        toolsMetadata: {},
        toolsHistory: null,
        currentFilters: {},
        toolsSchema: {},
        goToAddATool: 0,
        addSheetOpen: isOpen,
        addSheetTab: tab,
        goToToolRows: 0,
        officialImages: null,
        defaultImages: null,
        appUserNameMemory: null,
        searchQuery: '',
        syncError: null,
      },
      auth: {
        user,
        authToken: false,
        refreshUser: false,
        loginPanelOpen: false,
        loginPanelMode: 'login',
        adminPanelOpen: false,
      },
    },
  });
}

async function renderSheet({
  isDesktopApp = true,
  isOpen = true,
  tab = null,
  user = { isAdmin: false },
} = {}) {
  const store = createStore({ isOpen, tab, user });
  let view;
  await act(async () => {
    view = render(
      <Provider store={store}>
        <AddPluginsSheet isDesktopApp={isDesktopApp} />
      </Provider>,
    );
  });
  return { ...view, store };
}

describe('AddPluginsSheet', () => {
  test('default tab is This Mac on desktop and Catalog on web', () => {
    expect(defaultAddSheetTab(true)).toBe('mac');
    expect(defaultAddSheetTab(false)).toBe('catalog');
  });

  test('renders nothing when closed', async () => {
    await renderSheet({ isOpen: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('desktop defaults to This Mac and shows the scan panel', async () => {
    await renderSheet({ isDesktopApp: true, user: { email: 'a@b.c' } });
    expect(screen.getByRole('dialog', { name: /Scan this Mac/i })).toBeInTheDocument();
    expect(screen.getByTestId('scan-this-mac-panel')).toBeInTheDocument();
  });

  test('renders the sheet on document.body so Home column CSS cannot pin it', async () => {
    await renderSheet({ isDesktopApp: true, user: { email: 'a@b.c' } });
    const dialog = screen.getByRole('dialog', { name: /Scan this Mac/i });
    expect(dialog.parentElement).toBe(document.body);
  });

  test('web defaults to Catalog and does not show the scan panel', async () => {
    await renderSheet({ isDesktopApp: false, user: { email: 'a@b.c' } });
    expect(
      screen.getByRole('dialog', { name: /Browse the catalog/i }),
    ).toBeInTheDocument();
    expect(screen.queryByTestId('scan-this-mac-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('catalog-embed')).toBeInTheDocument();
  });

  test('web This Mac tab asks to download the desktop app', async () => {
    await renderSheet({ isDesktopApp: false, tab: 'mac' });
    expect(
      screen.getByRole('link', { name: /Download the desktop app/i }),
    ).toBeInTheDocument();
  });

  test('tabs switch Catalog and Manual', async () => {
    await renderSheet({ isDesktopApp: true, user: { email: 'a@b.c' } });
    fireEvent.click(screen.getByRole('tab', { name: 'Catalog' }));
    expect(screen.getByTestId('catalog-embed')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Manual' }));
    expect(screen.getByTestId('manual-form')).toBeInTheDocument();
  });

  test('Close hides the sheet', async () => {
    const { store } = await renderSheet({ isDesktopApp: true });
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(store.getState().toolsData.addSheetOpen).toBe(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('Escape hides the sheet', async () => {
    const { store } = await renderSheet({ isDesktopApp: true });
    await act(async () => {
      fireEvent.keyDown(window, { key: 'Escape' });
    });
    expect(store.getState().toolsData.addSheetOpen).toBe(false);
  });

  test('goToAddATool opens the sheet', () => {
    const store = createStore({ isOpen: false });
    store.dispatch(audioToolDataActions.goToAddATool());
    expect(store.getState().toolsData.addSheetOpen).toBe(true);
  });
});
