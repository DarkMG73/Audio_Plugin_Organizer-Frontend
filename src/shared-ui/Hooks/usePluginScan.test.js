import { act, renderHook, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import usePluginScan from './usePluginScan';
import audioToolDataReducer from '../store/audioToolDataSlice';
import authReducer from '../store/authSlice';
import {
  getData,
  getLocalPluginData,
  saveManyPlugins,
  UpdateManyAudioPlugins,
} from '../storage/audioToolsDB';

jest.mock('../storage/audioToolsDB', () => ({
  getLocalPluginData: jest.fn(),
  getData: jest.fn(),
  saveManyPlugins: jest.fn(() => Promise.resolve({ status: 200 })),
  listPluginsFromResponse: (data) =>
    (data && Array.isArray(data.audioPlugins) && data.audioPlugins) || [],
  UpdateManyAudioPlugins: jest.fn(() => Promise.resolve({ status: 200 })),
}));

jest.mock('./GatherToolData', () => jest.fn(() => Promise.resolve({})));
jest.mock('./useRunGatherToolData', () => () => jest.fn());

jest.mock('../storage/userDB', () => ({
  updateUserPluginPaths: jest.fn(() => Promise.resolve({ status: 200 })),
  updateIgnoredPlugins: jest.fn(() => Promise.resolve({ status: 200 })),
}));

function wrapperFor(store) {
  return function Wrapper({ children }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

function makeStore() {
  return configureStore({
    reducer: {
      toolsData: audioToolDataReducer,
      auth: authReducer,
    },
    preloadedState: {
      toolsData: {
        allTools: {
          a: {
            _id: 'a',
            name: 'FabFilter Pro-Q 3',
            masterLibraryID: 'proq3',
            bundleId: 'com.fabfilter.ProQ3',
          },
        },
        filteredToolsIds: [],
        toolsMetadata: {},
        currentFilters: {},
        toolsSchema: {},
        goToAddATool: 0,
        addSheetOpen: true,
        addSheetTab: 'mac',
        goToToolRows: 0,
        searchQuery: '',
      },
      auth: {
        user: { email: 'a@b.c', ignoredPlugins: [] },
        loginPanelOpen: false,
        adminPanelOpen: false,
      },
    },
  });
}

describe('usePluginScan', () => {
  beforeEach(() => {
    window.electron = {
      ipcRenderer: {
        invoke: jest.fn((channel) => {
          if (channel === 'plugins:default-folders') {
            return Promise.resolve({
              folders: [{ path: '/Library/Audio/Plug-Ins/VST3', exists: true }],
            });
          }
          return Promise.resolve(null);
        }),
      },
    };
    getLocalPluginData.mockResolvedValue({
      plugins: [
        {
          name: 'Pro-Q 3',
          format: 'vst3',
          bundleId: 'com.fabfilter.ProQ3',
        },
        { name: 'Mystery EQ', format: 'vst3', company: 'Acme' },
      ],
      names: [],
      errors: [],
      scannedFolders: [],
    });
    getData.mockResolvedValue({ audioPlugins: [] });
    UpdateManyAudioPlugins.mockResolvedValue({ status: 200 });
    saveManyPlugins.mockResolvedValue({ status: 200 });
  });

  afterEach(() => {
    delete window.electron;
  });

  test('scans standard folders and hides in-library hits by default', async () => {
    const store = makeStore();
    const { result } = renderHook(() => usePluginScan({ enabled: true }), {
      wrapper: wrapperFor(store),
    });

    await act(async () => {
      await result.current.runScan({ useDefaults: true });
    });

    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'plugins:default-folders',
    );
    expect(getLocalPluginData).toHaveBeenCalled();
    expect(result.current.hideInstalled).toBe(true);
    expect(result.current.visibleRows.map((row) => row.hit.name)).toEqual([
      'Mystery EQ',
    ]);
    expect(result.current.summary.inLibraryCount).toBe(1);
    expect(result.current.summary.newCount).toBe(1);
  });

  test('addSelected saves checked plugins to My library', async () => {
    const store = makeStore();
    const { result } = renderHook(() => usePluginScan({ enabled: true }), {
      wrapper: wrapperFor(store),
    });

    await act(async () => {
      await result.current.runScan({ useDefaults: true });
    });
    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });

    const mystery = result.current.visibleRows.find(
      (row) => row.hit && row.hit.name === 'Mystery EQ',
    );
    expect(mystery).toBeTruthy();
    expect(result.current.selectedIds).toEqual([]);

    await act(async () => {
      result.current.toggleSelected(mystery.id);
    });
    expect(result.current.selectedIds).toContain(mystery.id);

    await act(async () => {
      result.current.addSelected();
    });

    await waitFor(() => {
      expect(saveManyPlugins).toHaveBeenCalled();
    });
    expect(saveManyPlugins.mock.calls[0][0].theData[0].name).toBe('Mystery EQ');
    expect(result.current.selectedIds).toEqual([]);
    expect(result.current.message).toMatch(/Added 1 to My library/);
  });

  test('auto-scan runs once when enabled', async () => {
    const store = makeStore();
    renderHook(() => usePluginScan({ enabled: true, autoScan: true }), {
      wrapper: wrapperFor(store),
    });
    await waitFor(() => {
      expect(getLocalPluginData).toHaveBeenCalled();
    });
  });
});
