import { act, renderHook, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import useMidiScan from './useMidiScan';
import midiLibraryReducer from '../../store/midiLibrarySlice';
import storage from '../../storage/storage';

jest.mock('../../storage/storage', () => jest.fn(() => Promise.resolve(null)));

function wrapperFor(store) {
  return function Wrapper({ children }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

function makeStore() {
  return configureStore({
    reducer: { midiLibrary: midiLibraryReducer },
  });
}

describe('useMidiScan', () => {
  beforeEach(() => {
    storage.mockReset();
    storage.mockImplementation(() => Promise.resolve(null));
    window.electron = {
      ipcRenderer: {
        invoke: jest.fn((channel) => {
          if (channel === 'midi:default-folders') {
            return Promise.resolve({
              folders: [{ path: '/Users/me/Music', exists: true }],
            });
          }
          if (channel === 'midi:scan-folder') {
            return Promise.resolve({
              added: 2,
              updated: 0,
              missing: 0,
              pending: 2,
              errors: [],
              scannedFolders: ['/Users/me/Music'],
            });
          }
          if (channel === 'midi:parse-pending') {
            return Promise.resolve({
              items: [{ id: 'a', parseStatus: 'ok' }],
              parsed: 1,
              pending: 0,
            });
          }
          if (channel === 'midi:local-list') {
            return Promise.resolve({
              items: [{ id: 'a', name: 'Hook' }],
              pending: 0,
            });
          }
          if (channel === 'midi:pick-folder') {
            return Promise.resolve('/Users/me/Loops');
          }
          return Promise.resolve(null);
        }),
      },
    };
  });

  afterEach(() => {
    delete window.electron;
  });

  test('scans default folders then drains parse-pending into the library', async () => {
    const store = makeStore();
    const { result } = renderHook(() => useMidiScan({ enabled: true }), {
      wrapper: wrapperFor(store),
    });

    await act(async () => {
      await result.current.runScan({ useDefaults: true });
    });

    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'midi:scan-folder',
      expect.objectContaining({
        useDefaults: true,
        folders: expect.arrayContaining(['/Users/me/Music']),
      }),
    );
    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'midi:parse-pending',
    );
    expect(store.getState().midiLibrary.items[0].name).toBe('Hook');
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      { folders: { 'location-1': '/Users/me/Music' } },
      'apo-midi-folders',
    );
  });

  test('addFolder stores a picked path', async () => {
    const store = makeStore();
    const { result } = renderHook(() => useMidiScan({ enabled: true }), {
      wrapper: wrapperFor(store),
    });

    let picked;
    await act(async () => {
      picked = await result.current.addFolder();
    });
    expect(picked).toBe('/Users/me/Loops');
    expect(result.current.folders['location-1']).toBe('/Users/me/Loops');
    expect(result.current.showOptions).toBe(true);
  });
});
