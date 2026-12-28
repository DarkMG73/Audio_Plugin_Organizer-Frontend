import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './MidiDetailDialog.module.css';
import {
  MIDI_KEY_MODE_OPTIONS,
  MIDI_KEY_OPTIONS,
  MIDI_QUALITY_OPTIONS,
  MIDI_ROLE_OPTIONS,
  MIDI_STYLE_OPTIONS,
} from '../../data/midiOptions';
import { effectiveMidiField } from '../../Hooks/midi/filterMidiList';
import {
  applyMidiUsage,
  fieldSourceLabel,
  removeMidiUsage,
  setMidiOverride,
} from '../../Hooks/midi/midiUsages';
import { copyMidiPath, showMidiInFolder } from '../../Hooks/midi/midiIpc';
import { appAlert, appPrompt } from '../../UI/Dialog/appDialog';

export const NOTES_DEBOUNCE_MS = 400;

function fileFallback(item) {
  const pathValue = String((item && item.path) || '');
  const parts = pathValue.split(/[/\\]/);
  return parts[parts.length - 1] || 'Untitled MIDI';
}

function Field({ label, hint, children }) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>
        {label}
        {hint ? <em>{hint}</em> : null}
      </span>
      {children}
    </label>
  );
}

function MidiDetailDialog({ item, songNames, onPatch, onClose }) {
  const panelRef = useRef(null);
  const itemId = item && item.id;
  const [notes, setNotes] = useState(item && item.notes ? item.notes : '');
  const [draft, setDraft] = useState(() => overrideDraft(item));

  const handleClose = useCallback(() => {
    if (typeof onClose === 'function') onClose();
  }, [onClose]);

  useEffect(() => {
    setNotes(item && item.notes ? item.notes : '');
    setDraft(overrideDraft(item));
  }, [itemId]);

  useEffect(() => {
    if (!itemId) return undefined;
    const current = item && item.notes ? item.notes : '';
    if (notes === current) return undefined;
    const handle = setTimeout(() => {
      if (typeof onPatch === 'function') onPatch(itemId, { notes });
    }, NOTES_DEBOUNCE_MS);
    return () => clearTimeout(handle);
  }, [itemId, notes, onPatch]);

  useEffect(() => {
    if (panelRef.current && typeof panelRef.current.focus === 'function') {
      panelRef.current.focus();
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  if (!item) return null;

  const name = effectiveMidiField(item, 'name') || fileFallback(item);
  const quality = effectiveMidiField(item, 'quality') || 'possibility';
  const usages = Array.isArray(item.usages) ? item.usages : [];
  const names = Array.isArray(songNames) ? songNames : [];
  const missing = Boolean(item.missing);

  const patch = (next) => {
    if (typeof onPatch === 'function') onPatch(item.id, next);
  };

  const saveOverrides = () => {
    const overrides = {};
    Object.keys(draft).forEach((key) => {
      const value = draft[key];
      if (value == null || value === '') return;
      if (key === 'bpm' || key === 'barCount') {
        const numeric = Number(value);
        if (!Number.isFinite(numeric)) return;
        overrides[key] = numeric;
        return;
      }
      if (key === 'instruments') {
        const list = String(value)
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean);
        if (list.length > 0) overrides.instruments = list;
        return;
      }
      overrides[key] = value;
    });
    patch({ overrides });
  };

  const clearOverride = (key) => {
    setDraft((prev) => ({ ...prev, [key]: '' }));
    patch({ overrides: setMidiOverride(item.overrides, key, '') });
  };

  const markUsage = async (kind) => {
    const title = kind === 'used' ? 'Mark as Used' : 'Mark as Considering';
    const prompt = await appPrompt(
      'Name the song',
      usages[0] && usages[0].songName ? usages[0].songName : '',
      { title, label: 'Song', suggestions: names },
    );
    if (prompt.canceled) return;
    const songName = String(prompt.result || '').trim();
    if (!songName) return;
    patch({ usages: applyMidiUsage(usages, kind, songName) });
  };

  const dialog = (
    <div className={styles.root} data-testid="midi-detail-dialog">
      <button
        type="button"
        className={styles.backdrop}
        aria-label="Close MIDI details"
        onClick={handleClose}
      />
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="midi-detail-title"
        tabIndex={-1}
      >
        <header className={styles.hero}>
          <p className={styles.kicker}>MIDI file</p>
          <h2 id="midi-detail-title" className={styles.title}>
            {name}
          </h2>
          <p className={styles.path} title={item.path || ''}>
            {item.path || 'No path'}
          </p>
          <div className={styles.heroActions}>
            <button
              type="button"
              onClick={() => showMidiInFolder(item.id)}
              disabled={missing}
            >
              Reveal in Finder
            </button>
            <button type="button" onClick={() => copyMidiPath(item.path)}>
              Copy path
            </button>
            <button
              type="button"
              onClick={() => patch({ favorite: !item.favorite })}
            >
              {item.favorite ? 'Unfavorite' : 'Favorite'}
            </button>
          </div>
        </header>
        <div className={styles.body}>
          <section>
            <h3 id="midi-detail-quality-heading">Quality</h3>
            <select
              className={styles.qualitySelect}
              aria-labelledby="midi-detail-quality-heading"
              data-testid="midi-detail-quality"
              value={quality}
              onChange={(event) => patch({ quality: event.target.value })}
            >
              {MIDI_QUALITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </section>
          <section>
            <h3>Notes</h3>
            <textarea
              className={styles.notes}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={5}
              data-testid="midi-detail-notes"
            />
          </section>
          <section>
            <h3>Song</h3>
            <ul className={styles.usageList}>
              {usages.length === 0 ? (
                <li>Unused</li>
              ) : (
                usages.map((usage) => (
                  <li
                    key={`${usage.kind}-${usage.songName}`}
                    className={styles.usageItem}
                  >
                    <span>
                      {usage.kind === 'used' ? 'Used' : 'Considering'} ·{' '}
                      {usage.songName}
                    </span>
                    <button
                      type="button"
                      className={styles.usageRemove}
                      data-testid="midi-detail-remove-usage"
                      aria-label={`Remove from ${usage.songName}`}
                      onClick={() =>
                        patch({
                          usages: removeMidiUsage(usages, usage.songName),
                        })
                      }
                    >
                      Remove
                    </button>
                  </li>
                ))
              )}
            </ul>
            <div className={styles.heroActions}>
              <button type="button" onClick={() => markUsage('used')}>
                Used…
              </button>
              <button type="button" onClick={() => markUsage('considering')}>
                Considering…
              </button>
            </div>
          </section>
          <section>
            <h3>Overrides</h3>
            <p className={styles.hint}>
              Parsed facts stay on the file. Overrides only change how this
              library shows the row.
            </p>
            <div className={styles.overrideGrid}>
              <Field label="Name" hint={fieldSourceLabel(item, 'name')}>
                <input
                  value={draft.name}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, name: event.target.value }))
                  }
                />
              </Field>
              <Field label="Key" hint={fieldSourceLabel(item, 'key')}>
                <select
                  value={draft.key}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, key: event.target.value }))
                  }
                >
                  <option value="">Parsed</option>
                  {MIDI_KEY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Mode" hint={fieldSourceLabel(item, 'keyMode')}>
                <select
                  value={draft.keyMode}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      keyMode: event.target.value,
                    }))
                  }
                >
                  <option value="">Parsed</option>
                  {MIDI_KEY_MODE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="BPM" hint={fieldSourceLabel(item, 'bpm')}>
                <input
                  type="number"
                  min="1"
                  max="400"
                  value={draft.bpm}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, bpm: event.target.value }))
                  }
                />
              </Field>
              <Field label="Bars" hint={fieldSourceLabel(item, 'barCount')}>
                <input
                  type="number"
                  min="1"
                  value={draft.barCount}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      barCount: event.target.value,
                    }))
                  }
                />
              </Field>
              <Field label="Role" hint={fieldSourceLabel(item, 'role')}>
                <select
                  value={draft.role}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, role: event.target.value }))
                  }
                >
                  <option value="">Parsed</option>
                  {MIDI_ROLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Instruments"
                hint={fieldSourceLabel(item, 'instruments')}
              >
                <input
                  value={draft.instruments}
                  onChange={(event) =>
                    setDraft((prev) => ({
                      ...prev,
                      instruments: event.target.value,
                    }))
                  }
                  placeholder="piano, keys"
                />
              </Field>
              <Field label="Style" hint={fieldSourceLabel(item, 'style')}>
                <select
                  value={draft.style}
                  onChange={(event) =>
                    setDraft((prev) => ({ ...prev, style: event.target.value }))
                  }
                >
                  <option value="">Parsed</option>
                  {MIDI_STYLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className={styles.heroActions}>
              <button type="button" onClick={saveOverrides}>
                Save overrides
              </button>
              <button type="button" onClick={() => clearOverride('name')}>
                Clear name override
              </button>
            </div>
          </section>
        </div>
        <footer className={styles.footer}>
          <button type="button" onClick={handleClose}>
            Close
          </button>
        </footer>
      </div>
    </div>
  );

  if (typeof document === 'undefined' || !document.body) return dialog;
  return createPortal(dialog, document.body);
}

function overrideDraft(item) {
  const overrides =
    item && item.overrides && typeof item.overrides === 'object'
      ? item.overrides
      : {};
  const instruments = overrides.instruments;
  return {
    name: overrides.name ? String(overrides.name) : '',
    key: overrides.key ? String(overrides.key) : '',
    keyMode: overrides.keyMode ? String(overrides.keyMode) : '',
    bpm:
      overrides.bpm == null || overrides.bpm === ''
        ? ''
        : String(overrides.bpm),
    barCount:
      overrides.barCount == null || overrides.barCount === ''
        ? ''
        : String(overrides.barCount),
    role: overrides.role ? String(overrides.role) : '',
    instruments: Array.isArray(instruments)
      ? instruments.join(', ')
      : instruments
        ? String(instruments)
        : '',
    style: overrides.style ? String(overrides.style) : '',
  };
}

export default MidiDetailDialog;
