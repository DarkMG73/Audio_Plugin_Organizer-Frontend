import { useCallback, useEffect, useState } from 'react';
import storage from '../../storage/storage';
import {
  isKnownSystemPackFolder,
  parsePackIgnoreRules,
} from './midiPacks';

export const MIDI_PACK_IGNORES_STORAGE_KEY = 'apo-midi-pack-ignores';

export default function useMidiPackIgnores() {
  const [rules, setRules] = useState({ extra: [], allowed: [] });

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(storage('GET', false, MIDI_PACK_IGNORES_STORAGE_KEY)).then(
      (raw) => {
        if (cancelled) return;
        setRules(parsePackIgnoreRules(raw));
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const patch = useCallback((updater) => {
    setRules((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      const parsed = parsePackIgnoreRules(next);
      storage('ADD', parsed, MIDI_PACK_IGNORES_STORAGE_KEY);
      return parsed;
    });
  }, []);

  const allowSystem = useCallback(
    (name) => {
      patch((prev) => ({
        extra: prev.extra,
        allowed: prev.allowed.concat(name),
      }));
    },
    [patch],
  );

  const ignoreSystem = useCallback(
    (name) => {
      patch((prev) => ({
        extra: prev.extra,
        allowed: prev.allowed.filter(
          (item) => item.toLowerCase() !== String(name).toLowerCase(),
        ),
      }));
    },
    [patch],
  );

  const addExtra = useCallback(
    (name) => {
      const trimmed = String(name || '').trim();
      if (!trimmed) return;
      patch((prev) => {
        if (isKnownSystemPackFolder(trimmed)) {
          return {
            extra: prev.extra,
            allowed: prev.allowed.filter(
              (item) => item.toLowerCase() !== trimmed.toLowerCase(),
            ),
          };
        }
        return {
          extra: prev.extra.concat(trimmed),
          allowed: prev.allowed,
        };
      });
    },
    [patch],
  );

  const removeExtra = useCallback(
    (name) => {
      patch((prev) => ({
        extra: prev.extra.filter(
          (item) => item.toLowerCase() !== String(name).toLowerCase(),
        ),
        allowed: prev.allowed,
      }));
    },
    [patch],
  );

  return {
    rules,
    allowSystem,
    ignoreSystem,
    addExtra,
    removeExtra,
  };
}
