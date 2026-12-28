import styles from './MidiSongBar.module.css';
import {
  MIDI_KEY_MODE_OPTIONS,
  MIDI_KEY_OPTIONS,
} from '../../data/midiOptions';
import { songUsageCounts } from '../../Hooks/midi/midiUsages';
import { numericBpm } from '../../Hooks/midi/midiCompatible';

function MidiSongBar({
  song,
  filters,
  items,
  songNames,
  assignCount,
  removeCount,
  copyCount,
  copyBusy,
  onAssignToSong,
  onRemoveFromSong,
  onCopyToFolder,
}) {
  if (!song || !filters) return null;
  const hasSong = Boolean(String(song.songName || '').trim());
  const counts = songUsageCounts(items, song.songName);
  const names = Array.isArray(songNames) ? songNames : [];
  const consideringOn = filters.songUsageKind === 'considering';
  const usedOn = filters.songUsageKind === 'used';
  const hasTarget =
    Boolean(String(song.key || '').trim()) || numericBpm(song.bpm) != null;
  const assignN = Number(assignCount) || 0;
  const removeN = Number(removeCount) || 0;
  const copyN = Number(copyCount) || 0;
  const canAssign =
    hasSong && assignN > 0 && typeof onAssignToSong === 'function';
  const canRemove =
    hasSong && removeN > 0 && typeof onRemoveFromSong === 'function';
  const canCopy = hasSong && copyN > 0 && typeof onCopyToFolder === 'function';
  let assignHint = '';
  let compatibleHint = '';
  if (hasSong && song.compatible && !hasTarget) {
    compatibleHint = 'Set a key or BPM to filter compatible MIDI.';
  } else if (
    hasSong &&
    assignN === 0 &&
    copyN === 0 &&
    typeof onAssignToSong === 'function'
  ) {
    assignHint = 'Select MIDI files to add them to this song';
  } else if (hasSong && copyN === 0 && typeof onCopyToFolder === 'function') {
    compatibleHint =
      'Select files, or mark them considering or used, then copy them into a folder.';
  }

  return (
    <div className={styles.wrap} data-testid="midi-song-bar">
      <div className={styles.row}>
        <div className={styles.identity}>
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
        <div className={styles.actions} data-testid="midi-song-actions">
          {assignHint ? <p className={styles.hint}>{assignHint}</p> : null}
          {typeof onAssignToSong === 'function' ? (
            <button
              type="button"
              className={styles.assign}
              data-testid="midi-song-assign-considering"
              disabled={!canAssign}
              onClick={() => onAssignToSong('considering')}
            >
              Add {assignN} considering
            </button>
          ) : null}
          {typeof onAssignToSong === 'function' ? (
            <button
              type="button"
              className={styles.assign}
              data-testid="midi-song-assign-used"
              disabled={!canAssign}
              onClick={() => onAssignToSong('used')}
            >
              Add {assignN} as used
            </button>
          ) : null}
          {typeof onRemoveFromSong === 'function' ? (
            <button
              type="button"
              className={styles.assign}
              data-testid="midi-song-remove"
              disabled={!canRemove}
              onClick={onRemoveFromSong}
            >
              Remove {removeN} from song
            </button>
          ) : null}
          {typeof onCopyToFolder === 'function' ? (
            <button
              type="button"
              className={styles.copy}
              data-testid="midi-song-copy"
              disabled={!canCopy || Boolean(copyBusy)}
              onClick={onCopyToFolder}
            >
              Copy {copyN} to song folder
            </button>
          ) : null}
        </div>
      </div>
      {compatibleHint ? <p className={styles.hint}>{compatibleHint}</p> : null}
    </div>
  );
}

export default MidiSongBar;
