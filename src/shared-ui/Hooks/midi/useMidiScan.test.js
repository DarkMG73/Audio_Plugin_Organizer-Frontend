import { act, renderHook, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import useMidiScan from './useMidiScan';
import midiLibraryReducer from '../../store/midiLibrarySlice';
import storage from '../../storage/storage';
import { appConfirm } from '../../UI/Dialog/appDialog';

jest.mock('../../storage/storage', () => jest.fn(() => Promise.resolve(null)));
jest.mock('../../UI/Dialog/appDialog', () => ({
  appConfirm: jest.fn(),
}));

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
    appConfirm.mockReset();
    appConfirm.mockResolvedValue({ canceled: true, result: false });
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
          awaitingContinue: false,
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
            awaitingContinue: false,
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

  test('prompts to continue after a pause and resumes when confirmed', async () => {
    appConfirm.mockResolvedValue({ canceled: false, result: true });
    window.electron.ipcRenderer.invoke.mockImplementation((channel) => {
      if (channel === 'midi:default-folders') {
        return Promise.resolve({
          folders: [{ path: '/Users/me/Music', exists: true }],
        });
      }
      if (channel === 'midi:scan-folder') {
        return Promise.resolve({
          done: false,
          awaitingContinue: true,
          foundCount: 3,
          currentFolder: '/Users/me/Music',
          currentFile: 'hook.mid',
          errors: [],
        });
      }
      if (channel === 'midi:scan-continue') {
        return Promise.resolve({
          done: true,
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
      await result.current.runScan({ useDefaults: true });
    });

    await waitFor(() => {
      expect(result.current.status).toBe('ready');
    });
    expect(appConfirm).toHaveBeenCalledWith(
      expect.stringMatching(/1 minute and found 3 MIDI files/i),
    );
    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'midi:scan-continue',
    );
    expect(result.current.lastScan.added).toBe(4);
  });

  test('stops the scan when the continue prompt is canceled', async () => {
    appConfirm.mockResolvedValue({ canceled: true, result: false });
    window.electron.ipcRenderer.invoke.mockImplementation((channel) => {
      if (channel === 'midi:default-folders') {
        return Promise.resolve({
          folders: [{ path: '/Users/me/Music', exists: true }],
        });
      }
      if (channel === 'midi:scan-folder') {
        return Promise.resolve({
          done: false,
          awaitingContinue: true,
          foundCount: 3,
          currentFolder: '/Users/me/Music',
          currentFile: 'hook.mid',
          errors: [],
        });
      }
      if (channel === 'midi:scan-stop') {
        return Promise.resolve({
          done: true,
          truncated: true,
          added: 3,
          updated: 0,
          missing: 0,
          pending: 3,
          errors: [
            'Scan stopped after 1 minute so the app stays responsive. Add a specific MIDI folder to finish a pack.',
          ],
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
      'midi:scan-stop',
    );
    expect(result.current.lastScan.truncated).toBe(true);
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
