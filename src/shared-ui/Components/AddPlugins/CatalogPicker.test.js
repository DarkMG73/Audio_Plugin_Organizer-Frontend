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
        {props.cardTopRow}
        {props.showCompanyAbovePhoto && props.tool && props.tool.company ? (
          <span>{props.tool.company}</span>
        ) : null}
        <span>{props.tool && props.tool.name}</span>
        {props.tool && props.tool.status ? (
          <span>{` status:${props.tool.status}`}</span>
        ) : null}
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
        { _id: 'm1', name: 'Pro-Q 3', company: 'FabFilter', status: 'Demo' },
        { _id: 'm2', name: 'ValhallaRoom', company: 'Valhalla', status: 'Wanted' },
        { _id: 'm3', name: 'Ozone', company: 'iZotope' },
      ],
    });
    saveManyPlugins.mockResolvedValue({ status: 200 });
  });

  test('catalogToolId prefers _id', () => {
    expect(catalogToolId({ _id: 'abc', name: 'X' })).toBe('abc');
  });

  test('shows catalog plugins as cards after load', async () => {
    renderPicker();
    expect(screen.getByTestId('catalog-loading')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByTestId('picker-cards')).toBeInTheDocument();
    });
    expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    expect(screen.getByText('Check plugins to add to My library')).toBeInTheDocument();
    expect(screen.getByTestId('add-to-library-bar')).toBeInTheDocument();
    expect(screen.getByLabelText('Hide plugins I already have')).toBeChecked();
    expect(screen.queryByText(/status:Demo/)).not.toBeInTheDocument();
    expect(screen.queryByText(/status:Wanted/)).not.toBeInTheDocument();
  });

  test('adds a selected catalog plugin', async () => {
    renderPicker();
    await waitFor(() => {
      expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    });
    await act(async () => {
      fireEvent.click(screen.getByLabelText('Add Pro-Q 3 to My library'));
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Add 1 plugin to My library' }),
    );
    await waitFor(() => {
      expect(saveManyPlugins).toHaveBeenCalled();
    });
    expect(saveManyPlugins.mock.calls[0][0].theData[0].name).toBe('Pro-Q 3');
    expect(saveManyPlugins.mock.calls[0][0].theData[0]._id).toBeUndefined();
  });

  test('layout toggle asks to switch to the list look', async () => {
    const onLayoutChange = jest.fn();
    renderPicker({}, { onLayoutChange });
    await waitFor(() => {
      expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    });
    expect(screen.getByTestId('picker-cards')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /List/i }));
    expect(onLayoutChange).toHaveBeenCalledWith('list');
  });

  test('renders dense rows when layout is list', async () => {
    renderPicker({}, { layout: 'list' });
    await waitFor(() => {
      expect(screen.getByTestId('picker-list')).toBeInTheDocument();
    });
    expect(screen.queryByTestId('picker-cards')).not.toBeInTheDocument();
    expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    expect(screen.getByText('ValhallaRoom')).toBeInTheDocument();
    expect(screen.getByText('FabFilter')).toBeInTheDocument();
    expect(screen.getByText('Valhalla')).toBeInTheDocument();
  });

  test('sorts catalog plugins by company', async () => {
    renderPicker({}, { layout: 'list' });
    await waitFor(() => {
      expect(screen.getByText('Ozone')).toBeInTheDocument();
    });
    const names = () =>
      screen
        .getAllByRole('checkbox')
        .map((el) => el.getAttribute('aria-label'))
        .filter(
          (label) =>
            label &&
            label.startsWith('Add ') &&
            label.endsWith(' to My library'),
        );
    expect(names()).toEqual([
      'Add Ozone to My library',
      'Add Pro-Q 3 to My library',
      'Add ValhallaRoom to My library',
    ]);
    fireEvent.change(screen.getByLabelText('Sort plugins'), {
      target: { value: 'company-asc' },
    });
    expect(names()).toEqual([
      'Add Pro-Q 3 to My library',
      'Add Ozone to My library',
      'Add ValhallaRoom to My library',
    ]);
  });

  test('does not copy catalog Demo or Wanted status into My library', async () => {
    renderPicker();
    await waitFor(() => {
      expect(screen.getByText('Pro-Q 3')).toBeInTheDocument();
    });
    await act(async () => {
      fireEvent.click(screen.getByLabelText('Add Pro-Q 3 to My library'));
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Add 1 plugin to My library' }),
    );
    await waitFor(() => {
      expect(saveManyPlugins).toHaveBeenCalled();
    });
    expect(saveManyPlugins.mock.calls[0][0].theData[0].status).toBeUndefined();
  });
});
