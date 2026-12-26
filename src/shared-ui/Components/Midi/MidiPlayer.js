import styles from './MidiPlayer.module.css';

function statusText(player, playing, loading) {
  if (loading) return 'Loading preview…';
  if (playing) return `Previewing ${player.playingName || 'MIDI'}`;
  if (player.error) return player.error;
  return 'Preview';
}

function MidiPlayer({ player }) {
  if (!player) return null;
  const playing = Boolean(player.playingId) && player.status === 'playing';
  const loading = player.status === 'loading';

  return (
    <div className={styles.bar} data-testid="midi-player">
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
      <button
        type="button"
        className={styles.stop}
        onClick={player.stop}
        disabled={!playing && !loading}
      >
        Stop
      </button>
    </div>
  );
}

export default MidiPlayer;
