import { fireEvent, render, screen } from '@testing-library/react';
import ScanThisMacPanel from './ScanThisMacPanel';
import usePluginScan from '../../Hooks/usePluginScan';

jest.mock('../../Hooks/usePluginScan');
jest.mock('../../UI/Loaders/BarLoader/BarLoader', () => () => (
  <div>loader</div>
));

describe('ScanThisMacPanel', () => {
  test('Scan this Mac runs a default-folder scan', () => {
    const runScan = jest.fn();
    usePluginScan.mockReturnValue({
      status: 'idle',
      errorMessage: '',
      visibleRows: [],
      summary: null,
      query: '',
      setQuery: jest.fn(),
      hideInstalled: true,
      setHideInstalled: jest.fn(),
      hideIgnored: true,
      setHideIgnored: jest.fn(),
      ignoreRow: jest.fn(),
      unignoreRow: jest.fn(),
      selectedIds: [],
      toggleSelected: jest.fn(),
      selectVisibleNew: jest.fn(),
      clearSelected: jest.fn(),
      addSelected: jest.fn(),
      saving: false,
      message: '',
      wavesDetected: false,
      showOptions: false,
      setShowOptions: jest.fn(),
      folders: {},
      foldersDirty: false,
      addFolder: jest.fn(),
      browseFolder: jest.fn(),
      removeFolder: jest.fn(),
      saveFolders: jest.fn(),
      runScan,
    });
    render(<ScanThisMacPanel enabled />);
    fireEvent.click(screen.getByRole('button', { name: 'Scan this Mac' }));
    expect(runScan).toHaveBeenCalledWith({ useDefaults: true });
  });

  test('Scan options stay collapsed until opened', () => {
    const setShowOptions = jest.fn();
    usePluginScan.mockReturnValue({
      status: 'ready',
      errorMessage: '',
      visibleRows: [],
      summary: { newCount: 0, inLibraryCount: 0 },
      query: '',
      setQuery: jest.fn(),
      hideInstalled: true,
      setHideInstalled: jest.fn(),
      hideIgnored: true,
      setHideIgnored: jest.fn(),
      ignoreRow: jest.fn(),
      unignoreRow: jest.fn(),
      selectedIds: [],
      toggleSelected: jest.fn(),
      selectVisibleNew: jest.fn(),
      clearSelected: jest.fn(),
      addSelected: jest.fn(),
      saving: false,
      message: '',
      wavesDetected: false,
      showOptions: false,
      setShowOptions,
      folders: {},
      foldersDirty: false,
      addFolder: jest.fn(),
      browseFolder: jest.fn(),
      removeFolder: jest.fn(),
      saveFolders: jest.fn(),
      runScan: jest.fn(),
    });
    render(<ScanThisMacPanel enabled />);
    expect(screen.queryByTestId('scan-options')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Scan options' }));
    expect(setShowOptions).toHaveBeenCalledWith(true);
  });

  test('scan progress puts the looking message above the loader', () => {
    usePluginScan.mockReturnValue({
      status: 'scanning',
      errorMessage: '',
      visibleRows: [],
      summary: null,
      query: '',
      setQuery: jest.fn(),
      hideInstalled: true,
      setHideInstalled: jest.fn(),
      hideIgnored: true,
      setHideIgnored: jest.fn(),
      ignoreRow: jest.fn(),
      unignoreRow: jest.fn(),
      selectedIds: [],
      toggleSelected: jest.fn(),
      selectVisibleNew: jest.fn(),
      clearSelected: jest.fn(),
      addSelected: jest.fn(),
      saving: false,
      message: '',
      wavesDetected: false,
      showOptions: false,
      setShowOptions: jest.fn(),
      folders: {},
      foldersDirty: false,
      addFolder: jest.fn(),
      browseFolder: jest.fn(),
      removeFolder: jest.fn(),
      saveFolders: jest.fn(),
      runScan: jest.fn(),
    });
    render(<ScanThisMacPanel enabled />);
    const progress = screen.getByTestId('scan-progress');
    expect(progress.textContent).toMatch(
      /Looking in your plugin folders…\s*loader/,
    );
  });
});
