export const DEFAULT_MIDI_NAME_WIDTH = 220;

export const MIN_MIDI_NAME_WIDTH = 128;

export const MAX_MIDI_NAME_WIDTH = 640;

export const MIDI_NAME_WIDTH_STEP = 16;

export function clampMidiNameWidth(value) {
  const width = Number(value);
  if (!Number.isFinite(width)) return DEFAULT_MIDI_NAME_WIDTH;
  return Math.min(
    MAX_MIDI_NAME_WIDTH,
    Math.max(MIN_MIDI_NAME_WIDTH, Math.round(width)),
  );
}

export function parseMidiNameWidth(raw) {
  if (raw == null) return DEFAULT_MIDI_NAME_WIDTH;
  if (typeof raw === 'number') return clampMidiNameWidth(raw);
  if (typeof raw === 'object') {
    return clampMidiNameWidth(raw.nameWidth);
  }
  return DEFAULT_MIDI_NAME_WIDTH;
}
