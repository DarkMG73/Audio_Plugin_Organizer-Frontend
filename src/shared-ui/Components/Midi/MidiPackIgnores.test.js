import { fireEvent, render, screen } from '@testing-library/react';
import MidiPackIgnores from './MidiPackIgnores';

function ignoresStub(overrides) {
  return {
    rules: { extra: [], allowed: [] },
    allowSystem: jest.fn(),
    ignoreSystem: jest.fn(),
    addExtra: jest.fn(),
    removeExtra: jest.fn(),
    ...overrides,
  };
}

describe('MidiPackIgnores', () => {
  test('marks a library folder as not a pack', () => {
    const packIgnores = ignoresStub();
    render(
      <MidiPackIgnores
        packIgnores={packIgnores}
        libraryNames={['Niko Emotions', 'House']}
      />,
    );
    fireEvent.click(screen.getByText('Not packs'));
    fireEvent.click(screen.getByLabelText('Not a pack: House'));
    expect(packIgnores.addExtra).toHaveBeenCalledWith('House');
  });

  test('adds a typed folder name and allows a system folder', () => {
    const packIgnores = ignoresStub();
    render(<MidiPackIgnores packIgnores={packIgnores} libraryNames={[]} />);
    fireEvent.click(screen.getByText('Not packs'));
    fireEvent.change(screen.getByTestId('midi-pack-ignore-input'), {
      target: { value: 'MIDI' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(packIgnores.addExtra).toHaveBeenCalledWith('MIDI');
    fireEvent.click(screen.getByText('System folders'));
    fireEvent.click(screen.getByLabelText('Not a pack: Documents'));
    expect(packIgnores.allowSystem).toHaveBeenCalledWith('Documents');
  });
});
