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
            Music, Documents, and Desktop are scanned when they exist. Add extra
            folders if your MIDI packs live somewhere else.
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
        </p>
      )}
    </div>
  );
};

export default MidiScanPanel;
