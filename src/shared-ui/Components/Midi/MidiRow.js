import { memo, useRef } from 'react';
import styles from './MidiRow.module.css';
import {
  MIDI_QUALITY_OPTIONS,
  midiQualityLabel,
  midiRoleLabel,
} from '../../data/midiOptions';
import { effectiveMidiField } from '../../Hooks/midi/filterMidiList';
import {
  applyMidiUsage,
  usageBadgeLabel,
} from '../../Hooks/midi/midiUsages';
import {
  copyMidiPath,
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

function MidiRow({ item, songNames, onPatch, onRemove, onOpenDetail }) {
  const menuRef = useRef(null);
  if (!item) return null;
  const name = effectiveMidiField(item, 'name') || fileFallback(item);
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
    startMidiDrag(item.id);
  };

  return (
    <article
      className={styles.row}
      data-testid="midi-row"
      data-midi-id={item.id}
      draggable={!missing}
      onDragStart={handleDragStart}
    >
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
      <div
        className={styles.qualityGroup}
        role="radiogroup"
        aria-label="Quality"
        data-testid="midi-row-quality"
      >
        {MIDI_QUALITY_OPTIONS.map((option) => (
          <label
            key={option.value}
            className={styles.qualityOption}
            data-quality={option.value}
            data-selected={quality === option.value ? 'true' : 'false'}
          >
            <input
              type="radio"
              name={`midi-quality-${item.id}`}
              value={option.value}
              checked={quality === option.value}
              onChange={() => patch({ quality: option.value })}
            />
            {option.label}
          </label>
        ))}
      </div>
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
          <button type="button" role="menuitem" onClick={handleRemove}>
            Remove from library
          </button>
        </div>
      </details>
      <span className={styles.srOnly}>{midiQualityLabel(quality)}</span>
    </article>
  );
}

function sameRow(prev, next) {
  return (
    prev.item === next.item &&
    prev.onPatch === next.onPatch &&
    prev.onRemove === next.onRemove &&
    prev.onOpenDetail === next.onOpenDetail
  );
}

export default memo(MidiRow, sameRow);
