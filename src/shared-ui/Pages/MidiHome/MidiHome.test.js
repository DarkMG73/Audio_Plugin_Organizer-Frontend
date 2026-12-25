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
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    global.ResizeObserver = ResizeObserverMock;
    window.scrollTo = jest.fn();
    const rect = {
      x: 0,
      y: 200,
      top: 200,
      left: 0,
      bottom: 600,
      right: 1200,
      width: 1200,
      height: 400,
      toJSON() {},
    };
    jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(rect);
    useMidiLibrary.mockReturnValue({
      items: [],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert: jest.fn(),
      remove: jest.fn(),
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
      items: [
        { id: 'a', name: 'House Piano' },
        { id: 'b', name: 'Trap Hats' },
      ],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert: jest.fn(),
      remove: jest.fn(),
    });
    render(<MidiHome isDesktopApp />);
    expect(screen.queryByTestId('midi-empty-library')).not.toBeInTheDocument();
    expect(screen.getByTestId('midi-search')).toBeInTheDocument();
    expect(screen.getByTestId('midi-search-count')).toHaveTextContent(
      '2 MIDI files',
    );
    expect(screen.getByTestId('midi-filter')).toBeInTheDocument();
    expect(screen.getByTestId('midi-list')).toBeInTheDocument();
    expect(screen.getByText('House Piano')).toBeInTheDocument();
    expect(screen.getByTestId('midi-scan-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'House Piano' }));
    expect(screen.getByTestId('midi-detail-dialog')).toBeInTheDocument();
  });
});
