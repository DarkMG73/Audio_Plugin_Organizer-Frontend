import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import storage from '../../storage/storage';
import { midiLibraryActions } from '../../store/midiLibrarySlice';
import {
  drainParsePending,
  electronInvoke,
  foldersFromStored,
  MIDI_FOLDERS_STORAGE_KEY,
  nextLocationKey,
} from './midiIpc';

export const MIDI_SCAN_PAUSE_BUTTON_MS = 30_000;

function isScanComplete(scan) {
  if (!scan) return false;
  if (scan.paused) return false;
  if (scan.done === true) return true;
  if (scan.done === false) return false;
  return true;
}

function progressFromScan(scan) {
  if (!scan) return null;
  return {
    currentFolder: scan.currentFolder || '',
    currentFile: scan.currentFile || '',
    foundCount: Number(scan.foundCount) || 0,
    elapsedMs: Number(scan.elapsedMs) || 0,
  };
}

function reviewFromScan(scan) {
  if (!scan) return null;
  return {
    files: Array.isArray(scan.files) ? scan.files : [],
    finishedFolders: Array.isArray(scan.finishedFolders)
      ? scan.finishedFolders
      : [],
    remainingFolders: Array.isArray(scan.remainingFolders)
      ? scan.remainingFolders
      : [],
    partialFolder: scan.partialFolder || '',
    foundCount: Number(scan.foundCount) || 0,
    saved: Boolean(scan.saved),
    added: Number(scan.added) || 0,
    updated: Number(scan.updated) || 0,
    missing: Number(scan.missing) || 0,
  };
}

function persistFolders(folders) {
  storage('ADD', { folders }, MIDI_FOLDERS_STORAGE_KEY);
}

async function applyLibrary(dispatch, scan, gen, scanGenRef) {
  const listed = await electronInvoke('midi:local-list');
  if (scanGenRef && scanGenRef.current !== gen) return;
  const pendingCount =
    (listed && Number(listed.pending)) || Number(scan && scan.pending) || 0;
  dispatch(
    midiLibraryActions.setLibrary({
      items: listed && Array.isArray(listed.items) ? listed.items : [],
      pending: pendingCount,
    }),
  );
  if (pendingCount > 0) {
    drainParsePending((batch) => {
      if (scanGenRef && scanGenRef.current !== gen) return;
      dispatch(midiLibraryActions.mergeParsed(batch));
    });
  }
}

