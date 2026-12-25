import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import storage from '../../storage/storage';
import { midiLibraryActions } from '../../store/midiLibrarySlice';
import { appConfirm } from '../../UI/Dialog/appDialog';
import {
  drainParsePending,
  electronInvoke,
  foldersFromStored,
  MIDI_FOLDERS_STORAGE_KEY,
  nextLocationKey,
} from './midiIpc';

function isScanComplete(scan) {
  if (!scan) return false;
  if (scan.awaitingContinue) return false;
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

function continuePromptMessage(foundCount) {
  const found = Number(foundCount) || 0;
  const noun = found === 1 ? 'MIDI file' : 'MIDI files';
  return (
    'The scan has been running for 1 minute and found ' +
    found +
    ' ' +
    noun +
    '. Continue scanning?'
  );
}

function persistFolders(folders) {
  storage('ADD', { folders }, MIDI_FOLDERS_STORAGE_KEY);
}

export default function useMidiScan({ enabled = false } = {}) {
  const dispatch = useDispatch();
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [folders, setFolders] = useState({});
  const [showOptions, setShowOptions] = useState(false);
  const [lastScan, setLastScan] = useState(null);
  const [progress, setProgress] = useState(null);
  const scanGenRef = useRef(0);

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

  const runScan = useCallback(
    async ({ useDefaults = true } = {}) => {
      const gen = scanGenRef.current + 1;
      scanGenRef.current = gen;
      setStatus('scanning');
      setErrorMessage('');
      setProgress(null);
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

        let scan = await electronInvoke('midi:scan-folder', {
          folders: folderList,
          useDefaults,
        });
        if (scanGenRef.current !== gen) return;
        if (!scan) {
          setStatus('error');
          setErrorMessage('Scan failed.');
          return;
        }

        while (scanGenRef.current === gen) {
          setProgress(progressFromScan(scan));
          if (scan.awaitingContinue) {
            const confirm = await appConfirm(continuePromptMessage(scan.foundCount));
            if (scanGenRef.current !== gen) return;
            if (!confirm || confirm.canceled) {
              scan = await electronInvoke('midi:scan-stop');
            } else {
              scan = await electronInvoke('midi:scan-continue');
            }
            if (scanGenRef.current !== gen) return;
            if (!scan) {
              setStatus('error');
              setErrorMessage('Scan failed.');
              return;
            }
            continue;
          }

          if (isScanComplete(scan)) break;

          scan = await electronInvoke('midi:scan-tick');
          if (scanGenRef.current !== gen) return;
          if (!scan) {
            setStatus('error');
            setErrorMessage('Scan failed.');
            return;
          }
        }
        if (scanGenRef.current !== gen) return;

        setLastScan(scan);
        setProgress(null);
        const listed = await electronInvoke('midi:local-list');
        if (scanGenRef.current !== gen) return;
        const pendingCount =
          (listed && Number(listed.pending)) || Number(scan.pending) || 0;
        dispatch(
          midiLibraryActions.setLibrary({
            items: listed && Array.isArray(listed.items) ? listed.items : [],
            pending: pendingCount,
          }),
        );

        if (pendingCount > 0) {
          drainParsePending((batch) => {
            if (scanGenRef.current !== gen) return;
            dispatch(midiLibraryActions.mergeParsed(batch));
          });
        }

        setStatus('ready');
      } catch (err) {
        if (scanGenRef.current !== gen) return;
        setStatus('error');
        setErrorMessage((err && err.message) || 'Scan failed.');
      }
    },
    [dispatch, folders, replaceFolders],
  );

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
    addFolder,
    browseFolder,
    removeFolder,
    runScan,
  };
}
