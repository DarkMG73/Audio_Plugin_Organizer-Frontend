import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import styles from './MidiHome.module.css';
import CardPrimaryLarge from '../../UI/Cards/CardPrimaryLarge/CardPrimaryLarge';
import CardSecondary from '../../UI/Cards/CardSecondary/CardSecondary';
import MidiScanPanel from '../../Components/Midi/MidiScanPanel';
import MidiSearch from '../../Components/Midi/MidiSearch';
import MidiFilter from '../../Components/Midi/MidiFilter';
import MidiList from '../../Components/Midi/MidiList';
import MidiDetailDialog from '../../Components/Midi/MidiDetailDialog';
import MidiSongBar from '../../Components/Midi/MidiSongBar';
import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import MobileSlideContainer from '../../UI/MobileSlideContainer/MobileSlideContainer';
import { ErrorBoundary } from '../../Components/ErrorHandling/ErrorBoundary/ErrorBoundary';
import useMidiLibrary from '../../Hooks/midi/useMidiLibrary';
import useMidiScan from '../../Hooks/midi/useMidiScan';
import useMidiFilters from '../../Hooks/midi/useMidiFilters';
import useMidiPackIgnores from '../../Hooks/midi/useMidiPackIgnores';
import useMidiPlayer from '../../Hooks/midi/useMidiPlayer';
import useMidiSong from '../../Hooks/midi/useMidiSong';
import useMidiIgnoredRoots from '../../Hooks/midi/useMidiIgnoredRoots';
import {
  midiFilesFromSelection,
  midiFilesToCopy,
} from '../../Hooks/midi/midiCopy';
import {
  applyMidiUsage,
  midiFilesAssignedToSong,
  removeMidiUsage,
} from '../../Hooks/midi/midiUsages';
import { copyMidiToFolder } from '../../Hooks/midi/midiIpc';
import { appAlert } from '../../UI/Dialog/appDialog';
import appLogo from '../../assets/logos/icon.png';

const FILTER_CARD_STYLES = {
  flexBasis: '223px',
  margin: ' 0',
  minWidth: '223px',
  maxWidth: '223px',
  width: '223px',
  position: 'sticky',
  height: 'calc(100vh - 39px)',
  overflowY: 'auto',
  top: '38px',
  paddingBottom: '7em',
  borderRadius: 'var(--apo-radius-md) var(--apo-radius-md) 0 0',
};

function handleDesktopDownload(url) {
  if (!url) return;
  const link = document.createElement('a');
  link.target = '_blank';
  link.rel = 'noreferrer';
  link.href = url;
  link.click();
}

