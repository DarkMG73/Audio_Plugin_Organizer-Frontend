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

function isSpacerOrBlank(item) {
  const text = String(item).trim();
  if (!text) return true;
  if (text === '—' || text === '-' || text === '/') return true;
  const compact = text.replace(/\s+/g, '');
  return compact.toUpperCase().startsWith('SPACER');
}

export function asItemList(value) {
  if (value === undefined || value === null || value === '') return [];
  const source = Array.isArray(value) ? value : [value];
  return source
    .flatMap((item) => (Array.isArray(item) ? item : [item]))
    .filter((item) => item !== undefined && item !== null)
    .map((item) => (typeof item === 'boolean' ? (item ? 'true' : 'false') : String(item).trim()))
    .filter((item) => item && !isSpacerOrBlank(item));
}
