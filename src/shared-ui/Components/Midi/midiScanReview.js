function splitPath(filePath) {
  return String(filePath || '')
    .replace(/[/\\]+$/, '')
    .split(/[/\\]/)
    .filter(Boolean);
}

export function parentDirFromPath(filePath) {
  const parts = splitPath(filePath);
  if (parts.length <= 1) return '/';
  parts.pop();
  const joined = parts.join('/');
  return String(filePath || '').startsWith('/') ? '/' + joined : joined;
}

export function folderLabelFromPath(folderPath) {
  const parts = splitPath(folderPath);
  if (parts.length === 0) return '—';
  let start = 0;
  if (parts[0] === 'Users' && parts.length > 2) start = 2;
  else if (parts[0] === 'home' && parts.length > 2) start = 2;
  const useful = parts.slice(start);
  if (useful.length === 0) return parts[parts.length - 1];
  if (useful.length <= 3) return useful.join(' / ');
  return useful.slice(-3).join(' / ');
}

export function groupFilesByFolder(files) {
  const groups = [];
  const map = new Map();
  (Array.isArray(files) ? files : []).forEach((file) => {
    if (!file) return;
    const folderPath = file.folder || parentDirFromPath(file.path);
    let group = map.get(folderPath);
    if (!group) {
      group = {
        folderPath,
        folderLabel: folderLabelFromPath(folderPath),
        files: [],
      };
      map.set(folderPath, group);
      groups.push(group);
    }
    group.files.push(file);
  });
  return groups;
}