const MidiHome = ({ appVersions, isDesktopApp, host }) => {
  const midiHost =
    host === 'plugin' ? 'plugin' : Boolean(isDesktopApp) ? 'desktop' : 'web';
  const desktop = midiHost === 'desktop';
  const plugin = midiHost === 'plugin';
  const hasNativeLibrary = desktop || plugin;
  const library = useMidiLibrary({ enabled: hasNativeLibrary });
  const ignoredRoots = useMidiIgnoredRoots();
  const scan = useMidiScan({
    enabled: desktop,
    ignoredRoots: ignoredRoots.roots,
  });
  const packIgnores = useMidiPackIgnores();
  const song = useMidiSong();
  const midiFilters = useMidiFilters(library.items, packIgnores.rules, song);
  const player = useMidiPlayer({
    onPlayed: (id, patch) => library.upsert(id, patch),
    songBpm: song.bpm,
  });

  useEffect(() => {
    return () => {
      player.close();
    };
  }, [player.close]);

  useEffect(() => {
    if (!plugin) return undefined;
    const onHidden = () => player.close();
    window.addEventListener('midi-editor-hidden', onHidden);
    return () => window.removeEventListener('midi-editor-hidden', onHidden);
  }, [plugin, player.close]);

  const [detailId, setDetailId] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [copyBusy, setCopyBusy] = useState(false);
  const detailItem =
    detailId && Array.isArray(library.items)
      ? library.items.find((row) => row && row.id === detailId) || null
      : null;
  const songNames = (midiFilters.facets.songs || []).map(
    (option) => option.value,
  );
  const downloadLink =
    appVersions && appVersions.desktopVersionDownloadLink
      ? appVersions.desktopVersionDownloadLink
      : '';
  const itemCount = library.items.length;
  const isEmpty = itemCount === 0;
  const hasLibrary = !isEmpty;
  const busy =
    scan.status === 'scanning' ||
    scan.status === 'parsing' ||
    scan.status === 'paused';

  const handleScanDefaults = () => {
    scan.runScan({ useDefaults: true });
  };

  const handleAddFolder = async () => {
    const picked = await scan.addFolder();
    if (picked) scan.runScan({ useDefaults: false });
  };

  const assignIds = useMemo(
    () => midiFilesFromSelection(library.items, selectedIds),
    [library.items, selectedIds],
  );
  const assignedIds = useMemo(
    () => midiFilesAssignedToSong(library.items, selectedIds, song.songName),
    [library.items, selectedIds, song.songName],
  );
  const copyIds = useMemo(
    () => midiFilesToCopy(library.items, selectedIds, song.songName),
    [library.items, selectedIds, song.songName],
  );

  const toggleSelect = useCallback((id) => {
    const key = String(id || '');
    if (!key) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const toggleSelectMany = useCallback((ids, selected) => {
    const list = Array.isArray(ids) ? ids : [];
    setSelectedIds((prev) => {
      const next = new Set(prev);
      list.forEach((id) => {
        const key = String(id || '');
        if (!key) return;
        if (selected) next.add(key);
        else next.delete(key);
      });
      return next;
    });
  }, []);

  const handleAssignToSong = useCallback(
    (kind) => {
      const name = String(song.songName || '').trim();
      if (!name || assignIds.length === 0) return;
      if (kind !== 'used' && kind !== 'considering') return;
      const byId = new Map();
      library.items.forEach((item) => {
        if (item && item.id) byId.set(String(item.id), item);
      });
      assignIds.forEach((id) => {
        const item = byId.get(id);
        if (!item) return;
        library.upsert(id, {
          usages: applyMidiUsage(item.usages, kind, name),
        });
      });
    },
    [assignIds, library.items, library.upsert, song.songName],
  );

  const handleRemoveFromSong = useCallback(() => {
    const name = String(song.songName || '').trim();
    if (!name || assignedIds.length === 0) return;
    const byId = new Map();
    library.items.forEach((item) => {
      if (item && item.id) byId.set(String(item.id), item);
    });
    assignedIds.forEach((id) => {
      const item = byId.get(id);
      if (!item) return;
      library.upsert(id, {
        usages: removeMidiUsage(item.usages, name),
      });
    });
  }, [assignedIds, library.items, library.upsert, song.songName]);

  const handleCopyToFolder = async () => {
    if (!desktop || copyBusy || copyIds.length === 0) return;
    setCopyBusy(true);
    try {
      const result = await copyMidiToFolder(copyIds, song.songName);
      if (!result || result.canceled) return;
      if (result.ok === false) {
        await appAlert(result.error || 'Could not copy MIDI files.');
        return;
      }
      const copied = Number(result.copied) || 0;
      const failed = Array.isArray(result.failed) ? result.failed.length : 0;
      if (copied > 0 && failed === 0) {
        let message = `Copied ${copied} MIDI files to the song folder.`;
        if (copied === 1) {
          message = 'Copied 1 MIDI file to the song folder.';
        }
        await appAlert(message);
        return;
      }
      if (copied > 0) {
        await appAlert(
          `Copied ${copied} MIDI file(s). ${failed} could not be copied.`,
        );
        return;
      }
      await appAlert('No MIDI files were copied.');
    } finally {
      setCopyBusy(false);
    }
  };

  const filterCardStyles = plugin
    ? {
        ...FILTER_CARD_STYLES,
        top: '0',
        height: '100%',
      }
    : FILTER_CARD_STYLES;

  return (
    <div
      key="midi-home-page"
      className={styles['midi-home'] + ' midi-home'}
      data-testid="midi-home"
      data-host={midiHost}
    >
      {hasLibrary && (
        <div className={styles['column-one']}>
          <MobileSlideContainer name="MIDI filters" inlineOnDesktop>
            <CardSecondary styles={filterCardStyles}>
              <ErrorBoundary>
                <MidiFilter filters={midiFilters} />
              </ErrorBoundary>
            </CardSecondary>
          </MobileSlideContainer>
        </div>
      )}
      <div className={hasLibrary ? styles['column-two'] : styles.column}>
        <CardPrimaryLarge>
          <div className={styles['library-body']}>
            {isEmpty ? (
              <div
                className={styles['empty-library']}
                data-testid="midi-empty-library"
              >
                <div
                  className={styles['empty-library-glow']}
                  aria-hidden="true"
                />
                <div className={styles['empty-library-card']}>
                  {library.status === 'loading' && hasNativeLibrary ? (
                    <BarLoader />
                  ) : (
                    <Fragment>
                      <div className={styles['empty-library-logo-wrap']}>
                        <span
                          className={styles['empty-library-logo-glow']}
                          aria-hidden="true"
                        />
                        <img
                          className={styles['empty-library-logo']}
                          src={appLogo}
                          alt="Audio Plugin Organizer"
                        />
                      </div>
                      <p className={styles['empty-library-label']}>
                        MIDI library
                      </p>
                      <h2 className={styles['empty-library-title']}>
                        {desktop
                          ? 'Start your MIDI library'
                          : plugin
                            ? 'Library comes from Audio Plugin Organizer'
                            : 'MIDI organizing is on the desktop app'}
                      </h2>
                      <p className={styles['empty-library-message']}>
                        {desktop
                          ? 'Scan Music, Documents, and Desktop, or pick a folder that holds your MIDI packs. Files stay on this Mac.'
                          : plugin
                            ? 'Scan MIDI folders in Audio Plugin Organizer on this Mac, then reload this plugin. Files stay on disk.'
                            : 'Scan local .mid files, audition them, and mark loops for a song. The web app cannot read MIDI on your Mac.'}
                      </p>
                      <div className={styles['empty-library-actions']}>
                        {desktop ? (
                          <Fragment>
                            <button
                              type="button"
                              className={styles['empty-library-primary-button']}
                              onClick={handleScanDefaults}
                              disabled={busy}
                            >
                              Scan MIDI
                            </button>
                            <button
                              type="button"
                              className={
                                styles['empty-library-secondary-button']
                              }
                              onClick={handleAddFolder}
                              disabled={busy}
                            >
                              Choose a folder
                            </button>
                          </Fragment>
                        ) : plugin ? (
                          <button
                            type="button"
                            className={styles['empty-library-primary-button']}
                            onClick={() => library.refresh()}
                            disabled={library.status === 'loading'}
                          >
                            Reload library
                          </button>
                        ) : (
                          downloadLink && (
                            <button
                              type="button"
                              className={styles['empty-library-primary-button']}
                              onClick={() => handleDesktopDownload(downloadLink)}
                            >
                              Download desktop app
                            </button>
                          )
                        )}
                      </div>
                    </Fragment>
                  )}
                </div>
              </div>
            ) : (
              <ErrorBoundary>
                <Fragment>
                  <div
                    className={styles['library-sticky']}
                    data-testid="midi-library-sticky"
                  >
                    <MidiSearch
                      filters={midiFilters}
                      packIgnores={packIgnores}
                      items={library.items}
                    />
                    <MidiSongBar
                      song={song}
                      filters={midiFilters}
                      items={library.items}
                      songNames={songNames}
                      assignCount={assignIds.length}
                      removeCount={assignedIds.length}
                      copyCount={copyIds.length}
                      copyBusy={copyBusy}
                      onAssignToSong={handleAssignToSong}
                      onRemoveFromSong={handleRemoveFromSong}
                      onCopyToFolder={desktop ? handleCopyToFolder : undefined}
                    />
                  </div>
                  {library.pending > 0 && !plugin && (
                    <p className={styles['library-pending']}>
                      Parsing {library.pending} remaining…
                    </p>
                  )}
                  <MidiList
                    host={plugin ? 'plugin' : undefined}
                    rows={midiFilters.rows}
                    visibleCount={midiFilters.visibleCount}
                    totalCount={midiFilters.totalCount}
                    filtersOn={midiFilters.filtersOn}
                    songNames={songNames}
                    onPatch={library.upsert}
                    onRemove={library.remove}
                    onOpenDetail={setDetailId}
                    player={player}
                    selectedIds={selectedIds}
                    onToggleSelect={toggleSelect}
                    onToggleSelectMany={toggleSelectMany}
                  />
                  {detailItem && (
                    <MidiDetailDialog
                      item={detailItem}
                      songNames={songNames}
                      onPatch={library.upsert}
                      onClose={() => setDetailId(null)}
                    />
                  )}
                </Fragment>
              </ErrorBoundary>
            )}
            {desktop && (
              <MidiScanPanel
                scan={scan}
                ignoredRoots={ignoredRoots}
                missingCount={
                  library.items.filter((row) => row && row.missing).length
                }
                onRefreshLibrary={library.refresh}
              />
            )}
          </div>
        </CardPrimaryLarge>
      </div>
    </div>
  );
};

export default MidiHome;
