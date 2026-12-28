import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import ManualPluginForm, { groupFunctionOptions } from './ManualPluginForm';
import audioToolDataReducer from '../../store/audioToolDataSlice';
import authReducer from '../../store/authSlice';
import { saveManyPlugins } from '../../storage/audioToolsDB';

jest.mock('../../storage/audioToolsDB', () => ({
  saveManyPlugins: jest.fn(() => Promise.resolve({ status: 200 })),
}));

jest.mock('../../Hooks/GatherToolData', () => jest.fn(() => Promise.resolve({})));
jest.mock('../../Hooks/useRunGatherToolData', () => () => jest.fn());

function renderForm() {
  const store = configureStore({
    reducer: {
      toolsData: audioToolDataReducer,
      auth: authReducer,
    },
    preloadedState: {
      toolsData: {
        toolsMetadata: { company: ['FabFilter'] },
        toolsSchema: {},
        allTools: {},
        currentFilters: {},
        searchQuery: '',
        addSheetOpen: true,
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
      <ManualPluginForm />
    </Provider>,
  );
}

describe('ManualPluginForm', () => {
  beforeEach(() => {
    saveManyPlugins.mockResolvedValue({ status: 200 });
  });

  test('groups functions by spacer headings', () => {
    const groups = groupFunctionOptions([
      'SPACER-Dynamics ~ Dynamics',
      'Dynamics ~ EQ',
      'Dynamics ~ Compressor',
      'SPACER-TimeandSpace ~ Time and Space',
      'Time and Space ~ Reverb',
    ]);
    expect(groups.map((group) => group.title)).toEqual([
      'Dynamics',
      'Time and Space',
    ]);
    expect(groups[0].items).toEqual(['EQ', 'Compressor']);
  });

  test('shows every main field in order', () => {
    renderForm();
    expect(screen.getByRole('heading', { name: 'Identity' })).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Company')).toBeInTheDocument();
    expect(screen.getByLabelText('Status')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Functions' })).toBeInTheDocument();
    expect(document.querySelector('[class*="chipGrid"]')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Character' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Studio' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Links' })).toBeInTheDocument();
    expect(screen.getByLabelText('Product page')).toBeInTheDocument();
    expect(screen.getByLabelText('Photo URL')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Notes' })).toBeInTheDocument();
  });

  test('saves a named plugin', async () => {
    renderForm();
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: 'Pro-Q 3' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save plugin' }));
    await waitFor(() => {
      expect(saveManyPlugins).toHaveBeenCalled();
    });
    expect(saveManyPlugins.mock.calls[0][0].theData[0].name).toBe('Pro-Q 3');
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Saved Pro-Q 3');
    });
  });
});
