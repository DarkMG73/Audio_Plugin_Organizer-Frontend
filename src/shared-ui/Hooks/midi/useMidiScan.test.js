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
              done: true,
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
              items: [{ id: 'a', name: 'Hook', parseStatus: 'ok' }],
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
        ignoredRoots: [],
      }),
    );
    await waitFor(() => {
      expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
        'midi:parse-pending',
      );
    });
    await waitFor(() => {
      expect(store.getState().midiLibrary.items[0].name).toBe('Hook');
    });
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      { folders: { 'location-1': '/Users/me/Music' } },
      'apo-midi-folders',
    );
  });

  test('polls scan-tick until the walk finishes', async () => {
    let ticks = 0;
    window.electron.ipcRenderer.invoke.mockImplementation((channel) => {
      if (channel === 'midi:default-folders') {
        return Promise.resolve({
          folders: [{ path: '/Users/me/Music', exists: true }],
        });
      }
      if (channel === 'midi:scan-folder') {
        return Promise.resolve({
          done: false,
          paused: false,
          foundCount: 0,
          currentFolder: '/Users/me/Music',
          currentFile: '',
          errors: [],
        });
      }
      if (channel === 'midi:scan-tick') {
        ticks += 1;
        if (ticks < 2) {
          return Promise.resolve({
            done: false,
            paused: false,
            foundCount: ticks,
            currentFolder: '/Users/me/Music/Packs',
            currentFile: 'loop.mid',
            errors: [],
          });
        }
        return Promise.resolve({
          done: true,
          added: 2,
          updated: 0,
          missing: 0,
          pending: 2,
          truncated: false,
          errors: [],
          scannedFolders: ['/Users/me/Music'],
        });
      }
      if (channel === 'midi:local-list') {
        return Promise.resolve({
          items: [{ id: 'a', name: 'Hook' }],
          pending: 0,
        });
      }
      if (channel === 'midi:parse-pending') {
        return Promise.resolve({
          items: [{ id: 'a', name: 'Hook', parseStatus: 'ok' }],
          parsed: 1,
          pending: 0,
        });
      }
      return Promise.resolve(null);
    });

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
      'midi:scan-tick',
    );
    expect(ticks).toBe(2);
  });

  test('pauseScan stops the walk and stores a review snapshot', async () => {
    let resolveTick;
    window.electron.ipcRenderer.invoke.mockImplementation((channel) => {
      if (channel === 'midi:default-folders') {
        return Promise.resolve({
          folders: [{ path: '/Users/me/Music', exists: true }],
        });
      }
      if (channel === 'midi:scan-folder') {
        return Promise.resolve({
          done: false,
          paused: false,
          foundCount: 1,
          currentFolder: '/Users/me/Music',
          currentFile: 'hook.mid',
          elapsedMs: 31000,
          errors: [],
        });
      }
      if (channel === 'midi:scan-tick') {
        return new Promise((resolve) => {
          resolveTick = () =>
            resolve({
              done: false,
              paused: false,
              foundCount: 2,
              currentFolder: '/Users/me/Music',
              currentFile: 'loop.mid',
              elapsedMs: 32000,
              errors: [],
            });
        });
      }
      if (channel === 'midi:scan-pause') {
        return Promise.resolve({
          done: false,
          paused: true,
          foundCount: 2,
          files: [
            {
              name: 'Hook',
              fileName: 'hook.mid',
              path: '/Users/me/Music/hook.mid',
              size: 12,
            },
          ],
          finishedFolders: ['/Users/me/Music'],
          remainingFolders: ['/Users/me/Documents'],
          errors: [],
        });
      }
      return Promise.resolve(null);
    });

    const store = makeStore();
    const { result } = renderHook(() => useMidiScan({ enabled: true }), {
      wrapper: wrapperFor(store),
    });

    let runPromise;
    await act(async () => {
      runPromise = result.current.runScan({ useDefaults: true });
    });

    await waitFor(() => {
      expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
        'midi:scan-tick',
      );
    });

    await act(async () => {
      const pausePromise = result.current.pauseScan();
      if (typeof resolveTick === 'function') resolveTick();
      await pausePromise;
      await runPromise;
    });

    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'midi:scan-pause',
    );
    expect(result.current.status).toBe('paused');
    expect(result.current.review.files[0].fileName).toBe('hook.mid');
    expect(result.current.review.remainingFolders).toEqual([
      '/Users/me/Documents',
    ]);
  });

  test('continueScan resumes a paused search', async () => {
    window.electron.ipcRenderer.invoke.mockImplementation((channel) => {
      if (channel === 'midi:scan-continue') {
        return Promise.resolve({
          done: true,
          paused: false,
          added: 4,
          updated: 0,
          missing: 0,
          pending: 4,
          truncated: false,
          errors: [],
          scannedFolders: ['/Users/me/Music'],
        });
      }
      if (channel === 'midi:local-list') {
        return Promise.resolve({
          items: [{ id: 'a', name: 'Hook' }],
          pending: 0,
        });
      }
      if (channel === 'midi:parse-pending') {
        return Promise.resolve({
          items: [{ id: 'a', name: 'Hook', parseStatus: 'ok' }],
          parsed: 1,
          pending: 0,
        });
      }
      return Promise.resolve(null);
    });

    const store = makeStore();
    const { result } = renderHook(() => useMidiScan({ enabled: true }), {
      wrapper: wrapperFor(store),
    });

    await act(async () => {
      await result.current.continueScan();
    });

    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'midi:scan-continue',
    );
    expect(result.current.lastScan.added).toBe(4);
  });

  test('saveScan ingests the current list and stays paused', async () => {
    window.electron.ipcRenderer.invoke.mockImplementation((channel) => {
      if (channel === 'midi:scan-save') {
        return Promise.resolve({
          done: false,
          paused: true,
          saved: true,
          added: 3,
          updated: 1,
          missing: 0,
          pending: 3,
          files: [
            {
              name: 'Hook',
              fileName: 'hook.mid',
              path: '/Users/me/Music/hook.mid',
              size: 12,
            },
          ],
          finishedFolders: ['/Users/me/Music'],
          remainingFolders: ['/Users/me/Documents'],
          foundCount: 3,
          errors: [],
        });
      }
      if (channel === 'midi:local-list') {
        return Promise.resolve({
          items: [{ id: 'a', name: 'Hook' }],
          pending: 0,
        });
      }
      if (channel === 'midi:parse-pending') {
        return Promise.resolve({
          items: [{ id: 'a', name: 'Hook', parseStatus: 'ok' }],
          parsed: 1,
          pending: 0,
        });
      }
      return Promise.resolve(null);
    });

    const store = makeStore();
    const { result } = renderHook(() => useMidiScan({ enabled: true }), {
      wrapper: wrapperFor(store),
    });

    await act(async () => {
      await result.current.saveScan();
    });

    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'midi:scan-save',
    );
    expect(result.current.status).toBe('paused');
    expect(result.current.review.saved).toBe(true);
    expect(result.current.review.added).toBe(3);
    await waitFor(() => {
      expect(store.getState().midiLibrary.items[0].name).toBe('Hook');
    });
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
