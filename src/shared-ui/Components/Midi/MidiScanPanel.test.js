import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import MidiScanPanel from './MidiScanPanel';
import {
  exportMidiBackup,
  importMidiBackup,
  removeMissingMidiFiles,
} from '../../Hooks/midi/midiIpc';
import { appAlert, appConfirm } from '../../UI/Dialog/appDialog';

jest.mock('../../UI/Loaders/BarLoader/BarLoader', () => () => (
  <div>loader</div>
));
jest.mock('../../Hooks/midi/midiIpc', () => ({
  exportMidiBackup: jest.fn(() => Promise.resolve({ ok: true })),
  importMidiBackup: jest.fn(() => Promise.resolve({ ok: true, items: [] })),
  removeMissingMidiFiles: jest.fn(() => Promise.resolve({ ok: true, items: [] })),
}));
jest.mock('../../UI/Dialog/appDialog', () => ({
  appAlert: jest.fn(() => Promise.resolve({ canceled: false })),
  appConfirm: jest.fn(() => Promise.resolve({ canceled: false, result: true })),
}));

function scanStub(overrides) {
  return {
    status: 'idle',
    errorMessage: '',
    folders: {},
    showOptions: false,
    setShowOptions: jest.fn(),
    lastScan: null,
    review: null,
    addFolder: jest.fn(),
    browseFolder: jest.fn(),
    removeFolder: jest.fn(),
    runScan: jest.fn(),
    pauseScan: jest.fn(),
    continueScan: jest.fn(),
    saveScan: jest.fn(),
    ...overrides,
  };
}

