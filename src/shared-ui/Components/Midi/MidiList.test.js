import { act, fireEvent, render, screen } from '@testing-library/react';
import MidiList from './MidiList';
import storage from '../../storage/storage';
import {
  DEFAULT_MIDI_NAME_WIDTH,
  MIDI_NAME_WIDTH_STEP,
} from '../../Hooks/midi/midiListLayout';
import { MIDI_NAME_WIDTH_STORAGE_KEY } from '../../Hooks/midi/useMidiNameWidth';

jest.mock('../../storage/storage', () => jest.fn(() => Promise.resolve(null)));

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
  jest.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
  jest.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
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
    storage.mockClear();
    storage.mockResolvedValue(null);
  });

  test('docks the player under the playing row', () => {
    const rows = [
      { type: 'item', id: 'a', item: { id: 'a', name: 'House Piano' } },
      { type: 'item', id: 'b', item: { id: 'b', name: 'Trap Hats' } },
    ];
    const player = {
      playingId: 'b',
      status: 'playing',
      loop: false,
      setLoop: jest.fn(),
      stop: jest.fn(),
      error: '',
      getProgress: jest.fn(() => ({
        currentSec: 1,
        durationSec: 4,
        ratio: 0.25,
        notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 90 }],
      })),
    };
    render(
      <MidiList
        rows={rows}
        visibleCount={2}
        totalCount={2}
        filtersOn={false}
        player={player}
      />,
    );
    const playerEl = screen.getByTestId('midi-player');
    expect(playerEl).toBeInTheDocument();
    expect(screen.getByTestId('midi-player-status')).toHaveTextContent(
      'Previewing',
    );
    expect(playerEl.closest('[data-index]')).toHaveTextContent('Trap Hats');
    expect(playerEl.closest('[data-index]')).not.toHaveTextContent(
      'House Piano',
    );
  });

  test('keeps the player docked after preview ends', () => {
    const rows = [
      { type: 'item', id: 'a', item: { id: 'a', name: 'House Piano' } },
      { type: 'item', id: 'b', item: { id: 'b', name: 'Trap Hats' } },
    ];
    const player = {
      playingId: 'b',
      status: 'idle',
      loop: false,
      setLoop: jest.fn(),
      stop: jest.fn(),
      close: jest.fn(),
      error: '',
      getProgress: jest.fn(() => ({
        currentSec: 4,
        durationSec: 4,
        ratio: 1,
        notes: [{ midi: 60, time: 0, duration: 0.2, velocity: 90 }],
      })),
    };
    render(
      <MidiList
        rows={rows}
        visibleCount={2}
        totalCount={2}
        filtersOn={false}
        player={player}
      />,
    );
    const playerEl = screen.getByTestId('midi-player');
    expect(playerEl).toBeInTheDocument();
    expect(playerEl.closest('[data-index]')).toHaveTextContent('Trap Hats');
    expect(screen.getByRole('button', { name: 'Close preview' })).toBeInTheDocument();
  });

  test('selects all visible MIDI files', () => {
    const rows = [
      { type: 'item', id: 'a', item: { id: 'a', name: 'House Piano' } },
      { type: 'item', id: 'b', item: { id: 'b', name: 'Trap Hats' } },
    ];
    const onToggleSelectMany = jest.fn();
    render(
      <MidiList
        rows={rows}
        visibleCount={2}
        totalCount={2}
        filtersOn={false}
        selectedIds={new Set()}
        onToggleSelectMany={onToggleSelectMany}
      />,
    );
    fireEvent.click(screen.getByLabelText('Select all visible MIDI files'));
    expect(onToggleSelectMany).toHaveBeenCalledWith(['a', 'b'], true);
  });

  test('plugin host wraps the list in an element scroll parent', async () => {
    const rows = [
      { type: 'item', id: 'a', item: { id: 'a', name: 'House Piano' } },
      { type: 'item', id: 'b', item: { id: 'b', name: 'Trap Hats' } },
    ];
    render(
      <MidiList
        host="plugin"
        rows={rows}
        visibleCount={2}
        totalCount={2}
        filtersOn={false}
      />,
    );
    const scroll = screen.getByTestId('midi-list-scroll');
    const list = screen.getByTestId('midi-list');
    expect(scroll).toContainElement(list);
    expect(list).toHaveAttribute('data-host', 'plugin');
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByText('House Piano')).toBeInTheDocument();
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

  test('widens the name column from the header handle and keeps the width', async () => {
    const rows = [
      { type: 'item', id: 'a', item: { id: 'a', name: 'House Piano' } },
    ];
    render(
      <MidiList
        rows={rows}
        visibleCount={1}
        totalCount={1}
        filtersOn={false}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const list = screen.getByTestId('midi-list');
    const handle = screen.getByTestId('midi-name-resize');
    expect(list.style.getPropertyValue('--midi-name-col')).toBe(
      `${DEFAULT_MIDI_NAME_WIDTH}px`,
    );

    fireEvent.mouseDown(handle, { clientX: 200, button: 0 });
    fireEvent.mouseMove(document, { clientX: 280 });
    fireEvent.mouseUp(document, { clientX: 280 });

    expect(list.style.getPropertyValue('--midi-name-col')).toBe('300px');
    expect(handle).toHaveAttribute('aria-valuenow', '300');
    expect(storage).toHaveBeenCalledWith(
      'ADD',
      { nameWidth: 300 },
      MIDI_NAME_WIDTH_STORAGE_KEY,
    );
  });

  test('arrow keys and double-click adjust the name column', async () => {
    const rows = [
      { type: 'item', id: 'a', item: { id: 'a', name: 'House Piano' } },
    ];
    render(
      <MidiList
        rows={rows}
        visibleCount={1}
        totalCount={1}
        filtersOn={false}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    const list = screen.getByTestId('midi-list');
    const handle = screen.getByRole('separator', {
      name: 'Resize name column',
    });

    fireEvent.keyDown(handle, { key: 'ArrowRight' });
    expect(list.style.getPropertyValue('--midi-name-col')).toBe(
      `${DEFAULT_MIDI_NAME_WIDTH + MIDI_NAME_WIDTH_STEP}px`,
    );

    fireEvent.doubleClick(handle);
    expect(list.style.getPropertyValue('--midi-name-col')).toBe(
      `${DEFAULT_MIDI_NAME_WIDTH}px`,
    );
  });
});
