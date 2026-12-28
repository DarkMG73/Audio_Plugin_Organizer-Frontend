export const MIDI_QUALITY_OPTIONS = [
  { value: 'must-use', label: 'Must Use' },
  { value: 'possibility', label: 'Possibility' },
  { value: 'low-quality', label: 'Low Quality' },
];

export const MIDI_ROLE_OPTIONS = [
  { value: 'chords', label: 'Chords' },
  { value: 'melody', label: 'Melody' },
  { value: 'rhythm', label: 'Rhythm' },
  { value: 'bass', label: 'Bass' },
  { value: 'other', label: 'Other' },
];

export const MIDI_INSTRUMENT_OPTIONS = [
  { value: 'drums', label: 'Drums' },
  { value: 'kick', label: 'Kick' },
  { value: 'snare', label: 'Snare' },
  { value: 'hihat', label: 'Hi-hat' },
  { value: 'percussion', label: 'Percussion' },
  { value: 'piano', label: 'Piano' },
  { value: 'keys', label: 'Keys' },
  { value: 'organ', label: 'Organ' },
  { value: 'guitar', label: 'Guitar' },
  { value: 'bass', label: 'Bass' },
  { value: 'strings', label: 'Strings' },
  { value: 'brass', label: 'Brass' },
  { value: 'woodwind', label: 'Woodwind' },
  { value: 'synth', label: 'Synth' },
  { value: 'pad', label: 'Pad' },
  { value: 'lead', label: 'Lead' },
  { value: 'vocal', label: 'Vocal' },
  { value: 'fx', label: 'FX' },
  { value: 'other', label: 'Other' },
];

export const MIDI_STYLE_OPTIONS = [
  { value: 'house', label: 'House' },
  { value: 'techno', label: 'Techno' },
  { value: 'trance', label: 'Trance' },
  { value: 'drum and bass', label: 'Drum and bass' },
  { value: 'dubstep', label: 'Dubstep' },
  { value: 'garage', label: 'Garage' },
  { value: 'jungle', label: 'Jungle' },
  { value: 'breakbeat', label: 'Breakbeat' },
  { value: 'trap', label: 'Trap' },
  { value: 'drill', label: 'Drill' },
  { value: 'boom bap', label: 'Boom bap' },
  { value: 'hip hop', label: 'Hip hop' },
  { value: 'lofi', label: 'Lo-fi' },
  { value: 'rnb', label: 'R&B' },
  { value: 'soul', label: 'Soul' },
  { value: 'funk', label: 'Funk' },
  { value: 'disco', label: 'Disco' },
  { value: 'pop', label: 'Pop' },
  { value: 'rock', label: 'Rock' },
  { value: 'metal', label: 'Metal' },
  { value: 'punk', label: 'Punk' },
  { value: 'jazz', label: 'Jazz' },
  { value: 'gospel', label: 'Gospel' },
  { value: 'blues', label: 'Blues' },
  { value: 'country', label: 'Country' },
  { value: 'afrobeat', label: 'Afrobeat' },
  { value: 'afrobeats', label: 'Afrobeats' },
  { value: 'dancehall', label: 'Dancehall' },
  { value: 'reggae', label: 'Reggae' },
  { value: 'latin', label: 'Latin' },
  { value: 'salsa', label: 'Salsa' },
  { value: 'bossa', label: 'Bossa' },
  { value: 'ambient', label: 'Ambient' },
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'edm', label: 'EDM' },
  { value: 'future bass', label: 'Future bass' },
  { value: 'phonk', label: 'Phonk' },
];

export const MIDI_KEY_OPTIONS = [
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
].map((value) => ({ value, label: value }));

export const MIDI_KEY_MODE_OPTIONS = [
  { value: 'major', label: 'Major' },
  { value: 'minor', label: 'Minor' },
];

export const MIDI_USAGE_OPTIONS = [
  { value: 'unused', label: 'Unused' },
  { value: 'considering', label: 'Considering' },
  { value: 'used', label: 'Used' },
];

export const MIDI_BAR_OPTIONS = [
  { value: '1', label: '1 bar' },
  { value: '2', label: '2 bars' },
  { value: '4', label: '4 bars' },
  { value: '8', label: '8 bars' },
  { value: '16', label: '16 bars' },
  { value: '32+', label: '32+ bars' },
];

export const MIDI_GROUP_BY_OPTIONS = [
  { value: 'none', label: 'No grouping' },
  { value: 'pack', label: 'Pack' },
  { value: 'key', label: 'Key' },
  { value: 'bpm', label: 'BPM' },
  { value: 'instrument', label: 'Instrument' },
  { value: 'role', label: 'Role' },
  { value: 'quality', label: 'Quality' },
  { value: 'song', label: 'Song' },
  { value: 'style', label: 'Style' },
];

export const MIDI_SORT_OPTIONS = [
  { value: 'name', label: 'Name' },
  { value: 'bpm', label: 'BPM' },
  { value: 'key', label: 'Key' },
  { value: 'bars', label: 'Bars' },
  { value: 'createdAt', label: 'Date added' },
  { value: 'lastPlayedAt', label: 'Last played' },
  { value: 'quality', label: 'Quality' },
  { value: 'path', label: 'Path' },
];

export const MIDI_BPM_RANGE = { min: 70, max: 180 };

const QUALITY_LABELS = Object.fromEntries(
  MIDI_QUALITY_OPTIONS.map((item) => [item.value, item.label]),
);
const ROLE_LABELS = Object.fromEntries(
  MIDI_ROLE_OPTIONS.map((item) => [item.value, item.label]),
);

export function midiQualityLabel(value) {
  return QUALITY_LABELS[value] || 'Possibility';
}

export function midiRoleLabel(value) {
  return ROLE_LABELS[value] || '';
}

export function optionLabel(options, value) {
  const match = (options || []).find((item) => item.value === value);
  return match ? match.label : String(value || '');
}
