export function midiFilesFromSelection(items, selectedIds) {
  const list = Array.isArray(items) ? items : [];
  const selected = selectedIds instanceof Set ? selectedIds : new Set();
  const fromSelection = [];
  const seen = new Set();
  list.forEach((item) => {
    if (!item || !item.id || item.missing) return;
    const id = String(item.id);
    if (!selected.has(id) || seen.has(id)) return;
    seen.add(id);
    fromSelection.push(id);
  });
  return fromSelection;
}

export function midiFilesToCopy(items, selectedIds, songName) {
  const selected = selectedIds instanceof Set ? selectedIds : new Set();
  const fromSelection = midiFilesFromSelection(items, selectedIds);
  if (selected.size > 0) return fromSelection;
  const target = String(songName || '')
    .trim()
    .toLowerCase();
  if (!target) return [];
  const list = Array.isArray(items) ? items : [];
  const fromSong = [];
  const seen = new Set();
  list.forEach((item) => {
    if (!item || !item.id || item.missing) return;
    const id = String(item.id);
    if (seen.has(id)) return;
    const usages = Array.isArray(item.usages) ? item.usages : [];
    const match = usages.some((usage) => {
      if (!usage) return false;
      const name = String(usage.songName || '')
        .trim()
        .toLowerCase();
      if (name !== target) return false;
      return usage.kind === 'used' || usage.kind === 'considering';
    });
    if (!match) return;
    seen.add(id);
    fromSong.push(id);
  });
  return fromSong;
}
