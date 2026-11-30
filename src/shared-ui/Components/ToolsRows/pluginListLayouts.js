export const LAYOUTS = [
  { id: 'essentials', label: 'Essentials', kind: 'grid' },
  { id: 'full', label: 'Full', kind: 'grid' },
  { id: 'list', label: 'List', kind: 'list' },
  { id: 'compact', label: 'Compact', kind: 'list' },
];

const LAYOUT_IDS = new Set(LAYOUTS.map((layout) => layout.id));

const ALIASES = {
  grid: 'essentials',
  lines: 'list',
  streamlined: 'list',
  minimal: 'compact',
};

export const DEFAULT_LAYOUT = 'essentials';

export function normalizeDisplayFormat(format) {
  if (LAYOUT_IDS.has(format)) return format;
  if (format && ALIASES[format]) return ALIASES[format];
  return DEFAULT_LAYOUT;
}

export function isGridLayout(format) {
  const id = normalizeDisplayFormat(format);
  return id === 'essentials' || id === 'full';
}

export function asItemList(value) {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined && item !== null && item !== '')
      .map((item) => String(item));
  }
  if (typeof value === 'boolean') return [value ? 'true' : 'false'];
  return [String(value)];
}
