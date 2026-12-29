import { memo, useRef } from 'react';
import styles from './MidiRow.module.css';
import {
  MIDI_QUALITY_OPTIONS,
  midiRoleLabel,
} from '../../data/midiOptions';
import {
  displayMidiName,
  effectiveMidiField,
} from '../../Hooks/midi/filterMidiList';
import {
  applyMidiUsage,
  removeMidiUsage,
  usageBadgeLabel,
} from '../../Hooks/midi/midiUsages';
import {
  copyMidiPath,
  dragIdsForRow,
  openMidiPath,
  showMidiInFolder,
  startMidiDrag,
} from '../../Hooks/midi/midiIpc';
import { appAlert, appConfirm, appPrompt } from '../../UI/Dialog/appDialog';

function formatKey(row) {
  const pitch = effectiveMidiField(row, 'key');
  if (!pitch) return '—';
  const mode = effectiveMidiField(row, 'keyMode');
  if (mode === 'minor') return `${pitch} min`;
  if (mode === 'major') return `${pitch} maj`;
  return String(pitch);
}

function formatBpm(row) {
  const bpm = Number(effectiveMidiField(row, 'bpm'));
  return Number.isFinite(bpm) ? String(Math.round(bpm)) : '—';
}

function formatBars(row) {
  const bars = Number(effectiveMidiField(row, 'barCount'));
  if (!Number.isFinite(bars) || bars <= 0) return '—';
  const rounded = Number.isInteger(bars) ? bars : Math.round(bars * 10) / 10;
  return String(rounded);
}

function formatInstruments(row) {
  const instruments = effectiveMidiField(row, 'instruments');
  if (Array.isArray(instruments) && instruments.length > 0) {
    return instruments.slice(0, 2).join(', ');
  }
  return instruments ? String(instruments) : '—';
}

function fileFallback(item) {
  const pathValue = String((item && item.path) || '');
  const parts = pathValue.split(/[/\\]/);
  return parts[parts.length - 1] || 'Untitled MIDI';
}

function closeMenu(menuRef) {
  if (menuRef.current) menuRef.current.open = false;
}

