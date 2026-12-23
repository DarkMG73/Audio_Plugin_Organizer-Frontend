import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import CatalogPicker, { catalogToolId } from './CatalogPicker';
import audioToolDataReducer from '../../store/audioToolDataSlice';
import authReducer from '../../store/authSlice';
import { getData, saveManyPlugins } from '../../storage/audioToolsDB';

jest.mock('../../storage/audioToolsDB', () => ({
  getData: jest.fn(),
  listPluginsFromResponse: (data) =>
    (data && Array.isArray(data.audioPlugins) && data.audioPlugins) || [],
  saveManyPlugins: jest.fn(() => Promise.resolve({ status: 200 })),
}));

jest.mock('../../Hooks/GatherToolData', () => jest.fn(() => Promise.resolve({})));
jest.mock('../../Hooks/useRunGatherToolData', () => () => jest.fn());
jest.mock('../ToolsRows/ToolRow/ToolRow', () => {
  return function ToolRowMock(props) {
    return (
      <div data-testid="catalog-tool-row">
        {props.tool && props.tool.name}
      </div>
    );
  };
});

function renderPicker(library = {}, pickerProps = {}) {
  const store = configureStore({
    reducer: {
      toolsData: audioToolDataReducer,
      auth: authReducer,
    },
    preloadedState: {
      toolsData: {
        allTools: library,
        currentFilters: {},
        searchQuery: '',
        toolsMetadata: {},
        toolsSchema: {},
      },
      auth: {
        user: { email: 'a@b.c', token: 't' },
        loginPanelOpen: false,
        adminPanelOpen: false,
      },
    },
  });
  return render(
    <Provider store={store}>
      <CatalogPicker {...pickerProps} />
    </Provider>,
  );
}

describe('CatalogPicker', () => {
  beforeAll(() => {
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get() {
        return 600;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get() {
        return 800;
      },
    });
  });

  beforeEach(() => {
    getData.mockResolvedValue({
      audioPlugins: [
        { _id: 'm1', name: 'Pro-Q 3', company: 'FabFilter' },
        { _id: 'm2', name: 'ValhallaRoom', company: 'Valhalla' },
      ],
    });
    saveManyPlugins.mockResolvedValue({ status: 200 });
  });

  test('catalogToolId prefers _id', () => {
    expect(catalogToolId({ _id: 'abc', name: 'X' })).toBe('abc');
  });

  test('shows catalog plugins as plugin-list rows after load', async () => {
    renderPicker();
    expect(screen.getByTestId('catalog-loading')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('picker-list')).toBeInTheDocument();
    });
    expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    expect(screen.getByLabelText('Hide plugins I already have')).toBeChecked();
  });

  test('adds a selected catalog plugin', async () => {
    renderPicker();
    await waitFor(() => {
      expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    });
    await act(async () => {
      fireEvent.click(screen.getByLabelText('Select Pro-Q 3'));
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add selected' }));
    await waitFor(() => {
      expect(saveManyPlugins).toHaveBeenCalled();
    });
    expect(saveManyPlugins.mock.calls[0][0].theData[0].name).toBe('Pro-Q 3');
    expect(saveManyPlugins.mock.calls[0][0].theData[0]._id).toBeUndefined();
  });

  test('layout toggle asks to switch to the cards look', async () => {
    const onLayoutChange = jest.fn();
    renderPicker({}, { onLayoutChange });
    await waitFor(() => {
      expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    });
    expect(screen.getByTestId('picker-list')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /Cards/i }));
    expect(onLayoutChange).toHaveBeenCalledWith('cards');
  });

  test('renders plugin-list cards when layout is cards', async () => {
    renderPicker({}, { layout: 'cards' });
    await waitFor(() => {
      expect(screen.getByTestId('picker-cards')).toBeInTheDocument();
    });
    expect(screen.getAllByTestId('catalog-tool-row').length).toBeGreaterThan(0);
    expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    expect(screen.getByText('ValhallaRoom')).toBeInTheDocument();
  });
});
