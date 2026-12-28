import { useCallback, useEffect, useState } from 'react';
import storage from '../../storage/storage';

export const MIDI_CURRENT_SONG_STORAGE_KEY = 'apo-midi-current-song';

const EMPTY_SONG = {
  songName: '',
  key: '',
  keyMode: '',
  bpm: '',
  compatible: false,
};

export function parseCurrentSong(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...EMPTY_SONG };
  }
  const keyMode =
    raw.keyMode === 'minor' || raw.keyMode === 'major' ? raw.keyMode : '';
  const bpm =
    raw.bpm == null || raw.bpm === ''
      ? ''
      : Number.isFinite(Number(raw.bpm))
        ? String(raw.bpm)
        : '';
  return {
    songName: String(raw.songName || '').trim(),
    key: String(raw.key || '').trim(),
    keyMode,
    bpm,
    compatible: Boolean(raw.compatible),
  };
}

export default function useMidiSong() {
  const [song, setSong] = useState(EMPTY_SONG);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(storage('GET', false, MIDI_CURRENT_SONG_STORAGE_KEY)).then(
      (raw) => {
        if (cancelled || raw == null) return;
        setSong(parseCurrentSong(raw));
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const patch = useCallback((updater) => {
    setSong((prev) => {
      const nextRaw = typeof updater === 'function' ? updater(prev) : updater;
      const next = parseCurrentSong({ ...prev, ...nextRaw });
      storage('ADD', next, MIDI_CURRENT_SONG_STORAGE_KEY);
      return next;
    });
  }, []);

  const setSongName = useCallback(
    (value) => {
      patch({ songName: value });
    },
    [patch],
  );

  const setKey = useCallback(
    (value) => {
      patch({ key: value });
    },
    [patch],
  );

  const setKeyMode = useCallback(
    (value) => {
      patch({ keyMode: value });
    },
    [patch],
  );

  const setBpm = useCallback(
    (value) => {
      patch({ bpm: value });
    },
    [patch],
  );

  const setCompatible = useCallback(
    (value) => {
      patch({ compatible: Boolean(value) });
    },
    [patch],
  );

  return {
    songName: song.songName,
    key: song.key,
    keyMode: song.keyMode,
    bpm: song.bpm,
    compatible: song.compatible,
    setSongName,
    setKey,
    setKeyMode,
    setBpm,
    setCompatible,
    patch,
  };
}
