import styles from './ScanResultsList.module.css';
import { preferHttpsUrl } from '../../Hooks/utility';

const statusLabel = {
  inLibrary: 'In library',
  inCatalog: 'In catalog',
  new: 'New',
};

function Thumb({ row }) {
  const catalogPhoto =
    row.catalogMatch && row.catalogMatch.photoURL
      ? row.catalogMatch.photoURL
      : row.libraryMatch && row.libraryMatch.photoURL
        ? row.libraryMatch.photoURL
        : '';
  const src =
    row.hit && row.hit.iconDataUrl
      ? row.hit.iconDataUrl
      : catalogPhoto
        ? preferHttpsUrl(catalogPhoto)
        : '';
  if (!src) {
    return <span className={styles.thumbFallback} aria-hidden="true" />;
  }
  return <img className={styles.thumb} src={src} alt="" />;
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
  wavesDetected,
  onBrowseCatalog,
}) => {
  const selectedSet = new Set(selectedIds || []);
  const selectedCount = selectedIds ? selectedIds.length : 0;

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
      <ul className={styles.list}>
        {rows.map((row) => {
          const name = (row.hit && row.hit.name) || 'Untitled';
          const company = (row.hit && row.hit.company) || '';
          const checked = selectedSet.has(row.id);
          return (
            <li
              key={row.id}
              className={
                styles.row +
                (row.status === 'inLibrary' || row.ignored
                  ? ' ' + styles.rowMuted
                  : '')
              }
            >
              <label className={styles.rowMain}>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={row.status === 'inLibrary' || row.ignored}
                  onChange={() => onToggleSelected(row.id)}
                  aria-label={'Select ' + name}
                />
                <Thumb row={row} />
                <span className={styles.meta}>
                  <span className={styles.name}>{name}</span>
                  <span className={styles.sub}>
                    {company}
                    {company && row.formatLabel ? ' · ' : ''}
                    {row.formatLabel}
                  </span>
                </span>
                <span
                  className={
                    styles.badge +
                    ' ' +
                    styles['badge-' + (row.ignored ? 'ignored' : row.status)]
                  }
                >
                  {row.ignored ? 'Ignored' : statusLabel[row.status] || row.status}
                </span>
              </label>
              {row.ignored ? (
                <button
                  type="button"
                  className={styles.ignoreBtn}
                  onClick={() => onUnignore && onUnignore(row)}
                >
                  Unignore
                </button>
              ) : (
                row.status !== 'inLibrary' && (
                  <button
                    type="button"
                    className={styles.ignoreBtn}
                    onClick={() => onIgnore && onIgnore(row)}
                  >
                    Ignore
                  </button>
                )
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ScanResultsList;