export default function useMidiScan({
  enabled = false,
  ignoredRoots = [],
} = {}) {
  const dispatch = useDispatch();
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [folders, setFolders] = useState({});
  const [showOptions, setShowOptions] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [progress, setProgress] = useState(null);
  const [review, setReview] = useState(null);
  const scanGenRef = useRef(0);
  const pauseRequestedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return undefined;
    let cancelled = false;
    Promise.resolve(storage('GET', false, MIDI_FOLDERS_STORAGE_KEY)).then(
      (raw) => {
        if (cancelled) return;
        const stored = foldersFromStored(raw);
        if (Object.keys(stored).length > 0) setFolders(stored);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const replaceFolders = useCallback((next) => {
    setFolders(next);
    persistFolders(next);
  }, []);

  const finishScan = useCallback(
    async (gen, scan) => {
      if (scanGenRef.current !== gen) return;
      setLastScan(scan);
      setProgress(null);
      setReview(null);
      await applyLibrary(dispatch, scan, gen, scanGenRef);
      if (scanGenRef.current !== gen) return;
      setStatus('ready');
    },
    [dispatch],
  );

  const pumpScan = useCallback(
    async (gen, initialScan) => {
      let scan = initialScan;
      while (scanGenRef.current === gen) {
        setProgress(progressFromScan(scan));
        if (pauseRequestedRef.current) {
          scan = await electronInvoke('midi:scan-pause');
          if (scanGenRef.current !== gen) return;
          if (!scan) {
            setStatus('error');
            setErrorMessage('Scan failed.');
            return;
          }
          if (isScanComplete(scan)) {
            await finishScan(gen, scan);
            return;
          }
          setReview(reviewFromScan(scan));
          setStatus('paused');
          return;
        }
        if (isScanComplete(scan)) {
          await finishScan(gen, scan);
          return;
        }
        scan = await electronInvoke('midi:scan-tick');
        if (scanGenRef.current !== gen) return;
        if (!scan) {
          setStatus('error');
          setErrorMessage('Scan failed.');
          return;
        }
      }
    },
    [finishScan],
  );

  const runScan = useCallback(
    async ({ useDefaults = true } = {}) => {
      const gen = scanGenRef.current + 1;
      scanGenRef.current = gen;
      pauseRequestedRef.current = false;
      setStatus('scanning');
      setErrorMessage('');
      setProgress(null);
      setReview(null);
      try {
        let pathsObj = { ...folders };
        if (useDefaults) {
          const result = await electronInvoke('midi:default-folders');
          const existing = ((result && result.folders) || []).filter(
            (folder) => folder && folder.exists && folder.path,
          );
          if (existing.length > 0) {
            const defaults = {};
            existing.forEach((folder, index) => {
              defaults['location-' + (index + 1)] = folder.path;
            });
            Object.values(pathsObj).forEach((pathValue) => {
              if (!Object.values(defaults).includes(pathValue)) {
                defaults[nextLocationKey(defaults)] = pathValue;
              }
            });
            pathsObj = defaults;
            replaceFolders(pathsObj);
          } else if (Object.keys(pathsObj).length === 0) {
            setStatus('error');
            setErrorMessage(
              'No Music, Documents, or Desktop folder was found. Add a folder under Scan options.',
            );
            return;
          }
        }

        const folderList = Object.values(pathsObj).filter(
          (value) => typeof value === 'string' && value.trim(),
        );
        if (!useDefaults && folderList.length === 0) {
          setStatus('error');
          setErrorMessage('Add a MIDI folder first.');
          return;
        }

        const scan = await electronInvoke('midi:scan-folder', {
          folders: folderList,
          useDefaults,
          ignoredRoots: Array.isArray(ignoredRoots) ? ignoredRoots : [],
        });
        if (scanGenRef.current !== gen) return;
        if (!scan) {
          setStatus('error');
          setErrorMessage('Scan failed.');
          return;
        }
        await pumpScan(gen, scan);
      } catch (err) {
        if (scanGenRef.current !== gen) return;
        setStatus('error');
        setErrorMessage((err && err.message) || 'Scan failed.');
      }
    },
    [folders, ignoredRoots, pumpScan, replaceFolders],
  );

  const pauseScan = useCallback(async () => {
    pauseRequestedRef.current = true;
    const gen = scanGenRef.current;
    try {
      const scan = await electronInvoke('midi:scan-pause');
      if (scanGenRef.current !== gen) return;
      if (!scan) {
        setStatus('error');
        setErrorMessage('Scan failed.');
        return;
      }
      if (isScanComplete(scan)) {
        await finishScan(gen, scan);
        return;
      }
      setReview(reviewFromScan(scan));
      setStatus('paused');
    } catch (err) {
      if (scanGenRef.current !== gen) return;
      setStatus('error');
      setErrorMessage((err && err.message) || 'Scan failed.');
    }
  }, [finishScan]);

  const continueScan = useCallback(async () => {
    const gen = scanGenRef.current;
    pauseRequestedRef.current = false;
    setStatus('scanning');
    setReview(null);
    setErrorMessage('');
    try {
      const scan = await electronInvoke('midi:scan-continue');
      if (scanGenRef.current !== gen) return;
      if (!scan) {
        setStatus('error');
        setErrorMessage('Scan failed.');
        return;
      }
      await pumpScan(gen, scan);
    } catch (err) {
      if (scanGenRef.current !== gen) return;
      setStatus('error');
      setErrorMessage((err && err.message) || 'Scan failed.');
    }
  }, [pumpScan]);

  const saveScan = useCallback(async () => {
    const gen = scanGenRef.current;
    try {
      const scan = await electronInvoke('midi:scan-save');
      if (scanGenRef.current !== gen) return;
      if (!scan) {
        setStatus('error');
        setErrorMessage('Scan failed.');
        return;
      }
      if (isScanComplete(scan)) {
        await finishScan(gen, scan);
        return;
      }
      setStatus('paused');
      setReview(reviewFromScan(scan));
      setLastScan(scan);
      await applyLibrary(dispatch, scan, gen, scanGenRef);
    } catch (err) {
      if (scanGenRef.current !== gen) return;
      setStatus('error');
      setErrorMessage((err && err.message) || 'Scan failed.');
    }
  }, [dispatch, finishScan]);

  const addFolder = async () => {
    const picked = await electronInvoke('midi:pick-folder');
    if (!picked) return null;
    let next = folders;
    setFolders((prev) => {
      next = { ...prev, [nextLocationKey(prev)]: picked };
      persistFolders(next);
      return next;
    });
    setShowOptions(true);
    return picked;
  };

  const browseFolder = async (key) => {
    const picked = await electronInvoke('midi:pick-folder');
    if (!picked) return;
    setFolders((prev) => {
      const next = { ...prev, [key]: picked };
      persistFolders(next);
      return next;
    });
  };

  const removeFolder = (key) => {
    setFolders((prev) => {
      const next = { ...prev };
      delete next[key];
      persistFolders(next);
      return next;
    });
  };

  return {
    status,
    errorMessage,
    folders,
    showOptions,
    setShowOptions,
    lastScan,
    progress,
    review,
    addFolder,
    browseFolder,
    removeFolder,
    runScan,
    pauseScan,
    continueScan,
    saveScan,
  };
}
