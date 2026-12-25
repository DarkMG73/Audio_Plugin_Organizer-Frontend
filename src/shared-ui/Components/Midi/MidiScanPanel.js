import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import styles from './MidiScanPanel.module.css';

const busyStatuses = ['scanning', 'parsing'];

const MidiScanPanel = ({ scan }) => {
  if (!scan) return null;
  const busy = busyStatuses.includes(scan.status);

  return (
    <div className={styles.scanPanel} data-testid="midi-scan-panel">
      <div className={styles.scanHeader}>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => scan.runScan({ useDefaults: true })}
          disabled={busy}
        >
          {scan.status === 'scanning'
            ? 'Scanning…'
            : scan.status === 'parsing'
              ? 'Parsing…'
              : 'Scan Music, Documents, Desktop'}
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
        <div className={styles.scanOptions} data-testid="midi-scan-options">
          <p className={styles.optionsHelp}>
            Music, Documents, and Desktop are scanned when they exist. Apple
            Music media libraries, app bundles, and hidden folders are skipped.
            Add a specific pack folder for a tighter scan.
          </p>
          {Object.keys(scan.folders).map((key, index) => (
            <div key={key} className={styles.folderRow}>
              <label htmlFor={'midi-scan-folder-' + key}>
                Folder {index + 1}
              </label>
              <input
                id={'midi-scan-folder-' + key}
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
              Add MIDI folder
            </button>
            <button
              type="button"
              onClick={() => scan.runScan({ useDefaults: false })}
              disabled={busy}
            >
              Scan these folders
            </button>
          </div>
        </div>
      )}

      {busy && (
        <div data-testid="midi-scan-progress">
          <p className={styles.optionsHelp}>
            {scan.status === 'parsing'
              ? 'Reading MIDI files…'
              : 'Looking in your MIDI folders…'}
          </p>
          {scan.status === 'scanning' && scan.progress && (
            <div className={styles.scanLive}>
              {scan.progress.currentFolder ? (
                <p
                  className={styles.scanProgressRow}
                  title={scan.progress.currentFolder}
                  data-testid="midi-scan-current-folder"
                >
                  <span className={styles.scanProgressLabel}>Folder</span>
                  <span className={styles.scanProgressPath}>
                    {scan.progress.currentFolder}
                  </span>
                </p>
              ) : null}
              {scan.progress.currentFile ? (
                <p
                  className={styles.scanProgressRow}
                  title={scan.progress.currentFile}
                  data-testid="midi-scan-current-file"
                >
                  <span className={styles.scanProgressLabel}>File</span>
                  <span className={styles.scanProgressPath}>
                    {scan.progress.currentFile}
                  </span>
                </p>
              ) : null}
              <p
                className={styles.scanProgressMeta}
                data-testid="midi-scan-found-count"
              >
                Found {scan.progress.foundCount || 0}{' '}
                {scan.progress.foundCount === 1 ? 'MIDI file' : 'MIDI files'}
              </p>
            </div>
          )}
          <BarLoader />
        </div>
      )}

      {scan.status === 'error' && (
        <p className={styles.scanError} role="alert">
          {scan.errorMessage}
        </p>
      )}

      {scan.lastScan && !busy && (
        <p className={styles.scanSummary} role="status">
          Added {scan.lastScan.added || 0}, updated {scan.lastScan.updated || 0}
          , missing {scan.lastScan.missing || 0}.
          {scan.lastScan.truncated
            ? ' Scan stopped early so the app stays responsive. Add a specific MIDI pack folder to continue.'
            : ''}
        </p>
      )}
      {scan.lastScan &&
        Array.isArray(scan.lastScan.errors) &&
        scan.lastScan.errors.some((error) => /stopped/i.test(String(error))) && (
          <p className={styles.optionsHelp} role="status">
            {
              scan.lastScan.errors.find((error) =>
                /stopped/i.test(String(error)),
              )
            }
          </p>
        )}
    </div>
  );
};

export default MidiScanPanel;
