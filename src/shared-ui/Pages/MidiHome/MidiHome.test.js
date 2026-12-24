import { fireEvent, render, screen } from '@testing-library/react';
import MidiHome from './MidiHome';
import useMidiLibrary from '../../Hooks/midi/useMidiLibrary';
import useMidiScan from '../../Hooks/midi/useMidiScan';

jest.mock('../../Hooks/midi/useMidiLibrary');
jest.mock('../../Hooks/midi/useMidiScan');
jest.mock('../../UI/Loaders/BarLoader/BarLoader', () => () => (
  <div>loader</div>
));
jest.mock('../../UI/Cards/CardPrimaryLarge/CardPrimaryLarge', () => {
  return function Card({ children }) {
    return <div>{children}</div>;
  };
});

const idleScan = {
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
};

describe('MidiHome', () => {
  beforeEach(() => {
    useMidiLibrary.mockReturnValue({
      items: [],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
    });
    useMidiScan.mockReturnValue({ ...idleScan, runScan: jest.fn() });
  });

  test('desktop empty state offers Scan MIDI', () => {
    const runScan = jest.fn();
    useMidiScan.mockReturnValue({ ...idleScan, runScan });
    render(<MidiHome isDesktopApp />);
    expect(screen.getByTestId('midi-home')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Start your MIDI library' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Scan MIDI' }));
    expect(runScan).toHaveBeenCalledWith({ useDefaults: true });
    expect(screen.getByTestId('midi-scan-panel')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Download desktop app' }),
    ).not.toBeInTheDocument();
  });

  test('web empty state points at the desktop download', () => {
    render(
      <MidiHome
        isDesktopApp={false}
        appVersions={{
          desktopVersionDownloadLink: 'https://example.com/apo.dmg',
        }}
      />,
    );
    expect(
      screen.getByRole('heading', {
        name: 'MIDI organizing is on the desktop app',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Download desktop app' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Scan MIDI' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('midi-scan-panel')).not.toBeInTheDocument();
  });

  test('desktop library count replaces the empty card when files exist', () => {
    useMidiLibrary.mockReturnValue({
      items: [{ id: 'a' }, { id: 'b' }],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
    });
    render(<MidiHome isDesktopApp />);
    expect(screen.queryByTestId('midi-empty-library')).not.toBeInTheDocument();
    expect(
      screen.getByText('2 MIDI files in the library'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('midi-scan-panel')).toBeInTheDocument();
  });
});
