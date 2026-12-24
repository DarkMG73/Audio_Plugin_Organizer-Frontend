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
      await drainParsePending((batch) => {
        dispatch(midiLibraryActions.mergeParsed(batch));
      });
      const latest = await electronInvoke('midi:local-list');
      if (latest) {
        dispatch(
          midiLibraryActions.setLibrary({
            items: Array.isArray(latest.items) ? latest.items : [],
            pending: Number(latest.pending) || 0,
          }),
        );
      }
    }
    return next;
  }, [dispatch]);

  useEffect(() => {
    if (!enabled) return;
    refresh();
  }, [enabled, refresh]);

  return { items, pending, status, refresh };
}
