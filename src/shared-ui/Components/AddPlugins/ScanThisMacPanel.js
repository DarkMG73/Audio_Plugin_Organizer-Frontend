import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import usePluginScan from '../../Hooks/usePluginScan';
import ScanResultsList from './ScanResultsList';
import styles from './AddPluginsSheet.module.css';

const ScanThisMacPanel = ({ enabled, onBrowseCatalog, layout, onLayoutChange }) => {
  const scan = usePluginScan({ enabled, autoScan: true });

  return (
    <div className={styles.scanPanel}>
      <div className={styles.scanHeader}>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => scan.runScan({ useDefaults: true })}
          disabled={scan.status === 'scanning'}
        >
          {scan.status === 'scanning' ? 'Scanning…' : 'Scan this Mac'}
        </button>
        <button
          type="button"
          className={styles.textLink}
          onClick={() => scan.setShowOptions(!scan.showOptions)}
        >
          {scan.showOptions ? 'Hide scan options' : 'Scan options'}
        </button>
      </div>

      {scan.showOptions && (
        <div className={styles.scanOptions} data-testid="scan-options">
          <p className={styles.optionsHelp}>
            Standard AU / VST / VST3 / AAX / CLAP folders are scanned
            automatically. Add extra folders if you keep plugins somewhere else.
          </p>
          {Object.keys(scan.folders).map((key, index) => (
            <div key={key} className={styles.folderRow}>
              <label htmlFor={'scan-folder-' + key}>
                Folder {index + 1}
              </label>
              <input
                id={'scan-folder-' + key}
                type="text"
                readOnly
                value={scan.folders[key] || ''}
              />
              <button type="button" onClick={() => scan.browseFolder(key)}>
                Browse
              </button>
              <button type="button" onClick={() => scan.removeFolder(key)}>
                Remove
              </button>
            </div>
          ))}
          <div className={styles.folderActions}>
            <button type="button" onClick={scan.addFolder}>
              Add plugin folder
            </button>
            {scan.foldersDirty && (
              <button type="button" className={styles.primaryBtn} onClick={scan.saveFolders}>
                Save folders
              </button>
            )}
            <button
              type="button"
              onClick={() => scan.runScan({ useDefaults: false })}
              disabled={scan.status === 'scanning'}
            >
              Scan these folders
            </button>
          </div>
        </div>
      )}

      {scan.status === 'scanning' && (
        <div data-testid="scan-progress">
          <p className={styles.optionsHelp}>Looking in your plugin folders…</p>
          <BarLoader />
        </div>
      )}

      {scan.status === 'error' && (
        <p className={styles.scanError} role="alert">
          {scan.errorMessage}
        </p>
      )}

      {scan.status === 'ready' && (
        <ScanResultsList
          rows={scan.visibleRows}
          summary={scan.summary}
          query={scan.query}
          onQueryChange={scan.setQuery}
          hideInstalled={scan.hideInstalled}
          onHideInstalledChange={scan.setHideInstalled}
          hideIgnored={scan.hideIgnored}
          onHideIgnoredChange={scan.setHideIgnored}
          onIgnore={scan.ignoreRow}
          onUnignore={scan.unignoreRow}
          selectedIds={scan.selectedIds}
          onToggleSelected={scan.toggleSelected}
          onSelectVisibleNew={scan.selectVisibleNew}
          onClearSelected={scan.clearSelected}
          onAddSelected={scan.addSelected}
          saving={scan.saving}
          message={scan.message}
          wavesDetected={scan.wavesDetected}
          onBrowseCatalog={onBrowseCatalog}
          layout={layout}
          onLayoutChange={onLayoutChange}
        />
      )}
    </div>
  );
};

export default ScanThisMacPanel;
