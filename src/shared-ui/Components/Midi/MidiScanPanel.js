import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import { MIDI_SCAN_PAUSE_BUTTON_MS } from '../../Hooks/midi/useMidiScan';
import { displayMidiName } from '../../Hooks/midi/filterMidiList';
import { folderLabelFromPath, groupFilesByFolder } from './midiScanReview';
import styles from './MidiScanPanel.module.css';

const busyStatuses = ['scanning', 'parsing', 'paused'];

function emptyReview() {
  return {
    files: [],
    finishedFolders: [],
    remainingFolders: [],
    partialFolder: '',
    saved: false,
    added: 0,
    updated: 0,
    missing: 0,
  };
}

function ReviewActions({ scan }) {
  return (
    <div className={styles.reviewActions}>
      <button
        type="button"
        className={styles.secondaryBtn}
        onClick={scan.saveScan}
      >
        Save current list
      </button>
      <button
        type="button"
        className={styles.primaryBtn}
        onClick={scan.continueScan}
      >
        Continue the search
      </button>
    </div>
  );
}

function folderList(title, folders, testId, emptyLabel, partialFolder) {
  const items = Array.isArray(folders) ? folders : [];
  return (
    <div className={styles.reviewBlock}>
      <h3 className={styles.reviewHeading}>{title}</h3>
      {items.length === 0 ? (
        <p className={styles.optionsHelp}>{emptyLabel}</p>
      ) : (
        <ul className={styles.folderList} data-testid={testId}>
          {items.map((folder) => (
            <li key={folder} title={folder} className={styles.folderListItem}>
              <span className={styles.folderLabel}>
                {folderLabelFromPath(folder)}
              </span>
              {partialFolder && folder === partialFolder ? (
                <span className={styles.partialNote}>Partially searched</span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FileReviewTable({ files }) {
  const groups = groupFilesByFolder(files);
  if (groups.length === 0) {
    return <p className={styles.optionsHelp}>No MIDI files found yet.</p>;
  }
  return (
    <div className={styles.fileTable} data-testid="midi-scan-review-files">
      <div className={styles.fileTableHead}>
        <span>Name</span>
        <span>File</span>
      </div>
      {groups.map((group) => (
        <details key={group.folderPath} className={styles.fileGroup}>
          <summary className={styles.fileGroupHeading} title={group.folderPath}>
            <span>{group.folderLabel}</span>
            <span className={styles.fileGroupCount}>{group.files.length}</span>
          </summary>
          {group.files.map((file) => (
            <div
              key={file.path || file.fileName}
              className={styles.fileRow}
              title={file.path}
            >
              <span className={styles.fileName}>
                {displayMidiName(file.name || file.fileName)}
              </span>
              <span className={styles.fileFileName}>{file.fileName}</span>
            </div>
          ))}
        </details>
      ))}
    </div>
  );
}

const MidiScanPanel = ({ scan }) => {
  if (!scan) return null;
  const busy = busyStatuses.includes(scan.status);
  const elapsedMs = scan.progress ? Number(scan.progress.elapsedMs) || 0 : 0;
  const showPauseButton =
    scan.status === 'scanning' && elapsedMs >= MIDI_SCAN_PAUSE_BUTTON_MS;
  const paused = scan.status === 'paused';
  const review = paused ? scan.review || emptyReview() : scan.review;
  const reviewFiles = review && Array.isArray(review.files) ? review.files : [];

  return (
    <div className={styles.scanPanel} data-testid="midi-scan-panel">
      <div className={styles.scanHeader}>
        {paused ? (
          <ReviewActions scan={scan} />
        ) : (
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
        )}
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

      {scan.status === 'scanning' || scan.status === 'parsing' ? (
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
          {showPauseButton && (
            <div
              className={styles.pauseOffer}
              data-testid="midi-scan-pause-offer"
            >
              <p className={styles.optionsHelp}>
                You can pause MIDI search and resume later. Pausing keeps the
                files found so far so you can review them, then continue from
                the remaining folders.
              </p>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={scan.pauseScan}
              >
                Pause MIDI Search
              </button>
            </div>
          )}
          <BarLoader />
        </div>
      ) : null}

      {paused && (
        <div className={styles.reviewPanel} data-testid="midi-scan-review">
          <p className={styles.optionsHelp}>
            Search is paused. Review the MIDI files found so far, then save this
            list or continue the search from the remaining folders.
          </p>
          {review && review.saved ? (
            <p className={styles.scanSummary} role="status">
              Saved to your MIDI library. Added {review.added || 0}, updated{' '}
              {review.updated || 0}, missing {review.missing || 0}. You can
              still continue the search.
            </p>
          ) : null}

          <div className={styles.reviewBlock}>
            <h3 className={styles.reviewHeading}>
              MIDI files found ({reviewFiles.length})
            </h3>
            <FileReviewTable files={reviewFiles} />
          </div>

          {folderList(
            'Folders finished',
            review ? review.finishedFolders : [],
            'midi-scan-finished-folders',
            'No folders have finished yet.',
          )}
          {folderList(
            'Folders still to search',
            review ? review.remainingFolders : [],
            'midi-scan-remaining-folders',
            'No folders left to search.',
            review ? review.partialFolder : '',
          )}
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
