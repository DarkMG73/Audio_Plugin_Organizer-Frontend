import {
  copyMidiPath,
  dragIdsForRow,
  drainParsePending,
  electronInvoke,
  MIDI_DRAG_CAP,
  previewMidi,
  startMidiDrag,
  foldersFromStored,
  nextLocationKey,
} from './midiIpc';

describe('midiIpc helpers', () => {
  test('foldersFromStored keeps only non-empty string paths', () => {
    expect(
      foldersFromStored({
        folders: {
          'location-1': '/Users/me/Music',
          skip: '',
          also: 12,
        },
      }),
    ).toEqual({ 'location-1': '/Users/me/Music' });
    expect(foldersFromStored(null)).toEqual({});
  });

  test('nextLocationKey fills the next unused location slot', () => {
    expect(nextLocationKey({})).toBe('location-1');
    expect(nextLocationKey({ 'location-1': '/a' })).toBe('location-2');
    expect(nextLocationKey({ 'location-2': '/a' })).toBe('location-3');
  });

  test('copyMidiPath writes the path to the clipboard', async () => {
    const writeText = jest.fn(() => Promise.resolve());
    Object.assign(navigator, { clipboard: { writeText } });
    await expect(copyMidiPath('/Users/me/Music/a.mid')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('/Users/me/Music/a.mid');
    await expect(copyMidiPath('')).resolves.toBe(false);
  });

  test('electronInvoke prefers midiBridge over electron', async () => {
    const bridge = jest.fn(() => Promise.resolve({ ok: true, host: 'plugin' }));
    const electron = jest.fn(() => Promise.resolve({ ok: true, host: 'desktop' }));
    window.midiBridge = { invoke: bridge };
    window.electron = { ipcRenderer: { invoke: electron } };
    await expect(electronInvoke('midi:ping', { a: 1 })).resolves.toEqual({
      ok: true,
      host: 'plugin',
    });
    expect(bridge).toHaveBeenCalledWith('midi:ping', { a: 1 });
    expect(electron).not.toHaveBeenCalled();
    delete window.midiBridge;
    delete window.electron;
  });

  test('electronInvoke falls back to electron when midiBridge is missing', async () => {
    const electron = jest.fn(() => Promise.resolve({ items: [] }));
    delete window.midiBridge;
    window.electron = { ipcRenderer: { invoke: electron } };
    await expect(electronInvoke('midi:local-list')).resolves.toEqual({
      items: [],
    });
    expect(electron).toHaveBeenCalledWith('midi:local-list');
    delete window.electron;
  });

  test('dragIdsForRow uses the selection when the dragged row is selected', () => {
    expect(dragIdsForRow('a', new Set(['b', 'a', 'c']))).toEqual([
      'b',
      'a',
      'c',
    ]);
    expect(dragIdsForRow('a', new Set(['b', 'c']))).toEqual(['a']);
    expect(dragIdsForRow('a')).toEqual(['a']);
  });

  test('dragIdsForRow caps the selection at 50', () => {
    const selected = new Set();
    selected.add('row');
    for (let i = 0; i < MIDI_DRAG_CAP + 5; i += 1) {
      selected.add(`id-${i}`);
    }
    expect(dragIdsForRow('row', selected)).toHaveLength(MIDI_DRAG_CAP);
  });

  test('startMidiDrag sends ids for a plugin selection and id for desktop', async () => {
    const invoke = jest.fn(() => Promise.resolve({ ok: true }));
    window.midiBridge = { invoke };
    await startMidiDrag(['a', 'b', 'a', '']);
    expect(invoke).toHaveBeenCalledWith('midi:start-drag', { ids: ['a', 'b'] });
    delete window.midiBridge;
    window.electron = { ipcRenderer: { invoke } };
    await startMidiDrag('a');
    expect(invoke).toHaveBeenCalledWith('midi:start-drag', { id: 'a' });
    delete window.electron;
  });

  test('previewMidi asks the native bridge for a library id', async () => {
    const invoke = jest.fn(() =>
      Promise.resolve({
        ok: true,
        preview: { id: 'a', durationSec: 1, bpm: 120, tracks: [] },
      }),
    );
    window.midiBridge = { invoke };
    await expect(previewMidi('a')).resolves.toEqual({
      ok: true,
      preview: { id: 'a', durationSec: 1, bpm: 120, tracks: [] },
    });
    expect(invoke).toHaveBeenCalledWith('midi:preview', { id: 'a' });
    delete window.midiBridge;
  });

  test('drainParsePending stops when the channel is unknown', async () => {
    const onBatch = jest.fn();
    window.midiBridge = {
      invoke: jest.fn(() =>
        Promise.resolve({ ok: false, error: 'Unknown channel.' }),
      ),
    };
    await drainParsePending(onBatch);
    expect(window.midiBridge.invoke).toHaveBeenCalledWith('midi:parse-pending');
    expect(onBatch).not.toHaveBeenCalled();
    delete window.midiBridge;
  });
});