describe('MidiScanPanel', () => {
  beforeEach(() => {
    exportMidiBackup.mockResolvedValue({ ok: true });
    importMidiBackup.mockResolvedValue({ ok: true, items: [] });
    removeMissingMidiFiles.mockResolvedValue({ ok: true, items: [] });
    appAlert.mockResolvedValue({ canceled: false });
    appConfirm.mockResolvedValue({ canceled: false, result: true });
  });

  test('default scan uses Music, Documents, and Desktop', () => {
    const scan = scanStub();
    render(<MidiScanPanel scan={scan} />);
    fireEvent.click(
      screen.getByRole('button', { name: 'Scan Music, Documents, Desktop' }),
    );
    expect(scan.runScan).toHaveBeenCalledWith({ useDefaults: true });
  });

  test('Scan options stay collapsed until opened', () => {
    const setShowOptions = jest.fn();
    render(<MidiScanPanel scan={scanStub({ setShowOptions })} />);
    expect(screen.queryByTestId('midi-scan-options')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Scan options' }));
    expect(setShowOptions).toHaveBeenCalledWith(true);
  });

  test('shows when a scan stopped early', () => {
    render(
      <MidiScanPanel
        scan={scanStub({
          lastScan: {
            added: 2,
            updated: 0,
            missing: 0,
            truncated: true,
            errors: [
              'Scan stopped after 8000 MIDI files. Add a specific pack folder to scan the rest.',
            ],
          },
        })}
      />,
    );
    expect(screen.getByText(/Scan stopped after 8000 MIDI files/i)).toBeInTheDocument();
    expect(
      screen.getByText(/stopped early so the app stays responsive/i),
    ).toBeInTheDocument();
  });

  test('shows the folder and file being scanned', () => {
    render(
      <MidiScanPanel
        scan={scanStub({
          status: 'scanning',
          progress: {
            currentFolder: '/Users/me/Music/MIDI Packs',
            currentFile: 'hook.mid',
            foundCount: 4,
            elapsedMs: 1200,
          },
        })}
      />,
    );
    expect(screen.getByTestId('midi-scan-current-folder')).toHaveTextContent(
      '/Users/me/Music/MIDI Packs',
    );
    expect(screen.getByTestId('midi-scan-current-file')).toHaveTextContent(
      'hook.mid',
    );
    expect(screen.getByTestId('midi-scan-found-count')).toHaveTextContent(
      'Found 4 MIDI files',
    );
  });

  test('Scan these folders uses only the listed paths', () => {
    const scan = scanStub({
      showOptions: true,
      folders: { 'location-1': '/Users/me/Music' },
    });
    render(<MidiScanPanel scan={scan} />);
    fireEvent.click(screen.getByRole('button', { name: 'Scan these folders' }));
    expect(scan.runScan).toHaveBeenCalledWith({ useDefaults: false });
  });

  test('scan options backup, restore, ignore, and remove missing', async () => {
    const addRoot = jest.fn();
    const removeRoot = jest.fn();
    const pickRoot = jest.fn();
    const onRefreshLibrary = jest.fn();
    render(
      <MidiScanPanel
        scan={scanStub({
          showOptions: true,
          folders: { 'location-1': '/Users/me/Music' },
        })}
        ignoredRoots={{
          roots: ['/Users/me/Music/Skip'],
          addRoot,
          removeRoot,
          pickRoot,
        }}
        missingCount={2}
        onRefreshLibrary={onRefreshLibrary}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Ignore folder' }));
    expect(addRoot).toHaveBeenCalledWith('/Users/me/Music');
    fireEvent.click(screen.getByRole('button', { name: 'Allow again' }));
    expect(removeRoot).toHaveBeenCalledWith('/Users/me/Music/Skip');
    fireEvent.click(screen.getByTestId('midi-scan-backup'));
    expect(exportMidiBackup).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('midi-scan-restore'));
    expect(importMidiBackup).toHaveBeenCalled();
    await waitFor(() => {
      expect(onRefreshLibrary).toHaveBeenCalled();
    });
    fireEvent.click(screen.getByTestId('midi-scan-remove-missing'));
    expect(appConfirm).toHaveBeenCalled();
    await waitFor(() => {
      expect(removeMissingMidiFiles).toHaveBeenCalled();
    });
  });

  test('hides the pause button until 30 seconds have elapsed', () => {
    render(
      <MidiScanPanel
        scan={scanStub({
          status: 'scanning',
          progress: {
            currentFolder: '/Users/me/Music',
            currentFile: 'hook.mid',
            foundCount: 1,
            elapsedMs: 29999,
          },
        })}
      />,
    );
    expect(
      screen.queryByRole('button', { name: 'Pause MIDI Search' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('midi-scan-pause-offer')).not.toBeInTheDocument();
  });

  test('shows a resume-capable Pause MIDI Search button after 30 seconds', () => {
    const pauseScan = jest.fn();
    render(
      <MidiScanPanel
        scan={scanStub({
          status: 'scanning',
          pauseScan,
          progress: {
            currentFolder: '/Users/me/Music',
            currentFile: 'hook.mid',
            foundCount: 4,
            elapsedMs: 30000,
          },
        })}
      />,
    );
    expect(screen.getByTestId('midi-scan-pause-offer')).toHaveTextContent(
      /pause MIDI search and resume later/i,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Pause MIDI Search' }));
    expect(pauseScan).toHaveBeenCalled();
  });

  test('paused review lists files by parent folder with save and continue', () => {
    const saveScan = jest.fn();
    const continueScan = jest.fn();
    render(
      <MidiScanPanel
        scan={scanStub({
          status: 'paused',
          saveScan,
          continueScan,
          review: {
            files: [
              {
                name: 'Hook',
                fileName: 'hook.mid',
                path: '/Users/me/Music/MIDI Packs/hook.mid',
                folder: '/Users/me/Music/MIDI Packs',
                size: 12,
              },
            ],
            finishedFolders: ['/Users/me/Music/Loops'],
            remainingFolders: ['/Users/me/Music/MIDI Packs', '/Users/me/Documents'],
            partialFolder: '/Users/me/Music/MIDI Packs',
            foundCount: 1,
            saved: false,
          },
        })}
      />,
    );
    expect(screen.getByTestId('midi-scan-review')).toHaveTextContent(
      /save this list or continue the search/i,
    );
    const files = screen.getByTestId('midi-scan-review-files');
    expect(files).toHaveTextContent('Hook');
    expect(files).toHaveTextContent('hook.mid');
    expect(files).toHaveTextContent('Music / MIDI Packs');
    expect(files).not.toHaveTextContent('/Users/me/Music/MIDI Packs/hook.mid');
    expect(screen.getByTestId('midi-scan-finished-folders')).toHaveTextContent(
      'Music / Loops',
    );
    expect(screen.getByTestId('midi-scan-remaining-folders')).toHaveTextContent(
      'Documents',
    );
    expect(screen.getByTestId('midi-scan-remaining-folders')).toHaveTextContent(
      /Partially searched/,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save current list' }));
    expect(saveScan).toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Continue the search' }),
    );
    expect(continueScan).toHaveBeenCalled();
  });

  test('paused file groups start collapsed and expand on the heading click', () => {
    render(
      <MidiScanPanel
        scan={scanStub({
          status: 'paused',
          review: {
            files: [
              {
                name: 'Hook',
                fileName: 'hook.mid',
                path: '/Users/me/Music/MIDI Packs/hook.mid',
                folder: '/Users/me/Music/MIDI Packs',
              },
              {
                name: 'Loop',
                fileName: 'loop.mid',
                path: '/Users/me/Music/Loops/loop.mid',
                folder: '/Users/me/Music/Loops',
              },
            ],
            finishedFolders: [],
            remainingFolders: [],
            partialFolder: '',
          },
        })}
      />,
    );
    const groups = screen
      .getByTestId('midi-scan-review-files')
      .querySelectorAll('details');
    expect(groups).toHaveLength(2);
    expect(groups[0].open).toBe(false);
    expect(groups[1].open).toBe(false);
    fireEvent.click(groups[0].querySelector('summary'));
    expect(groups[0].open).toBe(true);
    expect(groups[1].open).toBe(false);
  });

  test('paused review still shows save and continue when the snapshot is empty', () => {
    render(<MidiScanPanel scan={scanStub({ status: 'paused', review: null })} />);
    expect(screen.getByRole('button', { name: 'Save current list' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Continue the search' }),
    ).toBeInTheDocument();
    expect(screen.getByText('No folders left to search.')).toBeInTheDocument();
  });
});
