export const SYSTEM_PACK_FOLDER_LABELS = [
  'Users',
  'User',
  'home',
  'private',
  'var',
  'tmp',
  'temp',
  'Volumes',
  'Music',
  'Documents',
  'Desktop',
  'Downloads',
  'Pictures',
  'Movies',
  'Library',
  'Public',
  'Applications',
  'System',
  'Network',
  'Macintosh HD',
  'iCloud Drive',
  'Mobile Documents',
  'com~apple~CloudDocs',
  'Dropbox',
  'Google Drive',
  'OneDrive',
  'Media.localized',
  'iTunes Media',
  'iTunes Media.localized',
  'Automatically Add to Music.localized',
  'Automatically Add to iTunes.localized',
];

const SYSTEM_PACK_FOLDERS = new Set(
  SYSTEM_PACK_FOLDER_LABELS.map((name) => name.toLowerCase()),
);

export function normalizePackName(name) {
  return String(name || '')
    .toLowerCase()
    .trim();
}

export function isKnownSystemPackFolder(name) {
  return SYSTEM_PACK_FOLDERS.has(normalizePackName(name));
}

export function parsePackIgnoreRules(raw) {
  const extra = [];
  const allowed = [];
  const extraSeen = new Set();
  const allowedSeen = new Set();
  const extraSource = raw && Array.isArray(raw.extra) ? raw.extra : [];
  const allowedSource = raw && Array.isArray(raw.allowed) ? raw.allowed : [];
  extraSource.forEach((name) => {
    const trimmed = String(name || '').trim();
    const key = normalizePackName(trimmed);
    if (!key || extraSeen.has(key) || SYSTEM_PACK_FOLDERS.has(key)) return;
    extraSeen.add(key);
    extra.push(trimmed);
  });
  allowedSource.forEach((name) => {
    const trimmed = String(name || '').trim();
    const key = normalizePackName(trimmed);
    if (!key || allowedSeen.has(key) || !SYSTEM_PACK_FOLDERS.has(key)) return;
    allowedSeen.add(key);
    allowed.push(trimmed);
  });
  return { extra, allowed };
}

function extraSet(rules) {
  return new Set(
    ((rules && rules.extra) || []).map((name) => normalizePackName(name)),
  );
}

function allowedSet(rules) {
  return new Set(
    ((rules && rules.allowed) || []).map((name) => normalizePackName(name)),
  );
}

export function isStructuralPackSkip(name, previousName) {
  const lower = normalizePackName(name);
  if (!lower || lower === '.' || lower === '..') return true;
  if (lower.startsWith('.')) return true;
  if (/^[a-z]:$/.test(lower)) return true;
  const prev = normalizePackName(previousName);
  if (prev === 'users' || prev === 'home') return true;
  return false;
}

export function isIgnoredPackFolder(name, previousName, rules) {
  if (isStructuralPackSkip(name, previousName)) return true;
  const lower = normalizePackName(name);
  if (SYSTEM_PACK_FOLDERS.has(lower)) return !allowedSet(rules).has(lower);
  return extraSet(rules).has(lower);
}

export function isSystemPackFolder(name, previousName) {
  return isIgnoredPackFolder(name, previousName);
}

export function packsFromFilePath(filePath, rules) {
  const parts = String(filePath || '')
    .replace(/[/\\]+$/, '')
    .split(/[/\\]/)
    .filter(Boolean);
  if (parts.length < 2) return [];
  parts.pop();
  const packs = [];
  parts.forEach((part, index) => {
    if (isIgnoredPackFolder(part, parts[index - 1], rules)) return;
    packs.push(part);
  });
  return packs;
}

export function packsOfMidiRow(row, readField, rules) {
  const fromPath = packsFromFilePath(row && row.path, rules);
  const pack = readField ? readField(row, 'pack') : row && row.pack;
  if (
    pack &&
    !isIgnoredPackFolder(pack, '', rules) &&
    !fromPath.some(
      (item) => item.toLowerCase() === String(pack).toLowerCase(),
    )
  ) {
    fromPath.push(String(pack));
  }
  return fromPath;
}

export function libraryPackFolderNames(items, rules) {
  const seen = new Map();
  (Array.isArray(items) ? items : []).forEach((row) => {
    packsFromFilePath(row && row.path, {
      extra: [],
      allowed: rules && rules.allowed,
    }).forEach((pack) => {
      const key = normalizePackName(pack);
      if (!key || seen.has(key) || SYSTEM_PACK_FOLDERS.has(key)) return;
      seen.set(key, pack);
    });
  });
  return Array.from(seen.values()).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  );
}

export function customIgnoredPackNames(rules, libraryNames) {
  const libraryKeys = new Set(
    (libraryNames || []).map((name) => normalizePackName(name)),
  );
  return ((rules && rules.extra) || []).filter(
    (name) => !libraryKeys.has(normalizePackName(name)),
  );
}
