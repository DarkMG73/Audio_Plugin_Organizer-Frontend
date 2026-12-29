import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import MidiRow from './MidiRow';
import { showMidiInFolder, startMidiDrag } from '../../Hooks/midi/midiIpc';
import { appConfirm, appPrompt } from '../../UI/Dialog/appDialog';

jest.mock('../../Hooks/midi/midiIpc', () => {
  const actual = jest.requireActual('../../Hooks/midi/midiIpc');
  return {
    ...actual,
    copyMidiPath: jest.fn(() => Promise.resolve(true)),
    openMidiPath: jest.fn(() => Promise.resolve({ ok: true })),
    showMidiInFolder: jest.fn(() => Promise.resolve({ ok: true })),
    startMidiDrag: jest.fn(() => Promise.resolve({ ok: true })),
  };
});

jest.mock('../../UI/Dialog/appDialog', () => ({
  appAlert: jest.fn(() => Promise.resolve({ canceled: false, result: true })),
  appConfirm: jest.fn(() => Promise.resolve({ canceled: false, result: true })),
  appPrompt: jest.fn(() =>
    Promise.resolve({ canceled: false, result: 'Sunset' }),
  ),
}));

describe('MidiRow', () => {
  beforeEach(() => {
    appPrompt.mockResolvedValue({ canceled: false, result: 'Sunset' });
    appConfirm.mockResolvedValue({ canceled: false, result: true });
    showMidiInFolder.mockResolvedValue({ ok: true });
  });

  test('toggles selection for copy', () => {
    const onToggleSelect = jest.fn();
    render(
      <MidiRow
        item={{
          id: 'a',
          name: 'House Piano',
          quality: 'possibility',
        }}
        selected
        onToggleSelect={onToggleSelect}
      />,
    );
    fireEvent.click(screen.getByLabelText('Select House Piano'));
    expect(onToggleSelect).toHaveBeenCalledWith('a');
  });

  test('shows name, key, BPM, role, and quality', () => {
    render(
      <MidiRow
        item={{
          id: 'a',
          name: 'House Piano',
          key: 'C',
          keyMode: 'minor',
          bpm: 120,
          barCount: 8,
          role: 'chords',
          instruments: ['piano'],
          style: 'house',
          quality: 'must-use',
        }}
      />,
    );
    expect(screen.getByTestId('midi-row')).toHaveTextContent('House Piano');
    expect(screen.getByText('C min')).toBeInTheDocument();
    expect(screen.getByText('120')).toBeInTheDocument();
    expect(screen.getByText('Chords')).toBeInTheDocument();
    expect(screen.getByTestId('midi-row-quality')).toHaveValue('must-use');
  });

  test('prefers override name and marks missing files', () => {
    render(
      <MidiRow
        item={{
          id: 'b',
          name: 'Old',
          overrides: { name: 'Renamed Loop' },
          missing: true,
          quality: 'possibility',
        }}
      />,
    );
    expect(screen.getByText('Renamed Loop')).toBeInTheDocument();
    expect(screen.getByTestId('midi-row-missing')).toBeInTheDocument();
  });

  test('shows underscores in the name as spaces', () => {
    render(
      <MidiRow
        item={{
          id: 'c',
          name: 'Cmin_90bpm_Piano_lofi',
          quality: 'possibility',
        }}
      />,
    );
    expect(screen.getByText('Cmin 90bpm Piano lofi')).toBeInTheDocument();
  });

  test('quality change and song usage patch the row', async () => {
    const onPatch = jest.fn();
    render(
      <MidiRow
        item={{
          id: 'a',
          name: 'House Piano',
          quality: 'possibility',
          usages: [],
        }}
        songNames={['Sunset']}
        onPatch={onPatch}
      />,
    );
    fireEvent.change(screen.getByLabelText('Quality'), {
      target: { value: 'must-use' },
    });
    expect(onPatch).toHaveBeenCalledWith('a', { quality: 'must-use' });

    fireEvent.click(screen.getByLabelText('MIDI actions'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Used…' }));
    await waitFor(() => {
      expect(appPrompt).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(onPatch).toHaveBeenCalledWith('a', {
        usages: [
          expect.objectContaining({ kind: 'used', songName: 'Sunset' }),
        ],
      });
    });
  });

  test('removes a song usage from the row menu', async () => {
    const onPatch = jest.fn();
    render(
      <MidiRow
        item={{
          id: 'a',
          name: 'House Piano',
          quality: 'possibility',
          usages: [{ kind: 'used', songName: 'Sunset' }],
        }}
        onPatch={onPatch}
      />,
    );
    fireEvent.click(screen.getByLabelText('MIDI actions'));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Remove from song…' }));
    await waitFor(() => {
      expect(onPatch).toHaveBeenCalledWith('a', { usages: [] });
    });
  });

  test('shows usage badges and reveals from the folder button', async () => {
    render(
      <MidiRow
        item={{
          id: 'a',
          name: 'House Piano',
          quality: 'possibility',
          path: '/Users/me/Music/House.mid',
          usages: [{ kind: 'used', songName: 'Sunset' }],
        }}
      />,
    );
    expect(screen.getByTestId('midi-row-songs')).toHaveTextContent(
      'Used · Sunset',
    );
    fireEvent.click(screen.getByLabelText('Reveal in Finder'));
    await waitFor(() => {
      expect(showMidiInFolder).toHaveBeenCalledWith('a');
    });
  });

  test('desktop row drag starts with the library id', () => {
    render(
      <MidiRow
        item={{ id: 'a', name: 'House Piano', quality: 'possibility' }}
        selectedIds={new Set(['a', 'b'])}
      />,
    );
    fireEvent.dragStart(screen.getByTestId('midi-row'));
    expect(startMidiDrag).toHaveBeenCalledWith('a');
  });

  test('plugin row drag sends the selection when the row is selected', () => {
    render(
      <MidiRow
        host="plugin"
        item={{ id: 'a', name: 'House Piano', quality: 'possibility' }}
        selected
        selectedIds={new Set(['c', 'a'])}
      />,
    );
    fireEvent.dragStart(screen.getByTestId('midi-row'));
    expect(startMidiDrag).toHaveBeenCalledWith(['c', 'a']);
  });

  test('plugin row drag sends only that row when it is not selected', () => {
    render(
      <MidiRow
        host="plugin"
        item={{ id: 'a', name: 'House Piano', quality: 'possibility' }}
        selectedIds={new Set(['b', 'c'])}
      />,
    );
    fireEvent.dragStart(screen.getByTestId('midi-row'));
    expect(startMidiDrag).toHaveBeenCalledWith(['a']);
  });

  test('preview button toggles the player', () => {
    const player = { playingId: null, status: 'idle', toggle: jest.fn() };
    render(
      <MidiRow
        item={{ id: 'a', name: 'House Piano', quality: 'possibility' }}
        player={player}
      />,
    );
    fireEvent.click(screen.getByTestId('midi-row-preview'));
    expect(player.toggle).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'a' }),
    );
    fireEvent.keyDown(screen.getByTestId('midi-row'), { key: ' ' });
    expect(player.toggle).toHaveBeenCalledTimes(2);
  });
});
