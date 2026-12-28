const PITCH_CLASS = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
};

export const MIDI_COMPATIBLE_BPM_ABS = 5;
export const MIDI_COMPATIBLE_BPM_FILENAME_RATIO = 0.08;

function fieldOf(row, key) {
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

function fileNameOf(row) {
  if (row && row.fileName) return String(row.fileName);
  const pathValue = String((row && row.path) || '');
  const parts = pathValue.split(/[/\\]/);
  return parts[parts.length - 1] || '';
}

export function pitchClassOf(key) {
  const raw = String(key || '').trim();
  if (!raw) return null;
  if (Object.prototype.hasOwnProperty.call(PITCH_CLASS, raw)) {
    return PITCH_CLASS[raw];
  }
  const named = Object.keys(PITCH_CLASS).find(
    (item) => item.toLowerCase() === raw.toLowerCase(),
  );
  return named ? PITCH_CLASS[named] : null;
}

export function normalizeKeyMode(mode) {
  const raw = String(mode || '')
    .trim()
    .toLowerCase();
  if (raw === 'minor' || raw === 'min') return 'minor';
  if (raw === 'major' || raw === 'maj') return 'major';
  return '';
}

export function relativePitchClass(pitch, mode) {
  if (!Number.isInteger(pitch)) return null;
  const normalized = normalizeKeyMode(mode);
  if (normalized === 'major') return (pitch + 9) % 12;
  if (normalized === 'minor') return (pitch + 3) % 12;
  return null;
}

export function keysAreCompatible(fileKey, fileMode, songKey, songMode) {
  const filePitch = pitchClassOf(fileKey);
  const songPitch = pitchClassOf(songKey);
  if (filePitch == null || songPitch == null) return false;
  if (filePitch === songPitch) return true;
  const songModeName = normalizeKeyMode(songMode);
  const relative = relativePitchClass(songPitch, songModeName);
  if (relative == null || filePitch !== relative) return false;
  const fileModeName = normalizeKeyMode(fileMode);
  if (!fileModeName) return true;
  return songModeName === 'major'
    ? fileModeName === 'minor'
    : fileModeName === 'major';
}

export function numericBpm(value) {
  if (value == null || value === '') return null;
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
}

export function bpmFromFileName(fileName) {
  const raw = String(fileName || '').replace(/_/g, ' ');
  const match = raw.match(/(\d{2,3})\s*bpm\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  if (value >= 40 && value <= 240) return value;
  return null;
}

export function bpmSourceOf(row) {
  const overrides =
    row && row.overrides && typeof row.overrides === 'object'
      ? row.overrides
      : {};
  if (overrides.bpm != null && overrides.bpm !== '') return 'override';
  const sources =
    row && row.fieldSources && typeof row.fieldSources === 'object'
      ? row.fieldSources
      : {};
  return sources.bpm ? String(sources.bpm) : '';
}

export function bpmIsCompatible(row, songBpm) {
  const target = numericBpm(songBpm);
  if (target == null) return false;
  const bpm = numericBpm(fieldOf(row, 'bpm'));
  const source = bpmSourceOf(row);
  if (bpm != null) {
    if (source === 'filename') {
      return Math.abs(bpm - target) / target <= MIDI_COMPATIBLE_BPM_FILENAME_RATIO;
    }
    return Math.abs(bpm - target) <= MIDI_COMPATIBLE_BPM_ABS;
  }
  const fromName = bpmFromFileName(fileNameOf(row));
  if (fromName == null) return false;
  return Math.abs(fromName - target) / target <= MIDI_COMPATIBLE_BPM_FILENAME_RATIO;
}

export function midiIsCompatible(row, song) {
  if (!row || !song) return false;
  const wantKey = Boolean(String(song.key || '').trim());
  const wantBpm = numericBpm(song.bpm) != null;
  if (!wantKey && !wantBpm) return true;
  if (
    wantKey &&
    !keysAreCompatible(
      fieldOf(row, 'key'),
      fieldOf(row, 'keyMode'),
      song.key,
      song.keyMode,
    )
  ) {
    return false;
  }
  if (wantBpm && !bpmIsCompatible(row, song.bpm)) return false;
  return true;
}
