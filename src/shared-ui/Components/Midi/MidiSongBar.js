import styles from './MidiSongBar.module.css';
import {
  MIDI_KEY_MODE_OPTIONS,
  MIDI_KEY_OPTIONS,
} from '../../data/midiOptions';
import { songUsageCounts } from '../../Hooks/midi/midiUsages';
import { numericBpm } from '../../Hooks/midi/midiCompatible';

function MidiSongBar({ song, filters, items, songNames }) {
  if (!song || !filters) return null;
  const hasSong = Boolean(String(song.songName || '').trim());
  const counts = songUsageCounts(items, song.songName);
  const names = Array.isArray(songNames) ? songNames : [];
  const consideringOn = filters.songUsageKind === 'considering';
  const usedOn = filters.songUsageKind === 'used';
  const hasTarget =
    Boolean(String(song.key || '').trim()) || numericBpm(song.bpm) != null;
  const compatibleHint =
    hasSong && song.compatible && !hasTarget
      ? 'Set a key or BPM to filter compatible MIDI.'
      : '';

  return (
    <div className={styles.wrap} data-testid="midi-song-bar">
      <div className={styles.fields}>
        <label className={styles.field}>
          Current song
          <input
            id="midi-song-name"
            data-testid="midi-song-name"
            type="text"
            list="midi-current-song-names"
            value={song.songName}
            onChange={(event) => song.setSongName(event.target.value)}
            placeholder="Name this song"
            autoComplete="off"
          />
        </label>
        <datalist id="midi-current-song-names">
          {names.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <label className={styles.field}>
          Key
          <select
            data-testid="midi-song-key"
            value={song.key}
            onChange={(event) => song.setKey(event.target.value)}
            disabled={!hasSong}
          >
            <option value="">Any</option>
            {MIDI_KEY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          Mode
          <select
            data-testid="midi-song-key-mode"
            value={song.keyMode}
            onChange={(event) => song.setKeyMode(event.target.value)}
            disabled={!hasSong}
          >
            <option value="">Any</option>
            {MIDI_KEY_MODE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.field}>
          BPM
          <input
            data-testid="midi-song-bpm"
            type="number"
            min="1"
            max="400"
            inputMode="numeric"
            value={song.bpm}
            onChange={(event) => song.setBpm(event.target.value)}
            disabled={!hasSong}
            placeholder="—"
          />
        </label>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.chip}
          data-testid="midi-song-considering"
          aria-pressed={consideringOn}
          disabled={!hasSong}
          onClick={() => filters.toggleSongChip('considering')}
        >
          Considering ({counts.considering})
        </button>
        <button
          type="button"
          className={styles.chip}
          data-testid="midi-song-used"
          aria-pressed={usedOn}
          disabled={!hasSong}
          onClick={() => filters.toggleSongChip('used')}
        >
          Used ({counts.used})
        </button>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            data-testid="midi-song-compatible"
            checked={Boolean(song.compatible)}
            disabled={!hasSong}
            onChange={(event) => song.setCompatible(event.target.checked)}
          />
          Compatible
        </label>
      </div>
      {compatibleHint ? (
        <p className={styles.hint}>{compatibleHint}</p>
      ) : null}
    </div>
  );
}

export default MidiSongBar;
