import { fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ToolsRows from './ToolsRows';
import audioToolDataReducer from '../../../store/audioToolDataSlice';

jest.mock('../VirtualizedToolList/VirtualizedToolList', () => {
  return function ListMock() {
    return <div data-testid="plugin-list">list</div>;
  };
});

jest.mock('../../../UI/Loaders/BarLoader/BarLoader', () => () => (
  <div>loader</div>
));

function renderRows({
  toolsToDisplay,
  isDesktopApp = true,
  showLoader = false,
} = {}) {
  const store = configureStore({
    reducer: { toolsData: audioToolDataReducer },
    preloadedState: {
      toolsData: {
        allTools: toolsToDisplay,
        currentFilters: {},
        searchQuery: '',
        filteredToolsIds: [],
        addSheetOpen: false,
        addSheetTab: null,
      },
    },
  });
  const view = render(
    <Provider store={store}>
      <ToolsRows
        toolsToDisplay={toolsToDisplay}
        filteredToolsIds={[]}
        isDesktopApp={isDesktopApp}
        showLoader={showLoader}
      />
    </Provider>,
  );
  return { ...view, store };
}

describe('ToolsRows empty library', () => {
  const emptyTools = {
    error: {
      'Audio & Video Plugin Status': 'No plugins found.',
      'What you can do': 'Old copy',
      _id: 'error',
    },
  };

  test('shows the start-library panel instead of the old status card', () => {
    renderRows({ toolsToDisplay: emptyTools, isDesktopApp: true });
    expect(screen.getByTestId('empty-library')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Start your plugin library' }),
    ).toBeInTheDocument();
    expect(screen.getByText('My library')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: 'Audio Plugin Organizer' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('No plugins found.')).not.toBeInTheDocument();
    expect(screen.queryByText('Old copy')).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Scan this Mac' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Browse catalog' }),
    ).toBeInTheDocument();
  });

  test('Scan this Mac opens the add sheet on the This Mac tab', () => {
    const { store } = renderRows({
      toolsToDisplay: emptyTools,
      isDesktopApp: true,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Scan this Mac' }));
    expect(store.getState().toolsData.addSheetOpen).toBe(true);
    expect(store.getState().toolsData.addSheetTab).toBe('mac');
  });

  test('web empty state makes Browse catalog the primary action', () => {
    const { store } = renderRows({
      toolsToDisplay: emptyTools,
      isDesktopApp: false,
    });
    expect(
      screen.queryByRole('button', { name: 'Scan this Mac' }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Browse catalog' }));
    expect(store.getState().toolsData.addSheetOpen).toBe(true);
    expect(store.getState().toolsData.addSheetTab).toBe('catalog');
  });
});
