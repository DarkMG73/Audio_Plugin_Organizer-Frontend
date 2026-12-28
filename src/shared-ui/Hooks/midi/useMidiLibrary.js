import { useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { midiLibraryActions } from '../../store/midiLibrarySlice';
import { drainParsePending, electronInvoke } from './midiIpc';

export default function useMidiLibrary({ enabled = false } = {}) {
  const dispatch = useDispatch();
  const items = useSelector((state) =>
    state.midiLibrary && Array.isArray(state.midiLibrary.items)
      ? state.midiLibrary.items
      : [],
  );
  const pending = useSelector((state) =>
    state.midiLibrary ? state.midiLibrary.pending : 0,
  );
  const status = useSelector((state) =>
    state.midiLibrary ? state.midiLibrary.status : 'idle',
  );

  const refresh = useCallback(async () => {
    dispatch(midiLibraryActions.setStatus('loading'));
    const result = await electronInvoke('midi:local-list');
    if (!result) {
      dispatch(
        midiLibraryActions.setLibrary({ items: [], pending: 0 }),
      );
      return { items: [], pending: 0 };
    }
    const next = {
      items: Array.isArray(result.items) ? result.items : [],
      pending: Number(result.pending) || 0,
    };
    dispatch(midiLibraryActions.setLibrary(next));
    if (next.pending > 0) {
      drainParsePending((batch) => {
        dispatch(midiLibraryActions.mergeParsed(batch));
      });
    }
    return next;
  }, [dispatch]);

  const upsert = useCallback(
    async (id, patch) => {
      const key = String(id || '').trim();
      if (!key || !patch || typeof patch !== 'object') return null;
      dispatch(midiLibraryActions.upsertItem({ id: key, ...patch }));
      const result = await electronInvoke('midi:local-upsert', {
        id: key,
        patch,
      });
      if (result && result.ok && result.item) {
        dispatch(midiLibraryActions.upsertItem(result.item));
        return result.item;
      }
      return null;
    },
    [dispatch],
  );

  const remove = useCallback(
    async (id) => {
      const key = String(id || '').trim();
      if (!key) return false;
      const result = await electronInvoke('midi:local-delete', { id: key });
      if (result && result.ok) {
        dispatch(midiLibraryActions.removeItem(key));
        return true;
      }
      return false;
    },
    [dispatch],
  );

  useEffect(() => {
    if (!enabled) return;
    refresh();
  }, [enabled, refresh]);

  return { items, pending, status, refresh, upsert, remove };
}
