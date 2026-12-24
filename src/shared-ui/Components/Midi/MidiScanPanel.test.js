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
