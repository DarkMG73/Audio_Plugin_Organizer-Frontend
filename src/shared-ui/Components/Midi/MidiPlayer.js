import { useEffect, useMemo, useState } from 'react';
import {
  formatPreviewTime,
  layoutMidiRoll,
} from '../../Hooks/midi/midiNoteRoll';
import {
  clampClickVolume,
  clampTranspose,
} from '../../Hooks/midi/midiPreviewEngine';
import styles from './MidiPlayer.module.css';

function statusText(player, playing, loading) {
  if (loading) return 'Loading preview…';
  if (player && player.error) return player.error;
  if (playing) return 'Previewing';
  return 'Preview';
}

function transposeLabel(value) {
  const semitones = clampTranspose(value);
  if (semitones > 0) return `+${semitones}`;
  return String(semitones);
}

function MidiPlayer({ player }) {
  const [progress, setProgress] = useState(null);
  const playing =
    Boolean(player && player.playingId) && player.status === 'playing';
  const loading = Boolean(player) && player.status === 'loading';
  const getProgress = player && player.getProgress;

  const playingId = player && player.playingId;

  useEffect(() => {
    if (!playingId || typeof getProgress !== 'function') {
      setProgress(null);
      return undefined;
    }
    if (!playing) {
      setProgress(getProgress());
      return undefined;
    }
    const tick = () => {
      setProgress(getProgress());
    };
    tick();
    const timer = setInterval(tick, 80);
    return () => clearInterval(timer);
  }, [playing, playingId, getProgress]);

  const layout = useMemo(
    () =>
      layoutMidiRoll(
        progress && progress.notes,
        progress && progress.durationSec,
      ),
    [progress],
  );

  if (!player) return null;

  const ratio = progress ? Math.max(0, Math.min(1, progress.ratio)) : 0;
  const percent = Math.round(ratio * 100);
  const currentSec = progress ? progress.currentSec : 0;
  const playheadX = ratio * layout.width;
  const transpose = clampTranspose(player.transpose);
  const matchDisabled = !player.hasSongBpm;
  const setTranspose = player.setTranspose;
  const setMatchTempo = player.setMatchTempo;
  const setClick = player.setClick;
  const setClickVolume = player.setClickVolume;
  const clickOn = Boolean(player.click);
  const clickVolume = Math.round(clampClickVolume(player.clickVolume) * 100);

  return (
    <div className={styles.dock} data-testid="midi-player">
      <div className={styles.controls}>
        <label className={styles.loop}>
          <input
            type="checkbox"
            checked={Boolean(player.loop)}
            onChange={(event) => player.setLoop(event.target.checked)}
          />
          Loop preview
        </label>
        <p className={styles.status} data-testid="midi-player-status">
          {statusText(player, playing, loading)}
        </p>
        <span className={styles.time} data-testid="midi-player-time">
          {formatPreviewTime(currentSec)} /{' '}
          {formatPreviewTime(progress && progress.durationSec)}
        </span>
        <button
          type="button"
          className={styles.stop}
          onClick={player.stop}
          disabled={!playing && !loading}
        >
          Stop
        </button>
        <button
          type="button"
          className={styles.close}
          onClick={player.close}
          aria-label="Close preview"
        >
          Close
        </button>
      </div>
      <div className={styles.playback}>
        <div
          className={styles.transpose}
          role="group"
          aria-labelledby="midi-player-transpose-label"
        >
          <span
            id="midi-player-transpose-label"
            className={styles.transposeLabel}
          >
            Transpose
          </span>
          <button
            type="button"
            className={styles.step}
            aria-label="Transpose down a semitone"
            disabled={transpose <= -12 || typeof setTranspose !== 'function'}
            onClick={() => setTranspose(transpose - 1)}
          >
            −
          </button>
          <span
            className={styles.transposeValue}
            data-testid="midi-player-transpose"
          >
            {transposeLabel(transpose)}
          </span>
          <button
            type="button"
            className={styles.step}
            aria-label="Transpose up a semitone"
            disabled={transpose >= 12 || typeof setTranspose !== 'function'}
            onClick={() => setTranspose(transpose + 1)}
          >
            +
          </button>
        </div>
        <label className={styles.match}>
          <input
            type="checkbox"
            checked={Boolean(player.matchTempo)}
            disabled={matchDisabled || typeof setMatchTempo !== 'function'}
            onChange={(event) => setMatchTempo(event.target.checked)}
          />
          Match song BPM
        </label>
        <label className={styles.click}>
          <input
            type="checkbox"
            checked={clickOn}
            disabled={typeof setClick !== 'function'}
            onChange={(event) => setClick(event.target.checked)}
          />
          Click
        </label>
        <label className={styles.volume}>
          Click volume
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            value={clickVolume}
            disabled={!clickOn || typeof setClickVolume !== 'function'}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clickVolume}
            onChange={(event) =>
              setClickVolume(Number(event.target.value) / 100)
            }
          />
        </label>
      </div>
      <div
        className={styles.meter}
        role="progressbar"
        aria-label="Preview progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        data-testid="midi-player-progress"
      >
        <span className={styles.meterFill} style={{ width: `${percent}%` }} />
      </div>
      {layout.rects.length > 0 ? (
        <svg
          className={styles.roll}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          data-testid="midi-player-roll"
        >
          {layout.rects.map((rect, index) => {
            const active =
              currentSec >= rect.time &&
              currentSec <= rect.time + rect.duration;
            let noteClass = styles.note;
            if (rect.isDrum) noteClass = styles.drumNote;
            else if (active) noteClass = styles.activeNote;
            return (
              <rect
                key={index}
                x={rect.x}
                y={rect.y}
                width={rect.w}
                height={rect.h}
                rx="1"
                className={noteClass}
              />
            );
          })}
          <line
            className={styles.playhead}
            x1={playheadX}
            x2={playheadX}
            y1="0"
            y2={layout.height}
          />
        </svg>
      ) : null}
    </div>
  );
}

export default MidiPlayer;
