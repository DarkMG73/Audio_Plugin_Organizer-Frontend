import { fireEvent, render, screen } from '@testing-library/react';
import MidiSearch from './MidiSearch';

function filtersStub(overrides) {
  return {
    searchQuery: '',
    setSearchQuery: jest.fn(),
    hideLowQuality: false,
    setHideLowQuality: jest.fn(),
    groupBy: 'none',
    setGroupBy: jest.fn(),
    sortBy: 'name',
    setSortBy: jest.fn(),
    visibleCount: 2,
    totalCount: 2,
    filtersOn: false,
    ...overrides,
  };
}

describe('MidiSearch', () => {
  test('Find a MIDI updates the query', () => {
    const filters = filtersStub();
    render(<MidiSearch filters={filters} />);
    fireEvent.change(screen.getByPlaceholderText('Find a MIDI'), {
      target: { value: 'piano' },
    });
    expect(filters.setSearchQuery).toHaveBeenCalledWith('piano');
  });

  test('Hide Low Quality toggle and group-by', () => {
    const filters = filtersStub();
    render(<MidiSearch filters={filters} />);
    fireEvent.click(screen.getByLabelText('Hide Low Quality'));
    expect(filters.setHideLowQuality).toHaveBeenCalledWith(true);
    fireEvent.change(screen.getByTestId('midi-group-by'), {
      target: { value: 'pack' },
    });
    expect(filters.setGroupBy).toHaveBeenCalledWith('pack');
  });

  test('shows filtered counts', () => {
    render(
      <MidiSearch
        filters={filtersStub({
          filtersOn: true,
          visibleCount: 1,
          totalCount: 4,
        })}
      />,
    );
    expect(screen.getByTestId('midi-search-count')).toHaveTextContent(
      '1 of 4 MIDI files',
    );
  });
});
