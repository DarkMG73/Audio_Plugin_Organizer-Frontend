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
    addFolder: jest.fn(),
    browseFolder: jest.fn(),
    removeFolder: jest.fn(),
    runScan: jest.fn(),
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
              'Scan stopped after 1 minute so the app stays responsive. Add a specific MIDI folder to finish a pack.',
            ],
          },
        })}
      />,
    );
    expect(
      screen.getByText(/Scan stopped after 1 minute/i),
    ).toBeInTheDocument();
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
});
