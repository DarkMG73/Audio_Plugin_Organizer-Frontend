export const MIDI_FOLDERS_STORAGE_KEY = 'apo-midi-folders';

export function electronInvoke(channel, payload) {
  if (typeof window === 'undefined') return Promise.resolve(null);
  if (window.midiBridge && typeof window.midiBridge.invoke === 'function') {
    if (payload === undefined) return window.midiBridge.invoke(channel);
    return window.midiBridge.invoke(channel, payload);
  }
  if (
    window.electron &&
    window.electron.ipcRenderer &&
    window.electron.ipcRenderer.invoke
  ) {
    if (payload === undefined) {
      return window.electron.ipcRenderer.invoke(channel);
    }
    return window.electron.ipcRenderer.invoke(channel, payload);
  }
  return Promise.resolve(null);
}

export function foldersFromStored(raw) {
  const source =
    raw && raw.folders && typeof raw.folders === 'object' ? raw.folders : raw;
  if (!source || typeof source !== 'object' || Array.isArray(source)) return {};
  const next = {};
  Object.keys(source).forEach((key) => {
    const value = source[key];
    if (typeof value === 'string' && value.trim()) next[key] = value;
  });
  return next;
}

export function nextLocationKey(pathsObj) {
  let index = Object.keys(pathsObj || {}).length + 1;
  let key = 'location-' + index;
  while (pathsObj && Object.prototype.hasOwnProperty.call(pathsObj, key)) {
    index += 1;
    key = 'location-' + index;
  }
  return key;
}

let parseLoop = Promise.resolve();

export function showMidiInFolder(id) {
  return electronInvoke('midi:show-in-folder', { id });
}

export function openMidiPath(id) {
  return electronInvoke('midi:open-path', { id });
}

export const MIDI_DRAG_CAP = 50;

export function dragIdsForRow(rowId, selectedIds) {
  const key = String(rowId || '').trim();
  if (!key) return [];
  const selected = selectedIds instanceof Set ? selectedIds : new Set();
  if (!selected.has(key)) return [key];
  const ids = [];
  selected.forEach((id) => {
    const next = String(id || '').trim();
    if (next && ids.indexOf(next) === -1) ids.push(next);
  });
  return ids.slice(0, MIDI_DRAG_CAP);
}

export function startMidiDrag(idOrIds) {
  if (Array.isArray(idOrIds)) {
    const ids = [];
    idOrIds.forEach((id) => {
      const next = String(id || '').trim();
      if (next && ids.indexOf(next) === -1) ids.push(next);
    });
    return electronInvoke('midi:start-drag', {
      ids: ids.slice(0, MIDI_DRAG_CAP),
    });
  }
  return electronInvoke('midi:start-drag', { id: idOrIds });
}

export function previewMidi(id) {
  return electronInvoke('midi:preview', { id });
}

export function copyMidiToFolder(ids, songName) {
  return electronInvoke('midi:copy-to-folder', { ids, songName });
}

export function exportMidiBackup() {
  return electronInvoke('midi:backup-export');
}

export function importMidiBackup() {
  return electronInvoke('midi:backup-import');
}

export function removeMissingMidiFiles() {
  return electronInvoke('midi:local-delete', { allMissing: true });
}

export async function copyMidiPath(pathValue) {
  const text = String(pathValue || '');
  if (!text) return false;
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

export function drainParsePending(onBatch) {
  parseLoop = parseLoop.catch(() => {}).then(async () => {
    let guard = 0;
    while (guard < 10000) {
      guard += 1;
      const result = await electronInvoke('midi:parse-pending');
      if (!result || result.ok === false) break;
      if (onBatch) onBatch(result);
      const pending = Number(result.pending) || 0;
      const parsed = Number(result.parsed) || 0;
      if (pending <= 0 || parsed <= 0) break;
    }
  });
  return parseLoop;
}
