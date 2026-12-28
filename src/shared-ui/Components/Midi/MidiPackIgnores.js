import { useState } from 'react';
import styles from './MidiPackIgnores.module.css';
import { displayMidiName } from '../../Hooks/midi/filterMidiList';
import {
  SYSTEM_PACK_FOLDER_LABELS,
  customIgnoredPackNames,
  normalizePackName,
} from '../../Hooks/midi/midiPacks';

function MidiPackIgnores({ packIgnores, libraryNames }) {
  const [draft, setDraft] = useState('');
  if (!packIgnores) return null;
  const rules = packIgnores.rules || { extra: [], allowed: [] };
  const extraKeys = new Set(
    (rules.extra || []).map((name) => normalizePackName(name)),
  );
  const allowedKeys = new Set(
    (rules.allowed || []).map((name) => normalizePackName(name)),
  );
  const names = Array.isArray(libraryNames) ? libraryNames : [];
  const customNames = customIgnoredPackNames(rules, names);

  const addDraft = (event) => {
    event.preventDefault();
    const value = draft.trim();
    if (!value) return;
    packIgnores.addExtra(value);
    setDraft('');
  };

  return (
    <details className={styles.wrap} data-testid="midi-pack-ignores">
      <summary className={styles.button}>Not packs</summary>
      <div className={styles.panel}>
        <p className={styles.help}>
          Folder names in this list are hidden from Pack filters and grouping.
          Search still finds files in those folders.
        </p>
        <form className={styles.addRow} onSubmit={addDraft}>
          <label className={styles.addLabel}>
            Add a folder name
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="MIDI, Loops, Key…"
              data-testid="midi-pack-ignore-input"
            />
          </label>
          <button type="submit" className={styles.addBtn}>
            Add
          </button>
        </form>
        {names.length > 0 ? (
          <div className={styles.section}>
            <h3 className={styles.heading}>Folders in this library</h3>
            <ul className={styles.list}>
              {names.map((name) => {
                const ignored = extraKeys.has(normalizePackName(name));
                const id = 'midi-pack-lib-' + normalizePackName(name);
                return (
                  <li key={id}>
                    <label className={styles.option} htmlFor={id}>
                      <input
                        id={id}
                        type="checkbox"
                        aria-label={'Not a pack: ' + displayMidiName(name)}
                        checked={ignored}
                        onChange={() =>
                          ignored
                            ? packIgnores.removeExtra(name)
                            : packIgnores.addExtra(name)
                        }
                      />
                      <span>{displayMidiName(name)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
        {customNames.length > 0 ? (
          <div className={styles.section}>
            <h3 className={styles.heading}>Added names</h3>
            <ul className={styles.list}>
              {customNames.map((name) => (
                <li key={normalizePackName(name)} className={styles.customRow}>
                  <span>{displayMidiName(name)}</span>
                  <button
                    type="button"
                    className={styles.removeBtn}
                    onClick={() => packIgnores.removeExtra(name)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <details className={styles.systemDetails}>
          <summary>System folders</summary>
          <p className={styles.help}>
            Uncheck a name to allow it as a Pack.
          </p>
          <ul className={styles.list}>
            {SYSTEM_PACK_FOLDER_LABELS.map((name) => {
              const ignored = !allowedKeys.has(normalizePackName(name));
              const id = 'midi-pack-sys-' + normalizePackName(name);
              return (
                <li key={id}>
                  <label className={styles.option} htmlFor={id}>
                    <input
                      id={id}
                      type="checkbox"
                      aria-label={'Not a pack: ' + displayMidiName(name)}
                      checked={ignored}
                      onChange={() =>
                        ignored
                          ? packIgnores.allowSystem(name)
                          : packIgnores.ignoreSystem(name)
                      }
                    />
                    <span>{displayMidiName(name)}</span>
                  </label>
                </li>
              );
            })}
          </ul>
        </details>
      </div>
    </details>
  );
}

export default MidiPackIgnores;
