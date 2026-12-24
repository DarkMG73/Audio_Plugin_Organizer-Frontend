import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import {
  getData,
  getLocalPluginData,
  listPluginsFromResponse,
  saveManyPlugins,
  UpdateManyAudioPlugins,
} from '../storage/audioToolsDB';
import { updateIgnoredPlugins, updateUserPluginPaths } from '../storage/userDB';
import { mergeScanSighting } from './pluginIdentity';
import {
  classifyScanHits,
  prepareScanHits,
  toolsMapFromList,
} from './scanHits';
import GatherToolData from './GatherToolData';
import useRunGatherToolData from './useRunGatherToolData';
import {
  pluginForLibrarySave,
  scanRowAsTool,
} from '../Components/AddPlugins/pickerLayout';

const electronInvoke = (channel, payload) => {
  if (window.electron && window.electron.ipcRenderer && window.electron.ipcRenderer.invoke) {
    if (payload === undefined) return window.electron.ipcRenderer.invoke(channel);
    return window.electron.ipcRenderer.invoke(channel, payload);
  }
  return Promise.resolve(null);
};

const foldersFromUser = (user) => {
  const raw = user && user.pluginPaths && typeof user.pluginPaths === 'object'
    ? user.pluginPaths
    : {};
  const next = {};
  Object.keys(raw).forEach((key) => {
    const value = raw[key];
    if (typeof value === 'string' && value.trim()) next[key] = value;
  });
  return next;
};

const nextLocationKey = (pathsObj) => {
  let index = Object.keys(pathsObj || {}).length + 1;
  let key = 'location-' + index;
  while (pathsObj && Object.hasOwn(pathsObj, key)) {
    index += 1;
    key = 'location-' + index;
  }
  return key;
};

function summaryFromRows(next) {
  const addable = next.filter(
    (row) => row.status !== 'inLibrary' && !row.ignored,
  );
  return {
    newCount: addable.length,
    inLibraryCount: next.filter((row) => row.status === 'inLibrary').length,
    inCatalogCount: addable.filter((row) => row.status === 'inCatalog').length,
    unmatchedCount: addable.filter((row) => row.status === 'new').length,
    ignoredCount: next.filter((row) => row.ignored).length,
  };
}

