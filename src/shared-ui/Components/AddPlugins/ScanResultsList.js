import { useMemo, useState } from 'react';
import styles from './ScanResultsList.module.css';
import { preferHttpsUrl } from '../../Hooks/utility';
import { normalizePickerLayout, scanRowAsTool } from './pickerLayout';
import PickerLayoutToggle from './PickerLayoutToggle';
import PickerCardGrid from './PickerCardGrid';
import PickerDenseList from './PickerDenseList';
import PluginSortSelect from './PluginSortSelect';
import AddToLibraryBar from './AddToLibraryBar';
import { DEFAULT_PLUGIN_SORT, sortPlugins } from './pluginSort';

function scanBadge(row) {
  if (row.ignored) return { badge: 'Ignored', badgeKind: 'ignored' };
  if (row.status === 'inLibrary') {
    return { badge: 'In library', badgeKind: 'inLibrary' };
  }
  if (row.status === 'new') return { badge: 'New', badgeKind: 'new' };
  return { badge: '', badgeKind: '' };
}

function scanRowThumbSrc(row) {
  const catalogPhoto =
    row.catalogMatch && row.catalogMatch.photoURL
      ? row.catalogMatch.photoURL
      : row.libraryMatch && row.libraryMatch.photoURL
        ? row.libraryMatch.photoURL
        : '';
  if (row.hit && row.hit.iconDataUrl) return row.hit.iconDataUrl;
  if (catalogPhoto) return preferHttpsUrl(catalogPhoto);
  return '';
}

function scanPickItems({
  rows,
  selectedSet,
  onIgnore,
  onUnignore,
}) {
  return rows.map((row) => {
    const name = (row.hit && row.hit.name) || 'Untitled';
    const tool = scanRowAsTool(row);
    const muted = row.status === 'inLibrary' || row.ignored;
    const disabled = muted;
    const { badge, badgeKind } = scanBadge(row);
    const extra = row.ignored
      ? onUnignore
        ? { label: 'Unignore', onClick: () => onUnignore(row) }
        : null
      : row.status !== 'inLibrary' && onIgnore
        ? { label: 'Ignore', onClick: () => onIgnore(row) }
        : null;
    return {
      id: row.id,
      tool,
      name,
      company: tool.company || '',
      sub: row.formatLabel || '',
      thumbSrc: scanRowThumbSrc(row),
      selected: selectedSet.has(row.id),
      disabled,
      muted,
      overlayLabel: row.ignored
        ? 'Ignored'
        : row.status === 'inLibrary'
          ? 'In library'
          : 'Add',
      badge,
      badgeKind,
      extra,
    };
  });
}

const ScanResultsList = ({
  rows,
  summary,
  query,
  onQueryChange,
  hideInstalled,
  onHideInstalledChange,
  hideIgnored,
  onHideIgnoredChange,
  onIgnore,
  onUnignore,
  selectedIds,
  onToggleSelected,
  onSelectVisibleNew,
  onClearSelected,
  onAddSelected,
  saving = false,
  message = '',
  wavesDetected,
  onBrowseCatalog,
  layout = 'list',
  onLayoutChange,
}) => {
  const selectedSet = new Set(selectedIds || []);
  const selectedCount = selectedIds ? selectedIds.length : 0;
  const pickerLayout = normalizePickerLayout(layout);
  const [sort, setSort] = useState(DEFAULT_PLUGIN_SORT);
  const sortedRows = useMemo(
    () => sortPlugins(rows, sort, { allowNewFirst: true }),
    [rows, sort],
  );
  const pickItems = scanPickItems({
    rows: sortedRows,
    selectedSet,
    onIgnore,
    onUnignore,
  });

  return (
    <div className={styles.wrap}>
      {summary && (
        <p className={styles.summary} data-testid="scan-summary">
          <strong>{summary.newCount}</strong> new
          {' · '}
          <strong>{summary.inLibraryCount}</strong> already in My library
          {summary.ignoredCount > 0 && (
            <>
              {' · '}
              <strong>{summary.ignoredCount}</strong> ignored
            </>
          )}
        </p>
      )}
      {wavesDetected && (
        <p className={styles.note}>
          Waves plugins were skipped.{' '}
          {onBrowseCatalog && (
            <button type="button" className={styles.textBtn} onClick={onBrowseCatalog}>
              Browse catalog
            </button>
          )}
        </p>
      )}
      <div className={styles.toolbar}>
        <input
          className={styles.search}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Filter results"
          aria-label="Filter scan results"
        />
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={hideInstalled}
            onChange={(event) => onHideInstalledChange(event.target.checked)}
          />
          Hide plugins I already have
        </label>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={hideIgnored}
            onChange={(event) => onHideIgnoredChange(event.target.checked)}
          />
          Hide ignored
        </label>
        <PluginSortSelect
          value={sort}
          onChange={setSort}
          includeNewFirst
        />
        <PickerLayoutToggle value={pickerLayout} onChange={onLayoutChange} />
      </div>
      <div className={styles.actions}>
        <button type="button" onClick={onSelectVisibleNew}>
          Select all new
        </button>
        <button type="button" onClick={onClearSelected}>
          Clear
        </button>
        <span className={styles.selectedCount}>
          {selectedCount} selected
        </span>
      </div>
      {rows.length === 0 && (
        <p className={styles.empty} data-testid="scan-empty">
          {hideInstalled
            ? 'No new plugins on this Mac. Turn off “Hide plugins I already have” to see what is already in My library.'
            : 'No plugins found in the scanned folders.'}
        </p>
      )}
      {rows.length > 0 && (
        <div className={styles.results}>
          {pickerLayout === 'list' ? (
            <PickerDenseList items={pickItems} onToggle={onToggleSelected} />
          ) : (
            <>
              <p className={styles.checkHeading}>
                Check plugins to add to My library
              </p>
              <PickerCardGrid items={pickItems} onToggle={onToggleSelected} />
            </>
          )}
        </div>
      )}
      <AddToLibraryBar
        selectedCount={selectedCount}
        saving={saving}
        onAdd={onAddSelected}
        message={message}
      />
    </div>
  );
};

export default ScanResultsList;
