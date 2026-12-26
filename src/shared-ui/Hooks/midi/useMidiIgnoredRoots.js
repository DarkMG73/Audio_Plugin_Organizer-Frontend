import { useCallback, useEffect, useState } from 'react';
import storage from '../../storage/storage';
import { electronInvoke } from './midiIpc';

export const MIDI_IGNORED_ROOTS_STORAGE_KEY = 'apo-midi-ignored-roots';

function pathKey(value) {
  return String(value || '')
    .replace(/[/\\]+$/, '')
    .toLowerCase();
}

export function parseIgnoredRoots(raw) {
  const list = Array.isArray(raw && raw.roots)
    ? raw.roots
    : Array.isArray(raw)
      ? raw
      : [];
  const seen = new Set();
  const roots = [];
  list.forEach((item) => {
    const value = String(item || '').trim();
    if (!value) return;
    const key = pathKey(value);
    if (seen.has(key)) return;
    seen.add(key);
    roots.push(value);
  });
  return { roots };
}

export function isIgnoredRootPath(filePath, roots) {
  const target = pathKey(filePath);
  if (!target) return false;
  return (Array.isArray(roots) ? roots : []).some((root) => {
    const value = pathKey(root);
    if (!value) return false;
    if (target === value) return true;
    return target.startsWith(value + '/') || target.startsWith(value + '\\');
  });
}

export default function useMidiIgnoredRoots() {
  const [roots, setRoots] = useState([]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(
      storage('GET', false, MIDI_IGNORED_ROOTS_STORAGE_KEY),
    ).then((raw) => {
      if (cancelled || raw == null) return;
      setRoots(parseIgnoredRoots(raw).roots);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const persist = useCallback((nextRoots) => {
    const parsed = parseIgnoredRoots({ roots: nextRoots }).roots;
    setRoots(parsed);
    storage('ADD', { roots: parsed }, MIDI_IGNORED_ROOTS_STORAGE_KEY);
    return parsed;
  }, []);

  const addRoot = useCallback(
    (folderPath) => {
      const value = String(folderPath || '').trim();
      if (!value) return;
      persist(roots.concat(value));
    },
    [persist, roots],
  );

  const removeRoot = useCallback(
    (folderPath) => {
      const key = pathKey(folderPath);
      persist(roots.filter((item) => pathKey(item) !== key));
    },
    [persist, roots],
  );

  const pickRoot = useCallback(async () => {
    const picked = await electronInvoke('midi:pick-folder');
    if (!picked) return null;
    addRoot(picked);
    return picked;
  }, [addRoot]);

  return {
    roots,
    addRoot,
    removeRoot,
    pickRoot,
  };
}
