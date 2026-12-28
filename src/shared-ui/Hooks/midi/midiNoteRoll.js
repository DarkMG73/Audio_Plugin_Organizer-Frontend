export const MIDI_ROLL_WIDTH = 1000;
export const MIDI_ROLL_HEIGHT = 56;
export const MIDI_ROLL_MAX_NOTES = 720;

export function layoutMidiRoll(notes, durationSec, options = {}) {
  const width = Number(options.width) || MIDI_ROLL_WIDTH;
  const height = Number(options.height) || MIDI_ROLL_HEIGHT;
  const maxNotes = Number(options.maxNotes) || MIDI_ROLL_MAX_NOTES;
  const list = Array.isArray(notes) ? notes : [];
  const dur = Math.max(0.12, Number(durationSec) || 0.25);
  const rects = [];
  if (list.length === 0) {
    return { rects, minMidi: 36, maxMidi: 84, width, height };
  }

  let minMidi = 127;
  let maxMidi = 0;
  list.forEach((note) => {
    const midi = Number(note && note.midi);
    if (!Number.isFinite(midi)) return;
    minMidi = Math.min(minMidi, midi);
    maxMidi = Math.max(maxMidi, midi);
  });
  if (minMidi > maxMidi) {
    minMidi = 36;
    maxMidi = 84;
  }
  const span = Math.max(12, maxMidi - minMidi);
  const step = list.length > maxNotes ? Math.ceil(list.length / maxNotes) : 1;

  for (let i = 0; i < list.length; i += step) {
    const note = list[i];
    if (!note) continue;
    const midi = Number(note.midi);
    if (!Number.isFinite(midi)) continue;
    const time = Math.max(0, Number(note.time) || 0);
    const duration = Math.max(0.03, Number(note.duration) || 0.2);
    const x = (time / dur) * width;
    const w = Math.max(1.6, (duration / dur) * width);
    const y = ((maxMidi - midi) / span) * (height - 6) + 2;
    rects.push({
      x,
      y,
      w,
      h: 3.2,
      isDrum: Boolean(note.isDrum),
      time,
      duration,
    });
  }

  return { rects, minMidi, maxMidi, width, height };
}

export function formatPreviewTime(sec) {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
