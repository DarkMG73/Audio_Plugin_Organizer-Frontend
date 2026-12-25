import {
  MIDI_QUALITY_OPTIONS,
  midiQualityLabel,
  midiRoleLabel,
} from '../../data/midiOptions';

const KEY_ORDER = [
  'C',
  'C#',
  'Db',
  'D',
  'D#',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'G#',
  'Ab',
  'A',
  'A#',
  'Bb',
  'B',
];

const QUALITY_ORDER = MIDI_QUALITY_OPTIONS.map((item) => item.value);

export function effectiveMidiField(row, key) {
  if (!row) return undefined;
  const overrides =
    row.overrides && typeof row.overrides === 'object' ? row.overrides : {};
  if (
    Object.prototype.hasOwnProperty.call(overrides, key) &&
    overrides[key] != null &&
    overrides[key] !== ''
  ) {
    return overrides[key];
  }
  return row[key];
}

export function compactText(value) {
  if (value == null) return '';
  return String(value)
    .toLowerCase()
    .replace(/[~|/_\-.'()[\]]/g, '')
    .replace(/\s+/g, '');
}

export function normalizeText(value) {
  if (value == null) return '';
  return String(value)
    .toLowerCase()
    .replace(/[~|/_\-.'()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function fileNameOf(row) {
  if (row && row.fileName) return String(row.fileName);
  const pathValue = String((row && row.path) || '');
  const parts = pathValue.split(/[/\\]/);
  return parts[parts.length - 1] || '';
}

function usagesOf(row) {
  return Array.isArray(row && row.usages) ? row.usages : [];
}

function songNamesOf(row) {
  return usagesOf(row)
    .map((usage) => (usage && usage.songName ? String(usage.songName) : ''))
    .filter(Boolean);
}

function usageKindsOf(row) {
  const kinds = new Set();
  usagesOf(row).forEach((usage) => {
    if (usage && usage.kind) kinds.add(String(usage.kind));
  });
  return kinds;
}

export function barBucket(barCount) {
  const numeric = Number(barCount);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  if (numeric >= 32) return '32+';
  const options = [1, 2, 4, 8, 16];
  let best = options[0];
  options.forEach((option) => {
    if (Math.abs(numeric - option) < Math.abs(numeric - best)) best = option;
  });
  return String(best);
}

export function bpmBucket(bpm) {
  const numeric = Number(bpm);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const start = Math.floor(numeric / 10) * 10;
  return `${start}–${start + 9}`;
}

function searchHaystack(row) {
  const instruments = effectiveMidiField(row, 'instruments');
  const tags = row && Array.isArray(row.tags) ? row.tags : [];
  return normalizeText(
    [
      effectiveMidiField(row, 'name'),
      effectiveMidiField(row, 'pack'),
      effectiveMidiField(row, 'folder'),
      row && row.notes,
      effectiveMidiField(row, 'style'),
      fileNameOf(row),
      row && row.path,
      ...(Array.isArray(instruments) ? instruments : [instruments]),
      ...tags,
      ...songNamesOf(row),
    ]
      .filter(Boolean)
      .join(' '),
  );
}

export function matchesMidiSearch(row, searchQuery) {
  const query = String(searchQuery || '').trim();
  if (!query) return true;
  const haystack = searchHaystack(row);
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}

function valuesMatch(rowValue, chosenValue) {
  if (Array.isArray(rowValue)) {
    const chosenCompact = compactText(chosenValue);
    return rowValue.some((item) => compactText(item) === chosenCompact);
  }
  if (rowValue == null || rowValue === '') return false;
  return compactText(rowValue) === compactText(chosenValue);
}

function matchesUsage(row, chosenValues) {
  const kinds = usageKindsOf(row);
  return chosenValues.some((chosen) => {
    if (chosen === 'unused') return kinds.size === 0;
    return kinds.has(chosen);
  });
}

function matchesSong(row, chosenValues) {
  const names = songNamesOf(row).map((name) => compactText(name));
  return chosenValues.some((chosen) => names.includes(compactText(chosen)));
}

function matchesMissing(row, chosenValues) {
  const missing = Boolean(row && row.missing);
  return chosenValues.some((chosen) => {
    const wantMissing = chosen === true || chosen === 'true' || chosen === 'missing';
    return wantMissing ? missing : !missing;
  });
}

function matchesFavorite(row, chosenValues) {
  const favorite = Boolean(row && row.favorite);
  return chosenValues.some((chosen) => {
    const want = chosen === true || chosen === 'true' || chosen === 'favorite';
    return want ? favorite : !favorite;
  });
}

function matchesBars(row, chosenValues) {
  const bucket = barBucket(effectiveMidiField(row, 'barCount'));
  if (!bucket) return false;
  return chosenValues.some((chosen) => String(chosen) === bucket);
}

function matchesCategory(row, filterName, chosenValues) {
  if (!Array.isArray(chosenValues) || chosenValues.length === 0) return true;
  if (filterName === 'usage') return matchesUsage(row, chosenValues);
  if (filterName === 'song') return matchesSong(row, chosenValues);
  if (filterName === 'missing') return matchesMissing(row, chosenValues);
  if (filterName === 'favorite') return matchesFavorite(row, chosenValues);
  if (filterName === 'bars') return matchesBars(row, chosenValues);
  if (filterName === 'instrument') {
    return matchesUsageOrArray(effectiveMidiField(row, 'instruments'), chosenValues);
  }
  const field =
    filterName === 'timeSignature'
      ? 'timeSignature'
      : filterName === 'keyMode'
        ? 'keyMode'
        : filterName;
  return chosenValues.some((chosen) =>
    valuesMatch(effectiveMidiField(row, field), chosen),
  );
}

function matchesUsageOrArray(rowValue, chosenValues) {
  return chosenValues.some((chosen) => valuesMatch(rowValue, chosen));
}

function optionalNumber(value) {
  if (value == null || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : null;
}

function matchesBpmRange(row, bpmMin, bpmMax) {
  const min = optionalNumber(bpmMin);
  const max = optionalNumber(bpmMax);
  if (min == null && max == null) return true;
  const bpm = Number(effectiveMidiField(row, 'bpm'));
  if (!Number.isFinite(bpm)) return false;
  if (min != null && bpm < min) return false;
  if (max != null && bpm > max) return false;
  return true;
}

export function hasActiveMidiFilters(query) {
  const search = query && String(query.search || '').trim();
  if (search) return true;
  if (query && query.hideLowQuality) return true;
  if (optionalNumber(query && query.bpmMin) != null) return true;
  if (optionalNumber(query && query.bpmMax) != null) return true;
  const filters = (query && query.filters) || {};
  return Object.keys(filters).some(
    (key) => Array.isArray(filters[key]) && filters[key].length > 0,
  );
}

export function filterMidiItems(items, query) {
  const list = Array.isArray(items) ? items : [];
  const filters = (query && query.filters) || {};
  const hideLowQuality = Boolean(query && query.hideLowQuality);
  const categoryKeys = Object.keys(filters).filter(
    (name) => Array.isArray(filters[name]) && filters[name].length > 0,
  );

  return list.filter((row) => {
    if (!row || !row.id) return false;
    if (hideLowQuality && effectiveMidiField(row, 'quality') === 'low-quality') {
      return false;
    }
    if (!matchesMidiSearch(row, query && query.search)) return false;
    if (!matchesBpmRange(row, query && query.bpmMin, query && query.bpmMax)) {
      return false;
    }
    return categoryKeys.every((name) =>
      matchesCategory(row, name, filters[name]),
    );
  });
}

function qualityRank(value) {
  const index = QUALITY_ORDER.indexOf(value);
  return index === -1 ? QUALITY_ORDER.length : index;
}

function keyRank(value) {
  const index = KEY_ORDER.indexOf(String(value || ''));
  return index === -1 ? KEY_ORDER.length : index;
}

function compareNullableNumber(a, b) {
  const aNum = Number(a);
  const bNum = Number(b);
  const aOk = Number.isFinite(aNum);
  const bOk = Number.isFinite(bNum);
  if (!aOk && !bOk) return 0;
  if (!aOk) return 1;
  if (!bOk) return -1;
  return aNum - bNum;
}

function compareText(a, b) {
  return String(a || '').localeCompare(String(b || ''), undefined, {
    sensitivity: 'base',
  });
}

export function sortMidiItems(items, sortBy = 'name') {
  const list = Array.isArray(items) ? items.slice() : [];
  list.sort((left, right) => {
    let result = 0;
    if (sortBy === 'bpm') {
      result = compareNullableNumber(
        effectiveMidiField(left, 'bpm'),
        effectiveMidiField(right, 'bpm'),
      );
    } else if (sortBy === 'key') {
      result = keyRank(effectiveMidiField(left, 'key')) -
        keyRank(effectiveMidiField(right, 'key'));
      if (result === 0) {
        const leftMode = effectiveMidiField(left, 'keyMode') === 'minor' ? 1 : 0;
        const rightMode = effectiveMidiField(right, 'keyMode') === 'minor' ? 1 : 0;
        result = leftMode - rightMode;
      }
    } else if (sortBy === 'bars') {
      result = compareNullableNumber(
        effectiveMidiField(left, 'barCount'),
        effectiveMidiField(right, 'barCount'),
      );
    } else if (sortBy === 'createdAt') {
      result = compareText(left.createdAt, right.createdAt);
    } else if (sortBy === 'lastPlayedAt') {
      result = compareText(right.lastPlayedAt, left.lastPlayedAt);
    } else if (sortBy === 'quality') {
      result =
        qualityRank(effectiveMidiField(left, 'quality')) -
        qualityRank(effectiveMidiField(right, 'quality'));
    } else if (sortBy === 'path') {
      result = compareText(left.path, right.path);
    } else {
      result = compareText(
        effectiveMidiField(left, 'name'),
        effectiveMidiField(right, 'name'),
      );
    }
    if (result === 0) {
      result = compareText(
        effectiveMidiField(left, 'name'),
        effectiveMidiField(right, 'name'),
      );
    }
    if (result === 0) result = compareText(left.id, right.id);
    return result;
  });
  return list;
}

function groupKeyAndLabel(row, groupBy) {
  if (groupBy === 'pack') {
    const pack =
      effectiveMidiField(row, 'pack') ||
      effectiveMidiField(row, 'folder') ||
      'No pack';
    return { key: `pack:${pack}`, label: String(pack) };
  }
  if (groupBy === 'key') {
    const pitch = effectiveMidiField(row, 'key');
    const mode = effectiveMidiField(row, 'keyMode');
    if (!pitch) return { key: 'key:unknown', label: 'No key' };
    const label = mode ? `${pitch} ${mode}` : String(pitch);
    return { key: `key:${label}`, label };
  }
  if (groupBy === 'bpm') {
    const bucket = bpmBucket(effectiveMidiField(row, 'bpm'));
    if (!bucket) return { key: 'bpm:none', label: 'No BPM' };
    return { key: `bpm:${bucket}`, label: `${bucket} BPM` };
  }
  if (groupBy === 'instrument') {
    const instruments = effectiveMidiField(row, 'instruments');
    const first = Array.isArray(instruments) ? instruments[0] : instruments;
    const label = first ? String(first) : 'Other';
    return { key: `instrument:${label}`, label };
  }
  if (groupBy === 'role') {
    const role = effectiveMidiField(row, 'role') || 'other';
    return { key: `role:${role}`, label: midiRoleLabel(role) || 'Other' };
  }
  if (groupBy === 'quality') {
    const quality = effectiveMidiField(row, 'quality') || 'possibility';
    return {
      key: `quality:${quality}`,
      label: midiQualityLabel(quality),
    };
  }
  if (groupBy === 'song') {
    const names = songNamesOf(row);
    const label = names[0] || 'Unused';
    return { key: `song:${label}`, label };
  }
  if (groupBy === 'style') {
    const style = effectiveMidiField(row, 'style') || 'No style';
    return { key: `style:${style}`, label: String(style) };
  }
  return { key: 'all', label: '' };
}

export function groupMidiItems(items, groupBy = 'none') {
  const list = Array.isArray(items) ? items : [];
  if (!groupBy || groupBy === 'none') {
    return [{ key: 'all', label: '', items: list }];
  }
  const groups = [];
  const indexByKey = new Map();
  list.forEach((row) => {
    const { key, label } = groupKeyAndLabel(row, groupBy);
    let group = indexByKey.get(key);
    if (!group) {
      group = { key, label, items: [] };
      indexByKey.set(key, group);
      groups.push(group);
    }
    group.items.push(row);
  });
  return groups;
}

export function flattenMidiGroups(groups) {
  const rows = [];
  (groups || []).forEach((group) => {
    if (group.label) {
      rows.push({
        type: 'group',
        id: group.key,
        label: group.label,
        count: group.items.length,
      });
    }
    (group.items || []).forEach((item) => {
      rows.push({ type: 'item', id: item.id, item });
    });
  });
  return rows;
}

export function midiFacetOptions(items) {
  const packs = new Set();
  const songs = new Set();
  const timeSignatures = new Set();
  const styles = new Set();
  (Array.isArray(items) ? items : []).forEach((row) => {
    const pack =
      effectiveMidiField(row, 'pack') || effectiveMidiField(row, 'folder');
    if (pack) packs.add(String(pack));
    const style = effectiveMidiField(row, 'style');
    if (style) styles.add(String(style));
    const timeSignature = effectiveMidiField(row, 'timeSignature');
    if (timeSignature) timeSignatures.add(String(timeSignature));
    songNamesOf(row).forEach((name) => songs.add(name));
  });
  const asOptions = (set) =>
    Array.from(set)
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
      .map((value) => ({ value, label: value }));
  return {
    packs: asOptions(packs),
    songs: asOptions(songs),
    timeSignatures: asOptions(timeSignatures),
    styles: asOptions(styles),
  };
}
