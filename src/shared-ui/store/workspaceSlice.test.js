import reducer, {
  normalizeWorkspace,
  workspaceActions,
  workspaceFromStorage,
  WORKSPACE_MIDI,
  WORKSPACE_PLUGINS,
} from './workspaceSlice';

describe('workspaceSlice', () => {
  test('starts on plugins', () => {
    const state = reducer(undefined, { type: 'unknown' });
    expect(state.current).toBe(WORKSPACE_PLUGINS);
  });

  test('setWorkspace accepts midi and plugins', () => {
    let state = reducer(undefined, workspaceActions.setWorkspace('midi'));
    expect(state.current).toBe(WORKSPACE_MIDI);

    state = reducer(state, workspaceActions.setWorkspace('plugins'));
    expect(state.current).toBe(WORKSPACE_PLUGINS);
  });

  test('unknown workspace values fall back to plugins', () => {
    expect(normalizeWorkspace('admin')).toBe(WORKSPACE_PLUGINS);
    expect(normalizeWorkspace(null)).toBe(WORKSPACE_PLUGINS);

    const state = reducer(
      { current: WORKSPACE_MIDI },
      workspaceActions.setWorkspace('nope'),
    );
    expect(state.current).toBe(WORKSPACE_PLUGINS);
  });

  test('workspaceFromStorage reads object or string values', () => {
    expect(workspaceFromStorage({ current: 'midi' })).toBe(WORKSPACE_MIDI);
    expect(workspaceFromStorage('midi')).toBe(WORKSPACE_MIDI);
    expect(workspaceFromStorage({ current: 'plugins' })).toBe(
      WORKSPACE_PLUGINS,
    );
    expect(workspaceFromStorage(null)).toBe(WORKSPACE_PLUGINS);
    expect(workspaceFromStorage({ current: 'other' })).toBe(WORKSPACE_PLUGINS);
  });
});
