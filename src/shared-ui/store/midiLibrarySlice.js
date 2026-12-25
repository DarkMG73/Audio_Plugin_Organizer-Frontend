import { createSlice } from '@reduxjs/toolkit';

const initState = {
  items: [],
  pending: 0,
  status: 'idle',
  errorMessage: '',
};

function asItems(value) {
  return Array.isArray(value) ? value : [];
}

function asPending(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
}

export const midiLibrarySlice = createSlice({
  name: 'midiLibrary',
  initialState: initState,
  reducers: {
    setStatus: (state, action) => {
      const payload = action.payload || {};
      if (typeof payload === 'string') {
        state.status = payload;
        return;
      }
      if (payload.status) state.status = payload.status;
      if (Object.prototype.hasOwnProperty.call(payload, 'errorMessage')) {
        state.errorMessage = payload.errorMessage || '';
      }
    },
    setLibrary: (state, action) => {
      const payload = action.payload || {};
      state.items = asItems(payload.items);
      state.pending = asPending(payload.pending);
      state.status = 'ready';
      state.errorMessage = '';
    },
    mergeParsed: (state, action) => {
      const payload = action.payload || {};
      const incoming = asItems(payload.items);
      if (incoming.length > 0) {
        const byId = new Map(state.items.map((item) => [item.id, item]));
        incoming.forEach((item) => {
          if (!item || !item.id) return;
          const prev = byId.get(item.id) || {};
          byId.set(item.id, { ...prev, ...item });
        });
        state.items = Array.from(byId.values());
      }
      if (Object.prototype.hasOwnProperty.call(payload, 'pending')) {
        state.pending = asPending(payload.pending);
      }
      state.status = 'ready';
    },
  },
});

export const midiLibraryActions = midiLibrarySlice.actions;

export default midiLibrarySlice.reducer;
