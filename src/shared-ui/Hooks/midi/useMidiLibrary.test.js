import { act, renderHook, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import useMidiLibrary from './useMidiLibrary';
import midiLibraryReducer from '../../store/midiLibrarySlice';

function wrapperFor(store) {
  return function Wrapper({ children }) {
    return <Provider store={store}>{children}</Provider>;
  };
}

describe('useMidiLibrary', () => {
  beforeEach(() => {
    window.electron = {
      ipcRenderer: {
        invoke: jest.fn((channel) => {
          if (channel === 'midi:local-list') {
            return Promise.resolve({
              items: [{ id: 'a', name: 'Verse' }],
              pending: 0,
            });
          }
          return Promise.resolve(null);
        }),
      },
    };
  });

  afterEach(() => {
    delete window.electron;
  });

  test('loads midi:local-list when enabled', async () => {
    const store = configureStore({
      reducer: { midiLibrary: midiLibraryReducer },
    });
    const { result } = renderHook(() => useMidiLibrary({ enabled: true }), {
      wrapper: wrapperFor(store),
    });
    await waitFor(() => {
      expect(result.current.items).toEqual([{ id: 'a', name: 'Verse' }]);
    });
    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'midi:local-list',
    );
  });

  test('loads midi:local-list through midiBridge when present', async () => {
    delete window.electron;
    window.midiBridge = {
      invoke: jest.fn((channel) => {
        if (channel === 'midi:local-list') {
          return Promise.resolve({
            items: [{ id: 'p', name: 'Plugin Clip', path: '/tmp/a.mid' }],
            pending: 0,
          });
        }
        return Promise.resolve({ ok: false, error: 'Unknown channel.' });
      }),
    };
    const store = configureStore({
      reducer: { midiLibrary: midiLibraryReducer },
    });
    const { result } = renderHook(() => useMidiLibrary({ enabled: true }), {
      wrapper: wrapperFor(store),
    });
    await waitFor(() => {
      expect(result.current.items[0].id).toBe('p');
    });
    expect(window.midiBridge.invoke).toHaveBeenCalledWith('midi:local-list');
    delete window.midiBridge;
  });

  test('does not load when disabled', async () => {
    const store = configureStore({
      reducer: { midiLibrary: midiLibraryReducer },
    });
    renderHook(() => useMidiLibrary({ enabled: false }), {
      wrapper: wrapperFor(store),
    });
    await Promise.resolve();
    expect(window.electron.ipcRenderer.invoke).not.toHaveBeenCalled();
  });

  test('upsert patches the store from midi:local-upsert', async () => {
    window.electron.ipcRenderer.invoke.mockImplementation((channel) => {
      if (channel === 'midi:local-list') {
        return Promise.resolve({
          items: [{ id: 'a', name: 'Verse', quality: 'possibility' }],
          pending: 0,
        });
      }
      if (channel === 'midi:local-upsert') {
        return Promise.resolve({
          ok: true,
          item: { id: 'a', name: 'Verse', quality: 'must-use' },
        });
      }
      return Promise.resolve(null);
    });
    const store = configureStore({
      reducer: { midiLibrary: midiLibraryReducer },
    });
    const { result } = renderHook(() => useMidiLibrary({ enabled: true }), {
      wrapper: wrapperFor(store),
    });
    await waitFor(() => {
      expect(result.current.items[0].id).toBe('a');
    });
    await act(async () => {
      await result.current.upsert('a', { quality: 'must-use' });
    });
    await waitFor(() => {
      expect(result.current.items[0].quality).toBe('must-use');
    });
    expect(window.electron.ipcRenderer.invoke).toHaveBeenCalledWith(
      'midi:local-upsert',
      { id: 'a', patch: { quality: 'must-use' } },
    );
  });

  test('upsert and remove go through midiBridge in the plugin', async () => {
    delete window.electron;
    window.midiBridge = {
      invoke: jest.fn((channel, payload) => {
        if (channel === 'midi:local-list') {
          return Promise.resolve({
            items: [{ id: 'p', name: 'Clip', quality: 'possibility' }],
            pending: 0,
          });
        }
        if (channel === 'midi:local-upsert') {
          return Promise.resolve({
            ok: true,
            item: { id: 'p', name: 'Clip', quality: 'must-use' },
          });
        }
        if (channel === 'midi:local-delete') {
          return Promise.resolve({ ok: true });
        }
        return Promise.resolve({ ok: false, error: 'Unknown channel.' });
      }),
    };
    const store = configureStore({
      reducer: { midiLibrary: midiLibraryReducer },
    });
    const { result } = renderHook(() => useMidiLibrary({ enabled: true }), {
      wrapper: wrapperFor(store),
    });
    await waitFor(() => {
      expect(result.current.items[0].id).toBe('p');
    });
    await act(async () => {
      await result.current.upsert('p', { quality: 'must-use' });
    });
    expect(window.midiBridge.invoke).toHaveBeenCalledWith('midi:local-upsert', {
      id: 'p',
      patch: { quality: 'must-use' },
    });
    await waitFor(() => {
      expect(result.current.items[0].quality).toBe('must-use');
    });
    await act(async () => {
      await result.current.remove('p');
    });
    expect(window.midiBridge.invoke).toHaveBeenCalledWith('midi:local-delete', {
      id: 'p',
    });
    await waitFor(() => {
      expect(result.current.items).toEqual([]);
    });
    delete window.midiBridge;
  });
});
