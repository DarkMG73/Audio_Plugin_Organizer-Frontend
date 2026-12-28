import { act, fireEvent, render, screen } from '@testing-library/react';
import MidiDetailDialog, { NOTES_DEBOUNCE_MS } from './MidiDetailDialog';

describe('MidiDetailDialog', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const item = {
    id: 'a',
    name: 'House Piano',
    path: '/Users/me/Music/House.mid',
    notes: 'warm pad',
    quality: 'possibility',
    fieldSources: { key: 'midi-meta', style: 'filename' },
    key: 'C',
    style: 'house',
    overrides: {},
    usages: [],
  };

  test('saves notes after 400ms', async () => {
    const onPatch = jest.fn();
    render(
      <MidiDetailDialog item={item} onPatch={onPatch} onClose={jest.fn()} />,
    );
    fireEvent.change(screen.getByTestId('midi-detail-notes'), {
      target: { value: 'verse hook' },
    });
    expect(onPatch).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(NOTES_DEBOUNCE_MS);
    });
    expect(onPatch).toHaveBeenCalledWith('a', { notes: 'verse hook' });
  });

  test('saves overrides and shows field sources', () => {
    const onPatch = jest.fn();
    render(
      <MidiDetailDialog item={item} onPatch={onPatch} onClose={jest.fn()} />,
    );
    expect(screen.getByText('from MIDI')).toBeInTheDocument();
    expect(screen.getByText('from filename')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Name/), {
      target: { value: 'My Piano' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save overrides' }));
    expect(onPatch).toHaveBeenCalledWith('a', {
      overrides: { name: 'My Piano' },
    });
  });

  test('quality dropdown patches the item', () => {
    const onPatch = jest.fn();
    render(
      <MidiDetailDialog item={item} onPatch={onPatch} onClose={jest.fn()} />,
    );
    fireEvent.change(screen.getByTestId('midi-detail-quality'), {
      target: { value: 'must-use' },
    });
    expect(onPatch).toHaveBeenCalledWith('a', { quality: 'must-use' });
  });

  test('Escape closes the dialog', () => {
    const onClose = jest.fn();
    render(
      <MidiDetailDialog item={item} onPatch={jest.fn()} onClose={onClose} />,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  test('removes a song usage', () => {
    const onPatch = jest.fn();
    render(
      <MidiDetailDialog
        item={{
          ...item,
          usages: [
            { kind: 'used', songName: 'Sunset' },
            { kind: 'considering', songName: 'Skyline' },
          ],
        }}
        onPatch={onPatch}
        onClose={jest.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Remove from Sunset' }));
    expect(onPatch).toHaveBeenCalledWith('a', {
      usages: [
        expect.objectContaining({
          kind: 'considering',
          songName: 'Skyline',
        }),
      ],
    });
  });
});
