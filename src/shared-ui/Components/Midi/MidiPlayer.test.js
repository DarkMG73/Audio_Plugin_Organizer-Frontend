import { fireEvent, render, screen } from '@testing-library/react';
import MidiPlayer from './MidiPlayer';

describe('MidiPlayer', () => {
  test('toggles loop and stops the current preview', () => {
    const player = {
      playingId: 'a',
      playingName: 'House Piano',
      status: 'playing',
      loop: false,
      setLoop: jest.fn(),
      stop: jest.fn(),
      error: '',
    };
    render(<MidiPlayer player={player} />);
    expect(screen.getByTestId('midi-player-status')).toHaveTextContent(
      'Previewing House Piano',
    );
    fireEvent.click(screen.getByLabelText('Loop preview'));
    expect(player.setLoop).toHaveBeenCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(player.stop).toHaveBeenCalled();
  });
});
