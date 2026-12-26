import { fireEvent, render, screen } from '@testing-library/react';
import MidiList from './MidiList';

jest.mock('./MidiRow', () => {
  const React = require('react');
  return function MockMidiRow({ item }) {
    return React.createElement(
      'div',
      { 'data-testid': 'midi-row' },
      item && item.name,
    );
  };
});

function mockListRect() {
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
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect);
}

describe('MidiList', () => {
  beforeAll(() => {
    class ResizeObserverMock {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    global.ResizeObserver = ResizeObserverMock;
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 800,
    });
    window.scrollTo = jest.fn();
  });

  beforeEach(() => {
    mockListRect();
  });

  test('renders rows for visible MIDI files', () => {
    const rows = [
      { type: 'item', id: 'a', item: { id: 'a', name: 'House Piano' } },
      { type: 'item', id: 'b', item: { id: 'b', name: 'Trap Hats' } },
    ];
    render(
      <MidiList
        rows={rows}
        visibleCount={2}
        totalCount={2}
        filtersOn={false}
      />,
    );
    expect(screen.getByTestId('midi-list')).toBeInTheDocument();
    expect(screen.getAllByTestId('midi-row').length).toBeGreaterThan(0);
    expect(screen.getByText('House Piano')).toBeInTheDocument();
  });

  test('shows an empty message when filters match nothing', () => {
    render(
      <MidiList rows={[]} visibleCount={0} totalCount={4} filtersOn />,
    );
    expect(screen.getByTestId('midi-list-empty')).toHaveTextContent(
      'No MIDI files match these filters.',
    );
  });

  test('mounts fewer rows than the full library for a long list', () => {
    const rows = [];
    for (let i = 0; i < 80; i += 1) {
      rows.push({
        type: 'item',
        id: `id-${i}`,
        item: { id: `id-${i}`, name: `Loop ${i}` },
      });
    }
    render(
      <MidiList
        rows={rows}
        visibleCount={80}
        totalCount={80}
        filtersOn={false}
      />,
    );
    expect(screen.getAllByTestId('midi-row').length).toBeLessThan(80);
  });

  test('grouped rows start collapsed and expand one group at a time', () => {
    const rows = [
      { type: 'group', id: 'pack:House Pack', label: 'House Pack', count: 1 },
      { type: 'item', id: 'a', item: { id: 'a', name: 'House Piano' } },
      { type: 'group', id: 'pack:Trap', label: 'Trap', count: 1 },
      { type: 'item', id: 'b', item: { id: 'b', name: 'Trap Hats' } },
    ];
    render(
      <MidiList
        rows={rows}
        visibleCount={2}
        totalCount={2}
        filtersOn={false}
      />,
    );
    const houseGroup = screen.getByRole('button', { name: /House Pack/ });
    const trapGroup = screen.getByRole('button', { name: /Trap/ });
    expect(houseGroup).toHaveAttribute('aria-expanded', 'false');
    expect(trapGroup).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('House Piano')).not.toBeInTheDocument();
    expect(screen.queryByText('Trap Hats')).not.toBeInTheDocument();

    fireEvent.click(houseGroup);
    expect(houseGroup).toHaveAttribute('aria-expanded', 'true');
    expect(trapGroup).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('House Piano')).toBeInTheDocument();
    expect(screen.queryByText('Trap Hats')).not.toBeInTheDocument();
  });
});
