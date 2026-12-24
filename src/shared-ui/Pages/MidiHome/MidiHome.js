import { Fragment } from 'react';
import styles from './MidiHome.module.css';
import CardPrimaryLarge from '../../UI/Cards/CardPrimaryLarge/CardPrimaryLarge';
import MidiScanPanel from '../../Components/Midi/MidiScanPanel';
import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import useMidiLibrary from '../../Hooks/midi/useMidiLibrary';
import useMidiScan from '../../Hooks/midi/useMidiScan';
import appLogo from '../../assets/logos/icon.png';

function handleDesktopDownload(url) {
  if (!url) return;
  const link = document.createElement('a');
  link.target = '_blank';
  link.rel = 'noreferrer';
  link.href = url;
  link.click();
}

const MidiHome = ({ appVersions, isDesktopApp }) => {
  const desktop = Boolean(isDesktopApp);
  const library = useMidiLibrary({ enabled: desktop });
  const scan = useMidiScan({ enabled: desktop });
  const downloadLink =
    appVersions && appVersions.desktopVersionDownloadLink
      ? appVersions.desktopVersionDownloadLink
      : '';
  const itemCount = library.items.length;
  const isEmpty = itemCount === 0;
  const busy = scan.status === 'scanning' || scan.status === 'parsing';

  const handleScanDefaults = () => {
    scan.runScan({ useDefaults: true });
  };

  const handleAddFolder = async () => {
    const picked = await scan.addFolder();
    if (picked) scan.runScan({ useDefaults: false });
  };

  return (
    <div
      key="midi-home-page"
      className={styles['midi-home'] + ' midi-home'}
      data-testid="midi-home"
    >
      <div className={styles.column}>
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
                  {library.status === 'loading' && desktop ? (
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
                          : 'MIDI organizing is on the desktop app'}
                      </h2>
                      <p className={styles['empty-library-message']}>
                        {desktop
                          ? 'Scan Music, Documents, and Desktop, or pick a folder that holds your MIDI packs. Files stay on this Mac.'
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
              <div className={styles['library-status']}>
                <p className={styles['library-label']}>MIDI library</p>
                <p className={styles['library-count']}>
                  {itemCount} MIDI {itemCount === 1 ? 'file' : 'files'} in the
                  library
                </p>
                {library.pending > 0 && (
                  <p className={styles['library-pending']}>
                    Parsing {library.pending} remaining…
                  </p>
                )}
              </div>
            )}
            {desktop && <MidiScanPanel scan={scan} />}
          </div>
        </CardPrimaryLarge>
      </div>
    </div>
  );
};

export default MidiHome;
