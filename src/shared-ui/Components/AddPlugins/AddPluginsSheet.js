import { Fragment, lazy, Suspense, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import styles from './AddPluginsSheet.module.css';
import { audioToolDataActions } from '../../store/audioToolDataSlice';
import { authActions } from '../../store/authSlice';
import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import AddAToolForm from '../AddATool/AddAToolForm';

const PluginFinder = lazy(() => import('../PluginFinder/PluginFinder'));
const AudioPluginSelector = lazy(() =>
  import('../AudioPluginSelector/AudioPluginSelector'),
);
const CSVReader = lazy(() => import('../AddATool/CSVReader/CSVReader'));

export const ADD_SHEET_TABS = [
  { id: 'mac', label: 'This Mac' },
  { id: 'catalog', label: 'Catalog' },
  { id: 'manual', label: 'Manual' },
  { id: 'csv', label: 'CSV' },
];

export const defaultAddSheetTab = (isDesktopApp) =>
  isDesktopApp ? 'mac' : 'catalog';

const DESKTOP_DOWNLOAD_FALLBACK =
  'https://www.glassinteractive.com/download-the-audio-plugin-organizer';

const AddPluginsSheet = ({ isDesktopApp, desktopVersionDownloadLink }) => {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const addSheetOpen = useSelector((state) => state.toolsData.addSheetOpen);
  const addSheetTab = useSelector((state) => state.toolsData.addSheetTab);
  const [fileUploadArray, setFileUploadArray] = useState(false);
  const activeTab = addSheetTab || defaultAddSheetTab(isDesktopApp);
  const downloadUrl =
    desktopVersionDownloadLink || DESKTOP_DOWNLOAD_FALLBACK;

  const closeSheet = () => dispatch(audioToolDataActions.closeAddSheet());

  useEffect(() => {
    if (!addSheetOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        dispatch(audioToolDataActions.closeAddSheet());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addSheetOpen, dispatch]);

  useEffect(() => {
    if (!addSheetOpen) setFileUploadArray(false);
  }, [addSheetOpen]);

  if (!addSheetOpen) return null;

  const titleForTab = {
    mac: isDesktopApp ? 'Scan this Mac' : 'Scan on the desktop app',
    catalog: 'Browse the catalog',
    manual: 'Add a plugin by hand',
    csv: 'Import a CSV',
  };

  const loginPrompt = (
    <div className={styles.loginPrompt}>
      <p>Log in to add plugins to My library.</p>
      <button
        type="button"
        className={styles.primaryBtn}
        onClick={() => dispatch(authActions.openLoginPanel())}
      >
        Log in
      </button>
    </div>
  );

  return (
    <Fragment>
      <div className={styles.backdrop} onClick={closeSheet} />
      <div
        className={styles.panel}
        id="apo-add-plugins-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apo-add-plugins-title"
      >
        <header className={styles.panelHeader}>
          <div>
            <p className={styles.kicker}>Add plugins</p>
            <h2 id="apo-add-plugins-title" className={styles.panelTitle}>
              {titleForTab[activeTab] || 'Add plugins'}
            </h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={closeSheet}>
            Close
          </button>
        </header>

        <div className={styles.tabs} role="tablist" aria-label="How to add">
          {ADD_SHEET_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={
                styles.tab + (activeTab === tab.id ? ' ' + styles.tabActive : '')
              }
              onClick={() => dispatch(audioToolDataActions.setAddSheetTab(tab.id))}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className={styles.body}>
          {activeTab === 'mac' && (
            <section className={styles.section}>
              {!isDesktopApp && (
                <div className={styles.helpBlock}>
                  <p>
                    Scanning plugin folders needs the desktop app. Browse the
                    catalog here, or download the Mac app.
                  </p>
                  <a
                    className={styles.primaryBtn}
                    href={downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Download the desktop app
                  </a>
                </div>
              )}
              {isDesktopApp && !user && loginPrompt}
              {isDesktopApp && user && (
                <Suspense fallback={<BarLoader />}>
                  <PluginFinder
                    isDesktopApp
                    desktopVersionDownloadLink={downloadUrl}
                    hideLauncher
                    isOpen
                    onOpenChange={(open) => {
                      if (!open) closeSheet();
                    }}
                  />
                </Suspense>
              )}
            </section>
          )}

          {activeTab === 'catalog' && (
            <section className={styles.section}>
              {!user && loginPrompt}
              {user && (
                <Suspense fallback={<BarLoader />}>
                  <AudioPluginSelector hideTitle />
                </Suspense>
              )}
            </section>
          )}

          {activeTab === 'manual' && (
            <section className={styles.section}>
              {!user && loginPrompt}
              {user && (
                <AddAToolForm
                  saveOrUpdateData="save"
                  setFormParentOpen={() => {}}
                  doNotShowDeleteButton
                  ignoreFormOpen
                />
              )}
            </section>
          )}

          {activeTab === 'csv' && (
            <section className={styles.section}>
              {!user && loginPrompt}
              {user && (
                <Suspense fallback={<BarLoader />}>
                  <CSVReader
                    setFileUploadArray={setFileUploadArray}
                    showFileName={fileUploadArray}
                  />
                </Suspense>
              )}
              {user && fileUploadArray && (
                <AddAToolForm
                  saveOrUpdateData="save"
                  formData={fileUploadArray}
                  setFormParentOpen={() => setFileUploadArray(false)}
                  doNotShowDeleteButton
                  ignoreFormOpen
                />
              )}
            </section>
          )}
        </div>
      </div>
    </Fragment>
  );
};

export default AddPluginsSheet;