export default function usePluginScan({ enabled = false, autoScan = false } = {}) {
  const user = useSelector((state) => state.auth.user);
  const allTools = useSelector((state) => state.toolsData.allTools);
  const runGatherToolData = useRunGatherToolData();
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [wavesDetected, setWavesDetected] = useState(false);
  const [hideInstalled, setHideInstalled] = useState(true);
  const [hideIgnored, setHideIgnored] = useState(true);
  const [ignoredNames, setIgnoredNames] = useState(
    () => (user && Array.isArray(user.ignoredPlugins) && user.ignoredPlugins) || [],
  );
  const [selectedIds, setSelectedIds] = useState([]);
  const [query, setQuery] = useState('');
  const [folders, setFolders] = useState(() => foldersFromUser(user));
  const [showOptions, setShowOptions] = useState(false);
  const [foldersDirty, setFoldersDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const autoRanRef = useRef(false);
  const scanGenRef = useRef(0);

  useEffect(() => {
    setFolders(foldersFromUser(user));
    setFoldersDirty(false);
  }, [user]);

  useEffect(() => {
    if (!enabled) autoRanRef.current = false;
  }, [enabled]);

  const runScan = useCallback(
    async ({ useDefaults = true } = {}) => {
      if (!user) return;
      const gen = scanGenRef.current + 1;
      scanGenRef.current = gen;
      setStatus('scanning');
      setErrorMessage('');
      try {
        let pathsObj = { ...folders };
        if (useDefaults) {
          const result = await electronInvoke('plugins:default-folders');
          const existing = ((result && result.folders) || []).filter(
            (folder) => folder && folder.exists && folder.path,
          );
          if (existing.length > 0) {
            const defaults = {};
            existing.forEach((folder, index) => {
              defaults['location-' + (index + 1)] = folder.path;
            });
            const extras = Object.values(pathsObj).filter(
              (path) => !Object.values(defaults).includes(path),
            );
            extras.forEach((path) => {
              defaults[nextLocationKey(defaults)] = path;
            });
            pathsObj = defaults;
            setFolders(pathsObj);
            try {
              await updateUserPluginPaths(user, pathsObj);
              setFoldersDirty(false);
            } catch (saveErr) {
              console.log('ERROR: ' + saveErr);
            }
          } else if (Object.keys(pathsObj).length === 0) {
            setStatus('error');
            setErrorMessage(
              'No standard plugin folders were found. Add a folder under Scan options.',
            );
            return;
          }
        }

        const [scan, masterRaw] = await Promise.all([
          getLocalPluginData(user, pathsObj, { useDefaults }),
          getData(null).catch(() => ({ audioPlugins: [] })),
        ]);

        if (scanGenRef.current !== gen) return;

        if (!scan || typeof scan === 'string') {
          setStatus('error');
          setErrorMessage(
            typeof scan === 'string' ? scan : 'Scan failed.',
          );
          return;
        }

        const prepared = prepareScanHits(scan.plugins || []);
        const masterTools = toolsMapFromList(
          listPluginsFromResponse(masterRaw),
        );
        const ignored =
          ignoredNames.length > 0
            ? ignoredNames
            : (user && user.ignoredPlugins) || [];
        const classified = classifyScanHits({
          hits: prepared.hits,
          libraryTools: allTools,
          masterTools,
          ignoredPlugins: ignored,
        });

        const sightings = classified.rows
          .map((row) =>
            row.libraryMatch
              ? mergeScanSighting(row.libraryMatch, row.hit)
              : null,
          )
          .filter(Boolean);
        if (sightings.length > 0) {
          Promise.resolve(UpdateManyAudioPlugins(sightings, user)).catch(
            (err) => {
              console.log('scan sighting update err->', err);
            },
          );
        }

        setRows(classified.rows);
        setSummary(classified.summary);
        setWavesDetected(prepared.wavesDetected);
        setSelectedIds([]);
        setStatus('ready');
      } catch (err) {
        if (scanGenRef.current !== gen) return;
        console.log('err->', err);
        setStatus('error');
        setErrorMessage((err && err.message) || 'Scan failed.');
      }
    },
    [allTools, folders, ignoredNames, user],
  );

  useEffect(() => {
    if (!enabled || !autoScan || !user) return;
    if (autoRanRef.current) return;
    autoRanRef.current = true;
    runScan({ useDefaults: true });
  }, [autoScan, enabled, runScan, user]);

  const visibleRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (hideInstalled && row.status === 'inLibrary') return false;
      if (hideIgnored && row.ignored) return false;
      if (!needle) return true;
      const hay = [
        row.hit && row.hit.name,
        row.hit && row.hit.company,
        row.formatLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [hideIgnored, hideInstalled, query, rows]);

  const toggleSelected = (id) => {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : current.concat(id),
    );
  };

  const selectVisibleNew = () => {
    setSelectedIds(
      visibleRows
        .filter((row) => row.status !== 'inLibrary')
        .map((row) => row.id),
    );
  };

  const clearSelected = () => setSelectedIds([]);

  const selectedIdsRef = useRef(selectedIds);
  const rowsRef = useRef(rows);
  selectedIdsRef.current = selectedIds;
  rowsRef.current = rows;

  const addSelected = useCallback(() => {
    if (!user) return;
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;
    const selectedSet = new Set(ids);
    const chosen = rowsRef.current.filter(
      (row) =>
        selectedSet.has(row.id) &&
        row.status !== 'inLibrary' &&
        !row.ignored,
    );
    const payload = chosen.map((row) =>
      pluginForLibrarySave(scanRowAsTool(row)),
    );
    if (payload.length === 0) return;
    setSaving(true);
    setMessage('');
    Promise.resolve(saveManyPlugins({ user, theData: payload }))
      .then((res) => {
        if (res && res.status && res.status < 300) {
          const added = new Set(chosen.map((row) => row.id));
          setRows((current) => {
            const next = current.map((row) =>
              added.has(row.id) ? { ...row, status: 'inLibrary' } : row,
            );
            setSummary(summaryFromRows(next));
            return next;
          });
          setSelectedIds([]);
          setMessage(
            'Added ' + payload.length + ' to My library.',
          );
          runGatherToolData(user, () => {}, GatherToolData);
          return;
        }
        setMessage('Could not add those plugins. Try again.');
      })
      .catch(() => {
        setMessage('Could not add those plugins. Try again.');
      })
      .finally(() => setSaving(false));
  }, [runGatherToolData, user]);

  const persistIgnored = (nextNames) => {
    const names = [...new Set((nextNames || []).map((name) => String(name)))];
    setIgnoredNames(names);
    setRows((current) => {
      const next = current.map((row) => {
        const hitName = row.hit && row.hit.name ? String(row.hit.name) : '';
        return { ...row, ignored: Boolean(hitName && names.includes(hitName)) };
      });
      setSummary(summaryFromRows(next));
      return next;
    });
    if (user) {
      Promise.resolve(updateIgnoredPlugins(user, names)).catch((err) => {
        console.log('ERROR: ' + err);
      });
    }
  };

  const ignoreRow = (row) => {
    const name = row && row.hit && row.hit.name ? String(row.hit.name) : '';
    if (!name) return;
    persistIgnored(ignoredNames.concat(name));
    if (row.id) {
      setSelectedIds((current) => current.filter((id) => id !== row.id));
    }
  };

  const unignoreRow = (row) => {
    const name = row && row.hit && row.hit.name ? String(row.hit.name) : '';
    if (!name) return;
    persistIgnored(ignoredNames.filter((item) => item !== name));
  };

  const addFolder = async () => {
    const picked = await electronInvoke('plugins:pick-folder');
    if (!picked) return;
    setFolders((prev) => ({ ...prev, [nextLocationKey(prev)]: picked }));
    setFoldersDirty(true);
  };

  const browseFolder = async (key) => {
    const picked = await electronInvoke('plugins:pick-folder');
    if (!picked) return;
    setFolders((prev) => ({ ...prev, [key]: picked }));
    setFoldersDirty(true);
  };

  const removeFolder = (key) => {
    setFolders((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    setFoldersDirty(true);
  };

  const saveFolders = async () => {
    if (!user) return;
    await updateUserPluginPaths(user, folders);
    setFoldersDirty(false);
  };

  return {
    status,
    errorMessage,
    rows,
    visibleRows,
    summary,
    wavesDetected,
    hideInstalled,
    setHideInstalled,
    hideIgnored,
    setHideIgnored,
    ignoreRow,
    unignoreRow,
    selectedIds,
    toggleSelected,
    selectVisibleNew,
    clearSelected,
    addSelected,
    saving,
    message,
    query,
    setQuery,
    folders,
    showOptions,
    setShowOptions,
    foldersDirty,
    addFolder,
    browseFolder,
    removeFolder,
    saveFolders,
    runScan,
  };
}
