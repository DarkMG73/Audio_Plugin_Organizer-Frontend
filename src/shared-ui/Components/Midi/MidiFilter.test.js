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
    counts: { role: { chords: 2 } },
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

  test('hides zero-count options and shows pack counts from the library', () => {
    const filters = filtersStub({
      facets: {
        packs: [
          { value: 'Niko Emotions', label: 'Niko Emotions' },
          { value: '120bpm', label: '120bpm' },
        ],
        songs: [],
        timeSignatures: [],
        styles: [{ value: 'house', label: 'House' }],
      },
      counts: {
        style: { house: 3 },
        pack: { 'Niko Emotions': 4, '120bpm': 1 },
        role: { chords: 2 },
      },
    });
    render(<MidiFilter filters={filters} />);
    expect(screen.getByLabelText('House')).toBeInTheDocument();
    expect(screen.queryByLabelText('Techno')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Niko Emotions')).toBeInTheDocument();
    expect(screen.getByLabelText('Niko Emotions').parentElement).toHaveTextContent(
      '4',
    );
    expect(screen.queryByLabelText('Melody')).not.toBeInTheDocument();
  });

  test('shows underscores in filter names as spaces', () => {
    const filters = filtersStub({
      facets: {
        packs: [{ value: 'Niko_Emotions', label: 'Niko_Emotions' }],
        songs: [{ value: 'Sunset_Jam', label: 'Sunset_Jam' }],
        timeSignatures: [],
        styles: [],
      },
      counts: {
        pack: { Niko_Emotions: 2 },
        song: { Sunset_Jam: 1 },
        role: { chords: 1 },
      },
    });
    render(<MidiFilter filters={filters} />);
    expect(screen.getByLabelText('Niko Emotions')).toBeInTheDocument();
    expect(screen.getByLabelText('Sunset Jam')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Niko Emotions'));
    expect(filters.toggleFilter).toHaveBeenCalledWith('pack', 'Niko_Emotions');
  });

  test('keeps a selected option visible even when its count is zero', () => {
    const filters = filtersStub({
      filters: { style: ['techno'] },
      counts: { style: { house: 1 }, role: { chords: 1 } },
    });
    render(<MidiFilter filters={filters} />);
    expect(screen.getByLabelText('Techno')).toBeInTheDocument();
    expect(screen.getByLabelText('House')).toBeInTheDocument();
  });
});
