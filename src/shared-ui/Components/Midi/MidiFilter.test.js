import { fireEvent, render, screen } from '@testing-library/react';
import MidiFilter from './MidiFilter';

function filtersStub(overrides) {
  return {
    filters: {},
    toggleFilter: jest.fn(),
    clearFilters: jest.fn(),
    filtersOn: false,
    bpmMin: '',
    bpmMax: '',
    setBpmMin: jest.fn(),
    setBpmMax: jest.fn(),
    facets: { packs: [], songs: [], timeSignatures: [], styles: [] },
    ...overrides,
  };
}

describe('MidiFilter', () => {
  test('toggles a role filter', () => {
    const filters = filtersStub();
    render(<MidiFilter filters={filters} />);
    fireEvent.click(screen.getByLabelText('Chords'));
    expect(filters.toggleFilter).toHaveBeenCalledWith('role', 'chords');
  });

  test('sets a BPM range and clears when filters are active', () => {
    const filters = filtersStub({ filtersOn: true });
    render(<MidiFilter filters={filters} />);
    fireEvent.change(screen.getByTestId('midi-bpm-min'), {
      target: { value: '90' },
    });
    expect(filters.setBpmMin).toHaveBeenCalledWith('90');
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(filters.clearFilters).toHaveBeenCalled();
  });
});