function MidiRow({
  host,
  item,
  songNames,
  onPatch,
  onRemove,
  onOpenDetail,
  player,
  selected,
  selectedIds,
  onToggleSelect,
}) {
  const menuRef = useRef(null);
  if (!item) return null;
  const name = displayMidiName(
    effectiveMidiField(item, 'name') || fileFallback(item),
  );
  const quality = effectiveMidiField(item, 'quality') || 'possibility';
  const role = effectiveMidiField(item, 'role');
  const style = effectiveMidiField(item, 'style');
  const missing = Boolean(item.missing);
  const usages = Array.isArray(item.usages) ? item.usages : [];
  const names = Array.isArray(songNames) ? songNames : [];
  const defaultSong = usages[0] && usages[0].songName ? usages[0].songName : '';

  const patch = (next) => {
    if (typeof onPatch === 'function') onPatch(item.id, next);
  };

  const handleReveal = async () => {
    closeMenu(menuRef);
    const result = await showMidiInFolder(item.id);
    if (result && result.ok === false && result.error) {
      await appAlert(result.error);
    }
  };

  const handleCopyPath = async () => {
    closeMenu(menuRef);
    const copied = await copyMidiPath(item.path);
    if (!copied) await appAlert('Could not copy the path.');
  };

  const handleOpen = async () => {
    closeMenu(menuRef);
    const result = await openMidiPath(item.id);
    if (result && result.ok === false && result.error) {
      await appAlert(result.error);
    }
  };

  const handleUsage = async (kind) => {
    closeMenu(menuRef);
    const title = kind === 'used' ? 'Mark as Used' : 'Mark as Considering';
    const prompt = await appPrompt('Name the song', defaultSong, {
      title,
      label: 'Song',
      suggestions: names,
    });
    if (prompt.canceled) return;
    const songName = String(prompt.result || '').trim();
    if (!songName) return;
    patch({ usages: applyMidiUsage(usages, kind, songName) });
  };

  const handleRemoveUsage = async () => {
    closeMenu(menuRef);
    if (usages.length === 0) return;
    let songName = usages[0] && usages[0].songName ? usages[0].songName : '';
    if (usages.length > 1) {
      const prompt = await appPrompt('Which song should this MIDI leave?', songName, {
        title: 'Remove from song',
        label: 'Song',
        suggestions: usages.map((usage) => usage.songName).filter(Boolean),
      });
      if (prompt.canceled) return;
      songName = String(prompt.result || '').trim();
    } else {
      const confirm = await appConfirm(
        `Remove this MIDI from ${songName}? The file stays in the library.`,
      );
      if (!confirm || confirm.canceled || !confirm.result) return;
    }
    if (!songName) return;
    patch({ usages: removeMidiUsage(usages, songName) });
  };

  const handleRemove = async () => {
    closeMenu(menuRef);
    const confirm = await appConfirm(
      'Remove this MIDI file from the library? The file stays on disk.',
    );
    if (confirm.canceled || !confirm.result) return;
    if (typeof onRemove === 'function') onRemove(item.id);
  };

  const handleOpenDetail = () => {
    closeMenu(menuRef);
    if (typeof onOpenDetail === 'function') onOpenDetail(item.id);
  };

  const isPlaying =
    Boolean(player && player.playingId === item.id) &&
    (player.status === 'playing' || player.status === 'loading');

  const handlePreview = (event) => {
    if (event) event.stopPropagation();
    if (player && typeof player.toggle === 'function') player.toggle(item);
  };

  const handleRowKeyDown = (event) => {
    if (event.key !== ' ' && event.key !== 'Spacebar') return;
    const tag = event.target && event.target.tagName;
    if (tag && tag !== 'ARTICLE') return;
    event.preventDefault();
    handlePreview();
  };

  const handleDragStart = (event) => {
    const target = event.target;
    if (
      target &&
      target.closest &&
      target.closest('button, input, select, textarea, a, summary, label')
    ) {
      event.preventDefault();
      return;
    }
    if (missing) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (host === 'plugin') {
      startMidiDrag(dragIdsForRow(item.id, selectedIds));
      return;
    }
    startMidiDrag(item.id);
  };

  return (
    <article
      className={styles.row}
      data-testid="midi-row"
      data-midi-id={item.id}
      data-playing={isPlaying ? 'true' : undefined}
      tabIndex={0}
      draggable={!missing}
      onDragStart={handleDragStart}
      onKeyDown={handleRowKeyDown}
    >
      <label className={styles.select}>
        <input
          type="checkbox"
          checked={Boolean(selected)}
          disabled={missing || typeof onToggleSelect !== 'function'}
          aria-label={'Select ' + name}
          onChange={() => onToggleSelect(item.id)}
        />
      </label>
      <button
        type="button"
        className={styles.play}
        data-testid="midi-row-preview"
        aria-label={isPlaying ? 'Stop preview' : 'Preview'}
        aria-pressed={isPlaying}
        title="Preview"
        disabled={missing}
        onClick={handlePreview}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          {isPlaying ? (
            <rect x="3.5" y="3.5" width="9" height="9" rx="1" fill="currentColor" />
          ) : (
            <path d="M4.5 2.8v10.4L13.2 8z" fill="currentColor" />
          )}
        </svg>
      </button>
      <div className={styles.nameCell}>
        <button
          type="button"
          className={styles.folder}
          aria-label="Reveal in Finder"
          title={item.path || ''}
          onClick={handleReveal}
          disabled={missing}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M1.5 4.5h5l1 1.5h7v7.5h-13z"
              fill="currentColor"
            />
          </svg>
        </button>
        <button
          type="button"
          className={styles.name}
          onClick={handleOpenDetail}
          title={item.path || name}
        >
          {name}
        </button>
        {missing && (
          <span className={styles.missing} data-testid="midi-row-missing">
            Missing
          </span>
        )}
      </div>
      <span className={styles.cell} data-label="Key">
        {formatKey(item)}
      </span>
      <span className={styles.cell} data-label="BPM">
        {formatBpm(item)}
      </span>
      <span className={styles.cell} data-label="Bars">
        {formatBars(item)}
      </span>
      <span className={styles.cell} data-label="Role">
        {midiRoleLabel(role) || '—'}
      </span>
      <span className={styles.cell} data-label="Instrument">
        {formatInstruments(item)}
      </span>
      <span className={styles.cell} data-label="Style">
        {style || '—'}
      </span>
      <label className={styles.qualityGroup}>
        <span className={styles.srOnly}>Quality</span>
        <select
          className={styles.qualitySelect}
          aria-label="Quality"
          data-testid="midi-row-quality"
          data-quality={quality}
          value={quality}
          onChange={(event) => patch({ quality: event.target.value })}
        >
          {MIDI_QUALITY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.songs} data-testid="midi-row-songs">
        {usages.slice(0, 2).map((usage) => (
          <span
            key={`${usage.kind}-${usage.songName}`}
            className={styles.badge}
            data-kind={usage.kind}
          >
            {usageBadgeLabel(usage)}
          </span>
        ))}
        {usages.length > 2 ? (
          <span className={styles.badge}>+{usages.length - 2}</span>
        ) : null}
      </div>
      <details ref={menuRef} className={styles.menu} data-testid="midi-row-menu">
        <summary aria-label="MIDI actions">⋯</summary>
        <div className={styles.menuList} role="menu">
          <button type="button" role="menuitem" onClick={handleReveal} disabled={missing}>
            Reveal in Finder
          </button>
          <button type="button" role="menuitem" onClick={handleCopyPath}>
            Copy path
          </button>
          <button type="button" role="menuitem" onClick={handleOpen} disabled={missing}>
            Open
          </button>
          <button type="button" role="menuitem" disabled>
            Drag this row into a DAW
          </button>
          <button type="button" role="menuitem" onClick={handleOpenDetail}>
            Edit notes
          </button>
          <button type="button" role="menuitem" onClick={handleOpenDetail}>
            Override fields
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              closeMenu(menuRef);
              patch({ favorite: !item.favorite });
            }}
          >
            {item.favorite ? 'Unfavorite' : 'Favorite'}
          </button>
          <button type="button" role="menuitem" onClick={() => handleUsage('used')}>
            Used…
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => handleUsage('considering')}
          >
            Considering…
          </button>
          {usages.length > 0 ? (
            <button
              type="button"
              role="menuitem"
              onClick={handleRemoveUsage}
            >
              Remove from song…
            </button>
          ) : null}
          <button type="button" role="menuitem" onClick={handleRemove}>
            Remove from library
          </button>
        </div>
      </details>
    </article>
  );
}

function sameRow(prev, next) {
  return (
    prev.item === next.item &&
    prev.onPatch === next.onPatch &&
    prev.onRemove === next.onRemove &&
    prev.onOpenDetail === next.onOpenDetail &&
    isRowPlaying(prev.player, prev.item) === isRowPlaying(next.player, next.item)
  );
}

function isRowPlaying(player, item) {
  if (!player || !item) return false;
  if (player.playingId !== item.id) return false;
  return player.status === 'playing' || player.status === 'loading';
}

export default memo(MidiRow, sameRow);
