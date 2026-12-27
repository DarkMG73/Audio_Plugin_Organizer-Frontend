import { fireEvent, render, screen } from '@testing-library/react';
import MidiPlayer from './MidiPlayer';

describe('MidiPlayer', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('toggles loop and stops the current preview', () => {
    const player = {
      playingId: 'a',
      playingName: 'House Piano',
      status: 'playing',
      loop: false,
      setLoop: jest.fn(),
      stop: jest.fn(),
      error: '',
      getProgress: jest.fn(() => ({
        currentSec: 12,
        durationSec: 48,
        ratio: 0.25,
        notes: [{ midi: 60, time: 0, duration: 0.4, velocity: 90 }],
      })),
    };
    render(<MidiPlayer player={player} />);
    expect(screen.getByTestId('midi-player-status')).toHaveTextContent(
      'Previewing',
    );
    expect(screen.getByTestId('midi-player-status')).not.toHaveTextContent(
      'House Piano',
    );
    expect(screen.getByTestId('midi-player-time')).toHaveTextContent(
      '0:12 / 0:48',
    );
    expect(screen.getByTestId('midi-player-progress')).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
    expect(screen.getByTestId('midi-player-roll')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Loop preview'));
    expect(player.setLoop).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(player.stop).toHaveBeenCalled();
  });

  test('steps transpose and matches song BPM from the dock', () => {
    const player = {
      playingId: 'a',
      status: 'playing',
      loop: false,
      setLoop: jest.fn(),
      stop: jest.fn(),
      transpose: 1,
      setTranspose: jest.fn(),
      matchTempo: false,
      setMatchTempo: jest.fn(),
      hasSongBpm: true,
      error: '',
      getProgress: jest.fn(() => ({
        currentSec: 0,
        durationSec: 4,
        ratio: 0,
        notes: [],
      })),
    };
    render(<MidiPlayer player={player} />);
    expect(screen.getByTestId('midi-player-transpose')).toHaveTextContent('+1');
    fireEvent.click(
      screen.getByRole('button', { name: 'Transpose up a semitone' }),
    );
    expect(player.setTranspose).toHaveBeenCalledWith(2);
    fireEvent.click(
      screen.getByRole('button', { name: 'Transpose down a semitone' }),
    );
    expect(player.setTranspose).toHaveBeenCalledWith(0);
    fireEvent.click(screen.getByLabelText('Match song BPM'));
    expect(player.setMatchTempo).toHaveBeenCalledWith(true);
  });

  test('disables match song BPM until a song BPM is set', () => {
    const player = {
      playingId: 'a',
      status: 'playing',
      loop: false,
      setLoop: jest.fn(),
      stop: jest.fn(),
      transpose: 0,
      setTranspose: jest.fn(),
      matchTempo: false,
      setMatchTempo: jest.fn(),
      hasSongBpm: false,
      error: '',
      getProgress: jest.fn(() => ({
        currentSec: 0,
        durationSec: 1,
        ratio: 0,
        notes: [],
      })),
    };
    render(<MidiPlayer player={player} />);
    expect(screen.getByLabelText('Match song BPM')).toBeDisabled();
  });
});
