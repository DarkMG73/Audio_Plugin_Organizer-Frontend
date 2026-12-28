export function normalizeMidiUsages(usages, at) {
  if (!Array.isArray(usages)) return [];
  const stamp = at || new Date().toISOString();
  const bySong = new Map();
  usages.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const songName = String(item.songName || '').trim();
    if (!songName) return;
    const kind =
      item.kind === 'used'
        ? 'used'
        : item.kind === 'considering'
          ? 'considering'
          : null;
    if (!kind) return;
    const key = songName.toLowerCase();
    const existing = bySong.get(key);
    const updatedAt = item.updatedAt || stamp;
    if (kind === 'used') {
      bySong.set(key, {
        kind: 'used',
        songName: (existing && existing.songName) || songName,
        updatedAt,
      });
      return;
    }
    if (existing && existing.kind === 'used') return;
    bySong.set(key, {
      kind: 'considering',
      songName: (existing && existing.songName) || songName,
      updatedAt,
    });
  });
  return Array.from(bySong.values());
}

export function applyMidiUsage(usages, kind, songName, at) {
  const name = String(songName || '').trim();
  if (!name || (kind !== 'used' && kind !== 'considering')) {
    return Array.isArray(usages) ? usages.slice() : [];
  }
  const next = Array.isArray(usages) ? usages.slice() : [];
  next.push({
    kind,
    songName: name,
    updatedAt: at || new Date().toISOString(),
  });
  return normalizeMidiUsages(next, at);
}

export function removeMidiUsage(usages, songName) {
  const target = String(songName || '')
    .trim()
    .toLowerCase();
  const list = Array.isArray(usages) ? usages : [];
  if (!target) return list.slice();
  return normalizeMidiUsages(
    list.filter((item) => {
      if (!item) return false;
      const name = String(item.songName || '')
        .trim()
        .toLowerCase();
      return name !== target;
    }),
  );
}

export function midiFilesAssignedToSong(items, selectedIds, songName) {
  const target = String(songName || '')
    .trim()
    .toLowerCase();
  if (!target) return [];
  const selected = selectedIds instanceof Set ? selectedIds : new Set();
  const ids = [];
  const seen = new Set();
  (Array.isArray(items) ? items : []).forEach((item) => {
    if (!item || !item.id) return;
    const id = String(item.id);
    if (!selected.has(id) || seen.has(id)) return;
    const usages = Array.isArray(item.usages) ? item.usages : [];
    const match = usages.some((usage) => {
      const name = String((usage && usage.songName) || '')
        .trim()
        .toLowerCase();
      return name === target;
    });
    if (!match) return;
    seen.add(id);
    ids.push(id);
  });
  return ids;
}

export function usageBadgeLabel(usage) {
  if (!usage || !usage.songName) return '';
  const kind = usage.kind === 'used' ? 'Used' : 'Considering';
  return `${kind} · ${usage.songName}`;
}

export function songNamesFromItems(items) {
  const names = new Set();
  (Array.isArray(items) ? items : []).forEach((row) => {
    (Array.isArray(row && row.usages) ? row.usages : []).forEach((usage) => {
      const name = usage && usage.songName ? String(usage.songName).trim() : '';
      if (name) names.add(name);
    });
  });
  return Array.from(names).sort((a, b) =>
    a.localeCompare(b, undefined, { sensitivity: 'base' }),
  );
}

export function songUsageCounts(items, songName) {
  const target = String(songName || '')
    .trim()
    .toLowerCase();
  const counts = { considering: 0, used: 0 };
  if (!target) return counts;
  (Array.isArray(items) ? items : []).forEach((row) => {
    (Array.isArray(row && row.usages) ? row.usages : []).forEach((usage) => {
      const name = usage && usage.songName ? String(usage.songName).trim() : '';
      if (name.toLowerCase() !== target) return;
      if (usage.kind === 'used') counts.used += 1;
      else if (usage.kind === 'considering') counts.considering += 1;
    });
  });
  return counts;
}

export function fieldSourceLabel(item, key) {
  if (!item) return '';
  const overrides =
    item.overrides && typeof item.overrides === 'object' ? item.overrides : {};
  if (
    Object.prototype.hasOwnProperty.call(overrides, key) &&
    overrides[key] != null &&
    overrides[key] !== ''
  ) {
    return 'your override';
  }
  const sources =
    item.fieldSources && typeof item.fieldSources === 'object'
      ? item.fieldSources
      : {};
  const source = sources[key];
  if (source === 'midi-meta') return 'from MIDI';
  if (source === 'filename') return 'from filename';
  if (source === 'folder') return 'from folder';
  if (source === 'heuristic') return 'from analysis';
  return '';
}

export function setMidiOverride(overrides, key, value) {
  const next =
    overrides && typeof overrides === 'object' && !Array.isArray(overrides)
      ? { ...overrides }
      : {};
  if (value == null || value === '') {
    delete next[key];
  } else {
    next[key] = value;
  }
  return next;
}
