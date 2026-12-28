import { useEffect, useRef } from 'react';
import styles from './MidiSearch.module.css';
import {
  MIDI_GROUP_BY_OPTIONS,
  MIDI_SORT_OPTIONS,
} from '../../data/midiOptions';
import { libraryPackFolderNames } from '../../Hooks/midi/midiPacks';
import MidiPackIgnores from './MidiPackIgnores';

function MidiSearch({ filters, packIgnores, items }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (!filters) return undefined;
    const onKeyDown = (event) => {
      const key = event.key;
      const isSearchChord =
        (event.metaKey || event.ctrlKey) && key.toLowerCase() === 'k';
      const isSlash =
        key === '/' &&
        event.target.tagName !== 'INPUT' &&
        event.target.tagName !== 'TEXTAREA';
      if (!isSearchChord && !isSlash) return;
      event.preventDefault();
      if (inputRef.current) inputRef.current.focus();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filters]);

  if (!filters) return null;

  const countLabel = filters.filtersOn
    ? `${filters.visibleCount} of ${filters.totalCount}`
    : `${filters.totalCount}`;
  const fileWord = filters.totalCount === 1 ? 'MIDI file' : 'MIDI files';

  return (
    <div className={styles.wrap} data-testid="midi-search">
      <div className={styles.primaryRow}>
        <div className={styles.searchCluster}>
          <label className={styles.srOnly} htmlFor="midi-find-input">
            Find a MIDI
          </label>
          <input
            id="midi-find-input"
            ref={inputRef}
            className={styles.searchInput}
            type="search"
            placeholder="Find a MIDI"
            value={filters.searchQuery}
            onChange={(event) => filters.setSearchQuery(event.target.value)}
          />
          {filters.searchQuery ? (
            <button
              type="button"
              className={styles.clearSearch}
              onClick={() => filters.setSearchQuery('')}
              aria-label="Clear search"
            >
              ×
            </button>
          ) : null}
        </div>
        <p className={styles.count} data-testid="midi-search-count">
          {countLabel} {fileWord}
        </p>
      </div>
      <div className={styles.controls}>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={Boolean(filters.hideLowQuality)}
            onChange={(event) =>
              filters.setHideLowQuality(event.target.checked)
            }
          />
          Hide Low Quality
        </label>
        <label className={styles.selectWrap}>
          Group
          <select
            value={filters.groupBy}
            onChange={(event) => filters.setGroupBy(event.target.value)}
            data-testid="midi-group-by"
          >
            {MIDI_GROUP_BY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.selectWrap}>
          Sort
          <select
            value={filters.sortBy}
            onChange={(event) => filters.setSortBy(event.target.value)}
            data-testid="midi-sort-by"
          >
            {MIDI_SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <MidiPackIgnores
          packIgnores={packIgnores}
          libraryNames={libraryPackFolderNames(
            items,
            packIgnores && packIgnores.rules,
          )}
        />
      </div>
    </div>
  );
}

export default MidiSearch;
