import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ToolRow from './ToolRow';
import audioToolDataReducer from '../../../store/audioToolDataSlice';
import authReducer from '../../../store/authSlice';

jest.mock('../../../Hooks/useSaveAudioFormData', () => () => jest.fn());
jest.mock('../../../Hooks/useRunGatherToolData', () => () => jest.fn());

function renderRow(tool, extraProps = {}) {
  const store = configureStore({
    reducer: {
      toolsData: audioToolDataReducer,
      auth: authReducer,
    },
    preloadedState: {
      toolsData: {
        allTools: {},
        currentFilters: {},
        searchQuery: '',
        toolsMetadata: {},
        toolsSchema: {},
        defaultImages: null,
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
      <ToolRow
        tool={tool}
        keyOne="t1"
        displayFormat="essentials"
        readOnly
        {...extraProps}
      />
    </Provider>,
  );
}

describe('ToolRow', () => {
  test('renders a catalog plugin with no functions or photo', () => {
    renderRow({ name: 'Mystery EQ', company: 'Acme' });
    expect(screen.getByText('Mystery EQ')).toBeInTheDocument();
    expect(screen.getByRole('img')).toHaveAttribute('src', 'default.jpg');
    expect(screen.queryByText('Acme')).not.toBeInTheDocument();
  });

  test('shows company above the photo on picker cards', () => {
    renderRow(
      { name: 'Mystery EQ', company: 'Acme' },
      { showCompanyAbovePhoto: true },
    );
    expect(screen.getByText('Acme')).toBeInTheDocument();
  });
});
