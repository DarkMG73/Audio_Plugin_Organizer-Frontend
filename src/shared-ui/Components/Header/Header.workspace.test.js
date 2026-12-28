import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import Header from './Header';
import authReducer from '../../store/authSlice';
import elementDimensionsReducer from '../../store/elementDimensionsSlice';
import workspaceReducer, {
  WORKSPACE_MIDI,
  WORKSPACE_STORAGE_KEY,
} from '../../store/workspaceSlice';
import storage from '../../storage/storage';

jest.mock('react-measure', () => {
  return function Measure({ children }) {
    return children({ measureRef: () => {} });
  };
});

jest.mock('../User/LoginStatus/LoginStatus', () => () => null);
jest.mock('../AppThemeSwitcher/AppThemeSwitcher', () => () => (
  <div>theme</div>
));
jest.mock('../../storage/storage', () => jest.fn(() => Promise.resolve(null)));

function renderHeader(preloadedWorkspace) {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      elementDimensions: elementDimensionsReducer,
      workspace: workspaceReducer,
    },
    preloadedState: preloadedWorkspace
      ? { workspace: { current: preloadedWorkspace } }
      : undefined,
  });
  const view = render(
    <Provider store={store}>
      <Header />
    </Provider>,
  );
  return { ...view, store };
}

describe('Header workspace switcher', () => {
  beforeEach(() => {
    storage.mockReset();
    storage.mockImplementation(() => Promise.resolve(null));
  });

  test('shows Plugins and MIDI chrome buttons', () => {
    renderHeader();
    const plugins = screen.getAllByRole('button', { name: 'Plugins' });
    const midi = screen.getAllByRole('button', { name: 'MIDI' });
    expect(plugins.length).toBeGreaterThan(0);
    expect(midi.length).toBeGreaterThan(0);
    expect(plugins[0]).toHaveAttribute('aria-pressed', 'true');
    expect(midi[0]).toHaveAttribute('aria-pressed', 'false');
  });

  test('MIDI click sets the workspace and persists apo-workspace', () => {
    const { store } = renderHeader();
    fireEvent.click(screen.getAllByRole('button', { name: 'MIDI' })[0]);
    expect(store.getState().workspace.current).toBe(WORKSPACE_MIDI);
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      { current: 'midi' },
      WORKSPACE_STORAGE_KEY,
    );
    expect(
      screen.getAllByRole('button', { name: 'MIDI' })[0],
    ).toHaveAttribute('aria-pressed', 'true');
  });

  test('restores the last workspace from storage', async () => {
    storage.mockImplementation((action) => {
      if (action === 'GET') return Promise.resolve({ current: 'midi' });
      return Promise.resolve(null);
    });
    const { store } = renderHeader();
    await waitFor(() => {
      expect(store.getState().workspace.current).toBe(WORKSPACE_MIDI);
    });
    expect(
      screen.getAllByRole('button', { name: 'MIDI' })[0],
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
