import reducer, { midiLibraryActions } from './midiLibrarySlice';

describe('midiLibrarySlice', () => {
  test('starts empty', () => {
    const state = reducer(undefined, { type: 'unknown' });
    expect(state.items).toEqual([]);
    expect(state.pending).toBe(0);
    expect(state.status).toBe('idle');
  });

  test('setLibrary replaces items and pending', () => {
    const state = reducer(
      undefined,
      midiLibraryActions.setLibrary({
        items: [{ id: 'a', name: 'Hook' }],
        pending: 3,
      }),
    );
    expect(state.items).toEqual([{ id: 'a', name: 'Hook' }]);
    expect(state.pending).toBe(3);
    expect(state.status).toBe('ready');
  });

  test('mergeParsed updates matching ids and appends new ones', () => {
    let state = reducer(
      undefined,
      midiLibraryActions.setLibrary({
        items: [{ id: 'a', parseStatus: 'pending' }],
        pending: 1,
      }),
    );
    state = reducer(
      state,
      midiLibraryActions.mergeParsed({
        items: [
          { id: 'a', parseStatus: 'ok' },
          { id: 'b', parseStatus: 'ok' },
        ],
        pending: 0,
      }),
    );
    expect(state.items).toEqual([
      { id: 'a', parseStatus: 'ok' },
      { id: 'b', parseStatus: 'ok' },
    ]);
    expect(state.pending).toBe(0);
  });

  test('mergeParsed keeps existing fields when a batch is partial', () => {
    let state = reducer(
      undefined,
      midiLibraryActions.setLibrary({
        items: [{ id: 'a', name: 'Hook', parseStatus: 'pending' }],
        pending: 1,
      }),
    );
    state = reducer(
      state,
      midiLibraryActions.mergeParsed({
        items: [{ id: 'a', parseStatus: 'ok' }],
        pending: 0,
      }),
    );
    expect(state.items[0]).toEqual({
      id: 'a',
      name: 'Hook',
      parseStatus: 'ok',
    });
    expect(state.pending).toBe(0);
  });

  test('upsertItem patches a row and removeItem drops it', () => {
    let state = reducer(
      undefined,
      midiLibraryActions.setLibrary({
        items: [{ id: 'a', name: 'Hook', quality: 'possibility' }],
        pending: 0,
      }),
    );
    state = reducer(
      state,
      midiLibraryActions.upsertItem({ id: 'a', quality: 'must-use' }),
    );
    expect(state.items[0]).toEqual({
      id: 'a',
      name: 'Hook',
      quality: 'must-use',
    });
    state = reducer(state, midiLibraryActions.removeItem('a'));
    expect(state.items).toEqual([]);
  });
});
