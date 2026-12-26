import { fireEvent, render, screen } from '@testing-library/react';
import MidiScanPanel from './MidiScanPanel';

jest.mock('../../UI/Loaders/BarLoader/BarLoader', () => () => (
  <div>loader</div>
));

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
