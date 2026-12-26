import { useCallback, useEffect, useRef, useState } from 'react';
import storage from '../../storage/storage';
import {
  DEFAULT_MIDI_NAME_WIDTH,
  clampMidiNameWidth,
  parseMidiNameWidth,
} from './midiListLayout';

export const MIDI_NAME_WIDTH_STORAGE_KEY = 'apo-midi-name-width';

export default function useMidiNameWidth() {
  const [nameWidth, setNameWidth] = useState(DEFAULT_MIDI_NAME_WIDTH);
  const skipLoadRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(storage('GET', false, MIDI_NAME_WIDTH_STORAGE_KEY)).then(
      (raw) => {
        if (cancelled || skipLoadRef.current || raw == null) return;
        setNameWidth(parseMidiNameWidth(raw));
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const setLiveWidth = useCallback((value) => {
    skipLoadRef.current = true;
    setNameWidth(clampMidiNameWidth(value));
  }, []);

  const commitWidth = useCallback((value) => {
    skipLoadRef.current = true;
    const next = clampMidiNameWidth(value);
    setNameWidth(next);
    storage('ADD', { nameWidth: next }, MIDI_NAME_WIDTH_STORAGE_KEY);
    return next;
  }, []);

  const resetWidth = useCallback(() => {
    return commitWidth(DEFAULT_MIDI_NAME_WIDTH);
  }, [commitWidth]);

  return {
    nameWidth,
    setLiveWidth,
    commitWidth,
    resetWidth,
  };
}
