import { useCallback, useState } from 'react';

export const PICKER_LAYOUTS = [
  { id: 'cards', label: 'Cards' },
  { id: 'list', label: 'List' },
];

export const DEFAULT_PICKER_LAYOUT = 'list';
export const PICKER_LAYOUT_STORAGE_KEY = 'apo.addSheet.pickerLayout';

export function normalizePickerLayout(value) {
  return value === 'cards' ? 'cards' : 'list';
}

export function readPickerLayout() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_PICKER_LAYOUT;
    }
    return normalizePickerLayout(
      window.localStorage.getItem(PICKER_LAYOUT_STORAGE_KEY),
    );
  } catch (err) {
    return DEFAULT_PICKER_LAYOUT;
  }
}

export function writePickerLayout(value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      PICKER_LAYOUT_STORAGE_KEY,
      normalizePickerLayout(value),
    );
  } catch (err) {
    // Private mode / quota should not break the sheet.
  }
}

export function usePickerLayout() {
  const [layout, setLayoutState] = useState(readPickerLayout);
  const setLayout = useCallback((next) => {
    setLayoutState((prev) => {
      const value = normalizePickerLayout(
        typeof next === 'function' ? next(prev) : next,
      );
      writePickerLayout(value);
      return value;
    });
  }, []);
  return [layout, setLayout];
}

export function scanRowAsTool(row) {
  const match = (row && (row.catalogMatch || row.libraryMatch)) || {};
  const hit = (row && row.hit) || {};
  return {
    ...match,
    name: hit.name || match.name || 'Untitled',
    company: hit.company || match.company || '',
    photoURL: hit.iconDataUrl || match.photoURL || '',
  };
}
