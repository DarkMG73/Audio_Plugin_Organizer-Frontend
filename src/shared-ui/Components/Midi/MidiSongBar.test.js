import { fireEvent, render, screen } from '@testing-library/react';
import MidiSongBar from './MidiSongBar';

function songStub(overrides) {
  return {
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
    ...overrides,
  };
}

function filtersStub(overrides) {
  return {
    songUsageKind: null,
    toggleSongChip: jest.fn(),
    ...overrides,
  };
}

const items = [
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
];

describe('MidiSongBar', () => {
  test('disables chips and compatible until a song is named', () => {
    render(
      <MidiSongBar
        song={songStub()}
        filters={filtersStub()}
        items={items}
        songNames={['Sunset']}
      />,
    );
    expect(screen.getByTestId('midi-song-considering')).toBeDisabled();
    expect(screen.getByTestId('midi-song-used')).toBeDisabled();
    expect(screen.getByTestId('midi-song-compatible')).toBeDisabled();
    expect(screen.getByTestId('midi-song-key')).toBeDisabled();
  });

  test('shows considering and used counts for the current song', () => {
    const filters = filtersStub();
    render(
      <MidiSongBar
        song={songStub({ songName: 'Sunset' })}
        filters={filters}
        items={items}
        songNames={['Sunset']}
      />,
    );
    expect(screen.getByTestId('midi-song-considering')).toHaveTextContent(
      'Considering (1)',
    );
    expect(screen.getByTestId('midi-song-used')).toHaveTextContent('Used (1)');
    fireEvent.click(screen.getByTestId('midi-song-considering'));
    expect(filters.toggleSongChip).toHaveBeenCalledWith('considering');
  });

  test('adds the current selection to the named song', () => {
    const onAssignToSong = jest.fn();
    render(
      <MidiSongBar
        song={songStub({ songName: 'Sunset' })}
        filters={filtersStub()}
        items={items}
        assignCount={2}
        onAssignToSong={onAssignToSong}
      />,
    );
    const considering = screen.getByTestId('midi-song-assign-considering');
    const used = screen.getByTestId('midi-song-assign-used');
    expect(considering).toHaveTextContent('Add 2 considering');
    expect(used).toHaveTextContent('Add 2 as used');
    expect(considering).toBeEnabled();
    expect(used).toBeEnabled();
    fireEvent.click(considering);
    expect(onAssignToSong).toHaveBeenCalledWith('considering');
    fireEvent.click(used);
    expect(onAssignToSong).toHaveBeenCalledWith('used');
  });

  test('removes the current selection from the named song', () => {
    const onRemoveFromSong = jest.fn();
    render(
      <MidiSongBar
        song={songStub({ songName: 'Sunset' })}
        filters={filtersStub()}
        items={items}
        removeCount={2}
        onRemoveFromSong={onRemoveFromSong}
      />,
    );
    const button = screen.getByTestId('midi-song-remove');
    expect(button).toHaveTextContent('Remove 2 from song');
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onRemoveFromSong).toHaveBeenCalled();
  });

  test('disables remove-from-song until assigned files are selected', () => {
    render(
      <MidiSongBar
        song={songStub({ songName: 'Sunset' })}
        filters={filtersStub()}
        items={items}
        removeCount={0}
        onRemoveFromSong={jest.fn()}
      />,
    );
    expect(screen.getByTestId('midi-song-remove')).toBeDisabled();
  });

  test('disables add-to-song until files are selected', () => {
    render(
      <MidiSongBar
        song={songStub({ songName: 'Sunset' })}
        filters={filtersStub()}
        items={items}
        assignCount={0}
        onAssignToSong={jest.fn()}
      />,
    );
    expect(screen.getByTestId('midi-song-assign-considering')).toBeDisabled();
    expect(screen.getByTestId('midi-song-assign-used')).toBeDisabled();
    expect(screen.getByTestId('midi-song-actions')).toHaveTextContent(
      'Select MIDI files to add them to this song.',
    );
  });

  test('copies considering and used files for the current song', () => {
    const onCopyToFolder = jest.fn();
    render(
      <MidiSongBar
        song={songStub({ songName: 'Sunset' })}
        filters={filtersStub()}
        items={items}
        copyCount={2}
        onCopyToFolder={onCopyToFolder}
      />,
    );
    const button = screen.getByTestId('midi-song-copy');
    expect(button).toHaveTextContent('Copy 2 to song folder');
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(onCopyToFolder).toHaveBeenCalled();
  });

  test('compatible toggle patches the current song', () => {
    const song = songStub({ songName: 'Sunset' });
    render(
      <MidiSongBar song={song} filters={filtersStub()} items={items} />,
    );
    fireEvent.click(screen.getByTestId('midi-song-compatible'));
    expect(song.setCompatible).toHaveBeenCalledWith(true);
  });
});
