import { useCallback, useState } from 'react';

export const PICKER_LAYOUTS = [
  { id: 'cards', label: 'Cards' },
  { id: 'list', label: 'List' },
];

export const DEFAULT_THIS_MAC_LAYOUT = 'list';
export const DEFAULT_CATALOG_LAYOUT = 'cards';
export const THIS_MAC_LAYOUT_STORAGE_KEY = 'apo.addSheet.thisMacLayout';
export const CATALOG_LAYOUT_STORAGE_KEY = 'apo.addSheet.catalogLayout';

export function normalizePickerLayout(value, defaultLayout = 'list') {
  if (value === 'cards' || value === 'list') return value;
  return defaultLayout === 'cards' ? 'cards' : 'list';
}

export function readPickerLayout(storageKey, defaultLayout = 'list') {
  const fallback = normalizePickerLayout(defaultLayout, defaultLayout);
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    return normalizePickerLayout(
      window.localStorage.getItem(storageKey),
      fallback,
    );
  } catch (err) {
    return fallback;
  }
}

export function writePickerLayout(storageKey, value, defaultLayout = 'list') {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      storageKey,
      normalizePickerLayout(value, defaultLayout),
    );
  } catch (err) {
    // Private mode / quota should not break the sheet.
  }
}

export function usePickerLayout(storageKey, defaultLayout = 'list') {
  const [layout, setLayoutState] = useState(() =>
    readPickerLayout(storageKey, defaultLayout),
  );
  const setLayout = useCallback(
    (next) => {
      setLayoutState((prev) => {
        const value = normalizePickerLayout(
          typeof next === 'function' ? next(prev) : next,
          defaultLayout,
        );
        writePickerLayout(storageKey, value, defaultLayout);
        return value;
      });
    },
    [storageKey, defaultLayout],
  );
  return [layout, setLayout];
}

export function pluginForLibrarySave(tool) {
  const copy = { ...(tool || {}) };
  delete copy.status;
  if (copy._id) {
    copy.masterLibraryID = copy.masterLibraryID || String(copy._id);
    delete copy._id;
  }
  delete copy.dbID;
  delete copy.userId;
  delete copy.library;
  return copy;
}

export function scanRowAsTool(row) {
  const match = (row && (row.catalogMatch || row.libraryMatch)) || {};
  const hit = (row && row.hit) || {};
  return {
    ...match,
    name: hit.name || match.name || 'Untitled',
    company: hit.company || match.company || '',
    photoURL: hit.iconDataUrl || match.photoURL || '',
    status: '',
  };
}
