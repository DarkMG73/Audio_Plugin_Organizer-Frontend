import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import MidiHome from './MidiHome';
import useMidiLibrary from '../../Hooks/midi/useMidiLibrary';
import useMidiScan from '../../Hooks/midi/useMidiScan';
import useMidiPackIgnores from '../../Hooks/midi/useMidiPackIgnores';
import useMidiNameWidth from '../../Hooks/midi/useMidiNameWidth';
import useMidiPlayer from '../../Hooks/midi/useMidiPlayer';
import useMidiSong from '../../Hooks/midi/useMidiSong';
import useMidiIgnoredRoots from '../../Hooks/midi/useMidiIgnoredRoots';

jest.mock('../../Hooks/midi/useMidiLibrary');
jest.mock('../../Hooks/midi/useMidiScan');
jest.mock('../../Hooks/midi/useMidiPackIgnores');
jest.mock('../../Hooks/midi/useMidiNameWidth');
jest.mock('../../Hooks/midi/useMidiPlayer');
jest.mock('../../Hooks/midi/useMidiSong');
jest.mock('../../Hooks/midi/useMidiIgnoredRoots');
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
    jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
    jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
    useMidiLibrary.mockReturnValue({
      items: [],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert: jest.fn(),
      remove: jest.fn(),
    });
    useMidiScan.mockReturnValue({ ...idleScan, runScan: jest.fn() });
    useMidiPackIgnores.mockReturnValue({
      rules: { extra: [], allowed: [] },
      allowSystem: jest.fn(),
      ignoreSystem: jest.fn(),
      addExtra: jest.fn(),
      removeExtra: jest.fn(),
    });
    useMidiNameWidth.mockReturnValue({
      nameWidth: 220,
      setLiveWidth: jest.fn(),
      commitWidth: jest.fn(),
      resetWidth: jest.fn(),
    });
    useMidiPlayer.mockReturnValue({
      playingId: null,
      playingName: '',
      loop: false,
      setLoop: jest.fn(),
      transpose: 0,
      setTranspose: jest.fn(),
      matchTempo: false,
      setMatchTempo: jest.fn(),
      click: false,
      setClick: jest.fn(),
      clickVolume: 0.55,
      setClickVolume: jest.fn(),
      hasSongBpm: false,
      status: 'idle',
      error: '',
      toggle: jest.fn(),
      play: jest.fn(),
      stop: jest.fn(),
      close: jest.fn(),
      getProgress: jest.fn(() => ({
        currentSec: 0,
        durationSec: 0,
        ratio: 0,
        notes: [],
      })),
    });
    useMidiSong.mockReturnValue({
      songName: '',
      key: '',
      keyMode: '',
      bpm: '',
      compatible: false,
      setSongName: jest.fn(),
      setKey: jest.fn(),
      setKeyMode: jest.fn(),
      setBpm: jest.fn(),
      setCompatible: jest.fn(),
    });
    useMidiIgnoredRoots.mockReturnValue({
      roots: [],
      addRoot: jest.fn(),
      removeRoot: jest.fn(),
      pickRoot: jest.fn(),
    });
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

  test('plugin empty state points at the desktop app library', () => {
    const refresh = jest.fn();
    useMidiLibrary.mockReturnValue({
      items: [],
      pending: 0,
      status: 'ready',
      refresh,
      upsert: jest.fn(),
      remove: jest.fn(),
    });
    render(<MidiHome host="plugin" />);
    expect(useMidiLibrary).toHaveBeenCalledWith({ enabled: true });
    expect(useMidiScan).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: false }),
    );
    expect(screen.getByTestId('midi-home')).toHaveAttribute(
      'data-host',
      'plugin',
    );
    expect(
      screen.getByRole('heading', {
        name: 'Library comes from Audio Plugin Organizer',
      }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reload library' }));
    expect(refresh).toHaveBeenCalled();
    expect(
      screen.queryByRole('button', { name: 'Scan MIDI' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId('midi-scan-panel')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Download desktop app' }),
    ).not.toBeInTheDocument();
  });

  test('plugin library hides copy and scan', () => {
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
    render(<MidiHome host="plugin" />);
    expect(screen.queryByTestId('midi-empty-library')).not.toBeInTheDocument();
    expect(screen.getByTestId('midi-list')).toBeInTheDocument();
    expect(screen.getByTestId('midi-list-scroll')).toBeInTheDocument();
    expect(screen.getByTestId('midi-search')).toBeInTheDocument();
    expect(screen.getByTestId('midi-song-bar')).toBeInTheDocument();
    expect(screen.queryByTestId('midi-song-copy')).not.toBeInTheDocument();
    expect(screen.queryByTestId('midi-scan-panel')).not.toBeInTheDocument();
    expect(screen.getByText('House Piano')).toBeInTheDocument();
  });

  test('plugin editor hide stops preview', () => {
    const close = jest.fn();
    useMidiPlayer.mockReturnValue({
      playingId: 'a',
      playingName: 'House Piano',
      loop: false,
      setLoop: jest.fn(),
      transpose: 0,
      setTranspose: jest.fn(),
      matchTempo: false,
      setMatchTempo: jest.fn(),
      click: false,
      setClick: jest.fn(),
      clickVolume: 0.55,
      setClickVolume: jest.fn(),
      hasSongBpm: false,
      status: 'playing',
      error: '',
      toggle: jest.fn(),
      play: jest.fn(),
      stop: jest.fn(),
      close,
      getProgress: jest.fn(() => ({
        currentSec: 0,
        durationSec: 0,
        ratio: 0,
        notes: [],
      })),
    });
    render(<MidiHome host="plugin" />);
    window.dispatchEvent(new Event('midi-editor-hidden'));
    expect(close).toHaveBeenCalled();
  });

  test('plugin song bar assigns considering and used through upsert', () => {
    const upsert = jest.fn();
    useMidiSong.mockReturnValue({
      songName: 'Sunset',
      key: '',
      keyMode: '',
      bpm: '',
      compatible: false,
      setSongName: jest.fn(),
      setKey: jest.fn(),
      setKeyMode: jest.fn(),
      setBpm: jest.fn(),
      setCompatible: jest.fn(),
    });
    useMidiLibrary.mockReturnValue({
      items: [
        { id: 'a', name: 'House Piano', usages: [] },
        { id: 'b', name: 'Trap Hats', usages: [] },
      ],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert,
      remove: jest.fn(),
    });
    render(<MidiHome host="plugin" />);
    expect(screen.queryByTestId('midi-song-copy')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Select House Piano'));
    fireEvent.click(screen.getByTestId('midi-song-assign-used'));
    expect(upsert).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({
        usages: [
          expect.objectContaining({
            kind: 'used',
            songName: 'Sunset',
          }),
        ],
      }),
    );
    fireEvent.click(screen.getByTestId('midi-song-assign-considering'));
    expect(upsert).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({
        usages: [
          expect.objectContaining({
            kind: 'considering',
            songName: 'Sunset',
          }),
        ],
      }),
    );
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
    expect(screen.getByTestId('midi-library-sticky')).toBeInTheDocument();
    expect(screen.getByTestId('midi-song-bar')).toBeInTheDocument();
    expect(screen.queryByTestId('midi-player')).not.toBeInTheDocument();
    expect(screen.getByTestId('midi-search-count')).toHaveTextContent(
      '2 MIDI files',
    );
    expect(screen.getByTestId('midi-filter')).toBeInTheDocument();
    expect(screen.getByTestId('midi-list')).toBeInTheDocument();
    expect(screen.getByText('House Piano')).toBeInTheDocument();
    expect(screen.getByTestId('midi-scan-panel')).toBeInTheDocument();
    expect(screen.getByTestId('midi-song-copy')).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'House Piano' }));
    expect(screen.getByTestId('midi-detail-dialog')).toBeInTheDocument();
  });

  test('pack filters from ancestor folders still list the matching MIDI file', async () => {
    useMidiLibrary.mockReturnValue({
      items: [
        {
          id: 'n1',
          name: 'Emotions Hook',
          path: '/Users/me/Music/Niko Emotions/Cmin/House/120bpm/hook.mid',
          pack: '120bpm',
          style: 'house',
          role: 'melody',
          quality: 'possibility',
        },
        {
          id: 't1',
          name: 'Trap Hats',
          path: '/Users/me/Music/Trap/hats.mid',
          pack: 'Trap',
          style: 'trap',
          role: 'rhythm',
          quality: 'possibility',
        },
      ],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert: jest.fn(),
      remove: jest.fn(),
    });
    render(<MidiHome isDesktopApp />);
    expect(screen.getByTestId('midi-search-count')).toHaveTextContent(
      '2 MIDI files',
    );
    expect(
      screen.getByRole('checkbox', { name: /^Niko Emotions$/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /^Cmin$/ })).toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: /^120bpm$/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: /^Techno$/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(
        '/Users/me/Music/Niko Emotions/Cmin/House/120bpm',
      ),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: /^Niko Emotions$/ }));
    await waitFor(() => {
      expect(screen.getByTestId('midi-search-count')).toHaveTextContent(
        '1 of 2 MIDI files',
      );
    });
    expect(screen.getByText('Emotions Hook')).toBeInTheDocument();
    expect(screen.queryByText('Trap Hats')).not.toBeInTheDocument();
  });

  test('Group dropdown starts each group collapsed', () => {
    useMidiLibrary.mockReturnValue({
      items: [
        { id: 'a', name: 'House Piano', pack: 'House Pack' },
        { id: 'b', name: 'Trap Hats', pack: 'Trap' },
      ],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert: jest.fn(),
      remove: jest.fn(),
    });
    render(<MidiHome isDesktopApp />);
    fireEvent.change(screen.getByTestId('midi-group-by'), {
      target: { value: 'pack' },
    });
    const houseGroup = screen.getByRole('button', { name: /House Pack/ });
    expect(houseGroup).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('House Piano')).not.toBeInTheDocument();
    expect(screen.queryByText('Trap Hats')).not.toBeInTheDocument();
    fireEvent.click(houseGroup);
    expect(houseGroup).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('House Piano')).toBeInTheDocument();
    expect(screen.queryByText('Trap Hats')).not.toBeInTheDocument();
  });

  test('Group by Pack lists a nested file under every ancestor pack', () => {
    useMidiLibrary.mockReturnValue({
      items: [
        {
          id: 'n1',
          name: 'Emotions Hook',
          path: '/Users/me/Music/Niko Emotions/Cmin/House/120bpm/hook.mid',
          pack: '120bpm',
        },
      ],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert: jest.fn(),
      remove: jest.fn(),
    });
    render(<MidiHome isDesktopApp />);
    fireEvent.change(screen.getByTestId('midi-group-by'), {
      target: { value: 'pack' },
    });
    expect(screen.getByRole('button', { name: /Niko Emotions/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cmin/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^House/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /120bpm/ })).toBeInTheDocument();
    expect(screen.queryByText('Emotions Hook')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Niko Emotions/ }));
    expect(screen.getByText('Emotions Hook')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /120bpm/ }));
    expect(screen.getAllByText('Emotions Hook')).toHaveLength(2);
  });

  test('Considering chip filters MIDI marked for the current song', async () => {
    useMidiSong.mockReturnValue({
      songName: 'Sunset',
      key: '',
      keyMode: '',
      bpm: '',
      compatible: false,
      setSongName: jest.fn(),
      setKey: jest.fn(),
      setKeyMode: jest.fn(),
      setBpm: jest.fn(),
      setCompatible: jest.fn(),
    });
    useMidiLibrary.mockReturnValue({
      items: [
        {
          id: 'a',
          name: 'House Piano',
          usages: [{ kind: 'used', songName: 'Sunset' }],
        },
        {
          id: 'c',
          name: 'Soul Keys',
          usages: [{ kind: 'considering', songName: 'Sunset' }],
        },
        { id: 'b', name: 'Trap Hats', usages: [] },
      ],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert: jest.fn(),
      remove: jest.fn(),
    });
    render(<MidiHome isDesktopApp />);
    expect(screen.getByTestId('midi-song-considering')).toHaveTextContent(
      'Considering (1)',
    );
    expect(screen.getByTestId('midi-song-used')).toHaveTextContent('Used (1)');
    fireEvent.click(screen.getByTestId('midi-song-considering'));
    await waitFor(() => {
      expect(screen.getByTestId('midi-search-count')).toHaveTextContent(
        '1 of 3 MIDI files',
      );
    });
    expect(screen.getByText('Soul Keys')).toBeInTheDocument();
    expect(screen.queryByText('House Piano')).not.toBeInTheDocument();
    expect(screen.queryByText('Trap Hats')).not.toBeInTheDocument();
  });

  test('adds selected MIDI files to the current song', () => {
    const upsert = jest.fn();
    useMidiSong.mockReturnValue({
      songName: 'Sunset',
      key: '',
      keyMode: '',
      bpm: '',
      compatible: false,
      setSongName: jest.fn(),
      setKey: jest.fn(),
      setKeyMode: jest.fn(),
      setBpm: jest.fn(),
      setCompatible: jest.fn(),
    });
    useMidiLibrary.mockReturnValue({
      items: [
        { id: 'a', name: 'House Piano', usages: [] },
        { id: 'b', name: 'Trap Hats', usages: [] },
      ],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert,
      remove: jest.fn(),
    });
    render(<MidiHome isDesktopApp />);
    expect(screen.getByTestId('midi-song-assign-used')).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Select House Piano'));
    expect(screen.getByTestId('midi-song-assign-used')).toBeEnabled();
    fireEvent.click(screen.getByTestId('midi-song-assign-used'));
    expect(upsert).toHaveBeenCalledWith(
      'a',
      expect.objectContaining({
        usages: [
          expect.objectContaining({
            kind: 'used',
            songName: 'Sunset',
          }),
        ],
      }),
    );
    expect(upsert).not.toHaveBeenCalledWith('b', expect.anything());
  });

  test('removes selected MIDI files from the current song', () => {
    const upsert = jest.fn();
    useMidiSong.mockReturnValue({
      songName: 'Sunset',
      key: '',
      keyMode: '',
      bpm: '',
      compatible: false,
      setSongName: jest.fn(),
      setKey: jest.fn(),
      setKeyMode: jest.fn(),
      setBpm: jest.fn(),
      setCompatible: jest.fn(),
    });
    useMidiLibrary.mockReturnValue({
      items: [
        {
          id: 'a',
          name: 'House Piano',
          usages: [{ kind: 'used', songName: 'Sunset' }],
        },
        { id: 'b', name: 'Trap Hats', usages: [] },
      ],
      pending: 0,
      status: 'ready',
      refresh: jest.fn(),
      upsert,
      remove: jest.fn(),
    });
    render(<MidiHome isDesktopApp />);
    expect(screen.getByTestId('midi-song-remove')).toBeDisabled();
    fireEvent.click(screen.getByLabelText('Select House Piano'));
    expect(screen.getByTestId('midi-song-remove')).toBeEnabled();
    fireEvent.click(screen.getByTestId('midi-song-remove'));
    expect(upsert).toHaveBeenCalledWith('a', { usages: [] });
    expect(upsert).not.toHaveBeenCalledWith('b', expect.anything());
  });
});

