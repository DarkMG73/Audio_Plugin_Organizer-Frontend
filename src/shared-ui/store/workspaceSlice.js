import { createSlice } from '@reduxjs/toolkit';

export const WORKSPACE_PLUGINS = 'plugins';
export const WORKSPACE_MIDI = 'midi';
export const WORKSPACE_STORAGE_KEY = 'apo-workspace';

export function normalizeWorkspace(value) {
  return value === WORKSPACE_MIDI ? WORKSPACE_MIDI : WORKSPACE_PLUGINS;
}

export function workspaceFromStorage(raw) {
  if (raw === WORKSPACE_MIDI || raw === WORKSPACE_PLUGINS) return raw;
  if (raw && typeof raw === 'object' && typeof raw.current === 'string') {
    return normalizeWorkspace(raw.current);
  }
  return WORKSPACE_PLUGINS;
}

const initState = {
  current: WORKSPACE_PLUGINS,
};

export const workspaceSlice = createSlice({
  name: 'workspace',
  initialState: initState,
  reducers: {
    setWorkspace: (state, action) => {
      state.current = normalizeWorkspace(action.payload);
    },
  },
});

export const workspaceActions = workspaceSlice.actions;

export default workspaceSlice.reducer;
