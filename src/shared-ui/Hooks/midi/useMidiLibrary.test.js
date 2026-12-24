import { renderHook, waitFor } from '@testing-library/react';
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
});
