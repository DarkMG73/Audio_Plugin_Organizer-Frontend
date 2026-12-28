import { Fragment, lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDispatch, useSelector } from 'react-redux';
import styles from './AddPluginsSheet.module.css';
import { audioToolDataActions } from '../../store/audioToolDataSlice';
import { authActions } from '../../store/authSlice';
import BarLoader from '../../UI/Loaders/BarLoader/BarLoader';
import AddAToolForm from '../AddATool/AddAToolForm';
import ScanThisMacPanel from './ScanThisMacPanel';
import ManualPluginForm from './ManualPluginForm';
import CatalogPicker from './CatalogPicker';
import {
  CATALOG_LAYOUT_STORAGE_KEY,
  DEFAULT_CATALOG_LAYOUT,
  DEFAULT_THIS_MAC_LAYOUT,
  THIS_MAC_LAYOUT_STORAGE_KEY,
  usePickerLayout,
} from './pickerLayout';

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
  const [thisMacLayout, setThisMacLayout] = usePickerLayout(
    THIS_MAC_LAYOUT_STORAGE_KEY,
    DEFAULT_THIS_MAC_LAYOUT,
  );
  const [catalogLayout, setCatalogLayout] = usePickerLayout(
    CATALOG_LAYOUT_STORAGE_KEY,
    DEFAULT_CATALOG_LAYOUT,
  );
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

  return createPortal(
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
          {activeTab === 'mac' && !isDesktopApp && (
            <section className={styles.section}>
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
            </section>
          )}
          {activeTab === 'mac' && isDesktopApp && !user && (
            <section className={styles.section}>{loginPrompt}</section>
          )}
          {isDesktopApp && user && (
            <section
              className={styles.section}
              hidden={activeTab !== 'mac'}
            >
              <ScanThisMacPanel
                enabled={addSheetOpen}
                onBrowseCatalog={() =>
                  dispatch(audioToolDataActions.setAddSheetTab('catalog'))
                }
                layout={thisMacLayout}
                onLayoutChange={setThisMacLayout}
              />
            </section>
          )}

          {activeTab === 'catalog' && !user && (
            <section className={styles.section}>{loginPrompt}</section>
          )}
          {user && (
            <section
              className={styles.section}
              hidden={activeTab !== 'catalog'}
            >
              <CatalogPicker
                layout={catalogLayout}
                onLayoutChange={setCatalogLayout}
              />
            </section>
          )}

          {activeTab === 'manual' && (
            <section className={styles.section}>
              {!user && loginPrompt}
              {user && <ManualPluginForm />}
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
    </Fragment>,
    document.body,
  );
};

export default AddPluginsSheet;
