import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import FilterTools from './FilterTools';
import audioToolDataReducer from '../../store/audioToolDataSlice';
import authReducer from '../../store/authSlice';

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

function renderFilterTools(toolsData) {
  const store = configureStore({
    reducer: {
      toolsData: audioToolDataReducer,
      auth: authReducer,
    },
    preloadedState: {
      auth: {
        user: { email: 'admin@example.com', isAdmin: true },
        authToken: false,
        refreshUser: false,
        loginPanelOpen: false,
        loginPanelMode: 'login',
      },
      toolsData: {
        allTools: { p1: { _id: 'p1', name: 'Test Plugin', company: 'Acme' } },
        filteredToolsIds: [],
        toolsHistory: null,
        toolsSchema: {},
        goToAddATool: 0,
        goToToolRows: 0,
        officialImages: null,
        defaultImages: null,
        appUserNameMemory: null,
        searchQuery: '',
        syncError: null,
        ...toolsData,
      },
    },
  });
  return render(
    <Provider store={store}>
      <FilterTools />
    </Provider>,
  );
}

describe('FilterTools', () => {
  test('does not crash when currentFilters has rating but metadata does not', () => {
    renderFilterTools({
      toolsMetadata: { company: ['Acme'] },
      currentFilters: { company: [], rating: [] },
    });
    expect(screen.getByTestId('filter-tools')).toBeInTheDocument();
  });
});
