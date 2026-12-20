import styles from './Admin.module.css';
import { useState, useEffect, Fragment } from 'react';
import ImageDownload from './ImageDownload';
import SetImageURLS from './SetImageURLS';
import FormInput from '../../UI/Form/FormInput/FormInput';
import {
  getAppVersionHistory,
  preflightAppVersions,
  unpublishAppVersions,
  updateAppVersions,
} from '../../storage/versionDB';
import {
  compareAppVersions,
  dateAIsLaterThanB,
  datetimeLocalToUtcIso,
  formatReleaseDateDisplay,
  hasValidReleaseDate,
  isNewerAppVersion,
  utcIsoToDatetimeLocal,
} from '../../Hooks/utility';
import Storage from '../../storage/storage';
import { getAdminNotes, updateAdminNotes } from '../../storage/adminDB';
import softwareReleaseChecklist from '../../data/releaseChecklist.json';

const VERSION_WRITE_FIELDS = [
  { name: 'desktopVersion', title: 'desktopVersion', type: 'text' },
  {
    name: 'desktopVersionReleaseDate',
    title: 'desktopVersionReleaseDate',
    type: 'datetime-local',
  },
  { name: 'desktopVersionMsg', title: 'desktopVersionMsg', type: 'text' },
  {
    name: 'desktopVersionDownloadLink',
    title: 'desktopVersionDownloadLink',
    type: 'text',
  },
  { name: 'desktopManifestUrl', title: 'desktopManifestUrl', type: 'text' },
  { name: 'webVersion', title: 'webVersion', type: 'text' },
  {
    name: 'webVersionReleaseDate',
    title: 'webVersionReleaseDate',
    type: 'text',
  },
  { name: 'webVersionMsg', title: 'webVersionMsg', type: 'text' },
];

const COPY_FIELDS = [
  'desktopVersionReleaseDate',
  'desktopVersionMsg',
  'desktopVersionDownloadLink',
  'desktopManifestUrl',
  'webVersionReleaseDate',
  'webVersionMsg',
];

const NO_PREVIOUS_COPY =
  'No previous snapshot yet. Unpublish will 409 until a Push with the new API.';

const apiErrorMessage = (res) =>
  res?.data?.error?.message ||
  res?.data?.message ||
  res?.message ||
  String(res?.status || 'unknown error');

const lastPushFromHistory = (history) => {
  if (!Array.isArray(history) || history.length === 0) return null;
  const pushes = history.filter((item) => item && item.action === 'push');
  if (pushes.length === 0) return null;
  return pushes.reduce((latest, item) => {
    if (!latest) return item;
    return new Date(item.at || 0) > new Date(latest.at || 0) ? item : latest;
  }, null);
};

const Admin = ({ appVersions, user }) => {
  const [adminToolsOpen, setAdminToolsOpen] = useState(false);
  const [showImageDownload, setShowImageDownload] = useState(false);
  const [setImageURLS, setSetImageURLS] = useState(false);
  const [versionFormData, setVersionFormData] = useState({});
  const [publishedVersions, setPublishedVersions] = useState(appVersions);
  const [notesData, setNotesData] = useState('');
  const [notesDataFromDB, setNotesDataFromDB] = useState(false);
  const [saveNotesData, setSaveNotesData] = useState(false);
  const [notesNeedsToBeSaved, setNotesNeedsToBeSaved] = useState(false);
  const [releaseCheckboxes, setReleaseCheckboxes] = useState([]);
  const [checklistReady, setChecklistReady] = useState(false);
  const [versionHistory, setVersionHistory] = useState([]);
  const [preflightResult, setPreflightResult] = useState(null);
  const [manualPreflightVerified, setManualPreflightVerified] = useState(false);
  const [unpublishDesktop, setUnpublishDesktop] = useState(true);
  const [unpublishWeb, setUnpublishWeb] = useState(false);
  const [formEpoch, setFormEpoch] = useState(0);
  const cleanStr = (str) => str.replaceAll(' ', '').replaceAll('.', '');
  const formatAdminValue = (value) => {
    if (value == null) return '';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  };
  const live = publishedVersions || appVersions || {};
  const formValue = (name) =>
    Object.hasOwn(versionFormData, name) ? versionFormData[name] : live[name] ?? '';
  const desktopDateLocal = Object.hasOwn(
    versionFormData,
    'desktopVersionReleaseDate',
  )
    ? versionFormData.desktopVersionReleaseDate
    : utcIsoToDatetimeLocal(live.desktopVersionReleaseDate);
  const formDesktop = formValue('desktopVersion');
  const formWeb = formValue('webVersion');
  const liveDesktop = live.desktopVersion || '';
  const liveWeb = live.webVersion || '';
  const desktopNewer = isNewerAppVersion(formDesktop, liveDesktop);
  const webNewer = isNewerAppVersion(formWeb, liveWeb);
  const desktopOlder = compareAppVersions(formDesktop, liveDesktop) < 0;
  const webOlder = compareAppVersions(formWeb, liveWeb) < 0;
  const canPushVersions =
    (desktopNewer || webNewer) && !desktopOlder && !webOlder;
  const desktopDateIso = datetimeLocalToUtcIso(desktopDateLocal);
  const webDateValue = formValue('webVersionReleaseDate');
  const raisedChannelHasDate =
    (!desktopNewer || Boolean(desktopDateIso)) &&
    (!webNewer || hasValidReleaseDate(webDateValue));
  const desktopPushAllowed =
    !desktopNewer ||
    preflightResult?.ok === true ||
    manualPreflightVerified;
  const pushBlockedForDate = canPushVersions && !raisedChannelHasDate;
  const pushBlockedForPreflight =
    canPushVersions && raisedChannelHasDate && !desktopPushAllowed;
  const hasCopyEdits = COPY_FIELDS.some((key) => {
    if (!Object.hasOwn(versionFormData, key)) return false;
    const formVal = versionFormData[key];
    const liveVal = live[key] ?? '';
    if (key === 'desktopVersionReleaseDate') {
      const asIso = datetimeLocalToUtcIso(formVal);
      if (!asIso) return false;
      return asIso !== liveVal;
    }
    return formVal !== liveVal;
  });
  const lastPush = lastPushFromHistory(versionHistory);
  const lastPushedAt = lastPush?.at || '';
  const previousDesktop = lastPush?.before?.desktopVersion || '';
  const previousWeb = lastPush?.before?.webVersion || '';
  const currentVersionIsScheduled =
    desktopNewer &&
    Boolean(desktopDateIso) &&
    dateAIsLaterThanB(desktopDateIso, new Date());
  const desktopDatePrefill = utcIsoToDatetimeLocal(
    live.desktopVersionReleaseDate,
  );
  const handleOpenAdminTools = () => {
    setAdminToolsOpen(!adminToolsOpen);
  };

  const refreshVersionHistory = () =>
    getAppVersionHistory({ limit: 10 })
      .then((historyRes) => {
        const items = historyRes?.data?.items;
        if (Array.isArray(items)) setVersionHistory(items);
      })
      .catch((e) => {
        console.log('Error --->', e);
      });

  useEffect(() => {
    setPublishedVersions(appVersions);
  }, [appVersions]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(Storage('GET', false, 'adminReleaseChecklist')).then(
      (value) => {
        if (cancelled) return;
        if (Array.isArray(value)) setReleaseCheckboxes(value);
        setChecklistReady(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!checklistReady) return;
    Storage('ADD', releaseCheckboxes, 'adminReleaseChecklist');
  }, [releaseCheckboxes, checklistReady]);

  useEffect(() => {
    getAdminNotes()
      .then((data) => {
        setNotesDataFromDB(data);
      })
      .catch((e) => {
        console.log('Error --->', e);
      });
  }, []);

  useEffect(() => {
    refreshVersionHistory();
  }, []);

  useEffect(() => {
    if (notesDataFromDB) setNotesData(notesDataFromDB);
  }, [notesDataFromDB]);

  useEffect(() => {
    if (saveNotesData) {
      updateAdminNotes(user, notesData)
        .then((res) => {
          if (res.status < 400) {
            window.DayPilot.alert('Admin Notes were successfully saved.');
          } else {
            window.DayPilot.alert(
              'There was a problem saving the Admin Notes.<br/><br/>Error ' +
                res.data?.message +
                '<br/><br/>Error code ' +
                res.status,
            );

            console.log('ERROR --->', res);
          }
        })
        .catch((e) => {
          console.log('ERROR --->', e);
          window.DayPilot.alert(
            'There was a problem saving the Admin Notes: ',
            e.data?.message,
          );
        });
      setSaveNotesData(false);
      setNotesNeedsToBeSaved(false);
    }
  }, [saveNotesData]);

  const mergePublished = (doc, { remount = false } = {}) => {
    if (!doc || typeof doc !== 'object') return;
    if (remount) {
      setPublishedVersions((prev) => ({ ...(prev || {}), ...doc }));
      setVersionFormData({});
      setFormEpoch((n) => n + 1);
      return;
    }
    const copyPatch = {};
    COPY_FIELDS.forEach((key) => {
      if (Object.hasOwn(doc, key)) copyPatch[key] = doc[key];
    });
    setPublishedVersions((prev) => ({ ...(prev || {}), ...copyPatch }));
  };

  const buildSavePayload = () => {
    const payload = {
      desktopVersion: liveDesktop,
      webVersion: liveWeb,
    };
    COPY_FIELDS.forEach((key) => {
      if (key === 'desktopVersionReleaseDate') {
        if (Object.hasOwn(versionFormData, 'desktopVersionReleaseDate')) {
          payload.desktopVersionReleaseDate =
            datetimeLocalToUtcIso(versionFormData.desktopVersionReleaseDate) ||
            live.desktopVersionReleaseDate;
        } else if (live.desktopVersionReleaseDate) {
          payload.desktopVersionReleaseDate = live.desktopVersionReleaseDate;
        }
        return;
      }
      if (Object.hasOwn(versionFormData, key)) {
        payload[key] = versionFormData[key];
      } else if (live[key] != null && live[key] !== '') {
        payload[key] = live[key];
      }
    });
    return payload;
  };

  const buildPushPayload = () => {
    const payload = {};
    if (desktopNewer) payload.desktopVersion = formDesktop;
    if (webNewer) payload.webVersion = formWeb;
    COPY_FIELDS.forEach((key) => {
      if (key === 'desktopVersionReleaseDate') return;
      if (Object.hasOwn(versionFormData, key)) {
        payload[key] = versionFormData[key];
      } else if (live[key] != null && live[key] !== '') {
        payload[key] = live[key];
      }
    });
    if (desktopNewer) {
      payload.desktopVersionReleaseDate = desktopDateIso;
    } else if (Object.hasOwn(versionFormData, 'desktopVersionReleaseDate')) {
      const iso = datetimeLocalToUtcIso(
        versionFormData.desktopVersionReleaseDate,
      );
      if (iso) payload.desktopVersionReleaseDate = iso;
    } else if (live.desktopVersionReleaseDate) {
      payload.desktopVersionReleaseDate = live.desktopVersionReleaseDate;
    }
    return payload;
  };

  const submitVersionPayload = (payload, mode) =>
    updateAppVersions(payload, { mode })
      .then((res) => {
        if (res && res.status < 400) {
          window.DayPilot.alert('The changes were successfully submitted.');
          mergePublished(res.data?.doc || res.data, {
            remount: mode === 'push',
          });
          refreshVersionHistory();
        } else {
          window.DayPilot.alert(
            'There was a problem saving the changes: ' + apiErrorMessage(res),
          );
          console.log('ERROR --->', res);
        }
      })
      .catch((e) => {
        console.log('ERROR --->', e);
        window.DayPilot.alert('There was a problem saving the changes: ', e);
      });

  ////////////////////////////////////////
  /// HANDLERS
  ////////////////////////////////////////
  const downloadPicsButtonHandler = () => {
    setShowImageDownload(!showImageDownload);
  };

  const setImageURLSButtonHandler = () => {
    setSetImageURLS(!setImageURLS);
  };

  const handleToggleReleaseCheckbox = (e) => {
    setReleaseCheckboxes((prevState) => {
      const oldState = [...prevState];
      const value = cleanStr(e.target.value);
      if (oldState.includes(value)) {
        return oldState.filter((item) => item !== value);
      } else {
        oldState.push(value);
        return oldState;
      }
    });
  };

  const handleNotesChange = (e) => {
    setNotesData(e.target.value);
    setNotesNeedsToBeSaved(true);
  };

  const handleSaveNotes = (e) => {
    setSaveNotesData(true);
  };

  const handleVersionFormChange = (e) => {
    const fieldName = e.target.name.replace('VFORM#', '');
    const newVersionFormData = { ...versionFormData };
    newVersionFormData[fieldName] = e.target.value;
    setVersionFormData(newVersionFormData);
    if (
      fieldName === 'desktopManifestUrl' ||
      fieldName === 'desktopVersionDownloadLink'
    ) {
      setPreflightResult(null);
    }
  };

  const handleSubmitVersionForm = () => {
    window.DayPilot.confirm(
      'Save does not announce a new release. Subsequent Unpublish restores the pre-Push snapshot, not this Save.',
    )
      .then(function (args) {
        if (!args.canceled) {
          submitVersionPayload(buildSavePayload(), 'save');
        }
      })
      .catch((e) => {
        console.log('Error: ' + e);
      });
  };

  const handlePushNewVersion = () => {
    if (!canPushVersions || !raisedChannelHasDate || !desktopPushAllowed) {
      return;
    }
    const hatchNote = manualPreflightVerified
      ? '<br/><br/>Manual verification hatch is checked. Preflight did not verify the files.'
      : '';
    window.DayPilot.confirm(
      '*** THIS WILL PUSH A NEW VERSION ***<br/><br/> Before clicking "OK", make sure at least one channel is a higher number and neither is older.' +
        hatchNote,
    )
      .then(function (args) {
        if (!args.canceled) {
          submitVersionPayload(buildPushPayload(), 'push');
        }
      })
      .catch((e) => {
        console.log('Error: ' + e);
      });
  };

  const unpublishConfirmCopy = () => {
    const lines = [];
    if (unpublishDesktop) {
      lines.push(
        previousDesktop
          ? 'desktop ' + liveDesktop + ' → ' + previousDesktop
          : 'desktop: ' + NO_PREVIOUS_COPY,
      );
    }
    if (unpublishWeb) {
      lines.push(
        previousWeb
          ? 'web ' + liveWeb + ' → ' + previousWeb
          : 'web: ' + NO_PREVIOUS_COPY,
      );
    }
    if (lines.length === 0) return 'Select at least one channel to unpublish.';
    return (
      'Unpublish restores the pre-Push snapshot, not a later Save.<br/><br/>' +
      lines.join('<br/>')
    );
  };

  const handleUnpublish = () => {
    const channels = [];
    if (unpublishDesktop) channels.push('desktop');
    if (unpublishWeb) channels.push('web');
    if (channels.length === 0) {
      window.DayPilot.alert('Select at least one channel to unpublish.');
      return;
    }
    window.DayPilot.confirm(unpublishConfirmCopy())
      .then(function (args) {
        if (args.canceled) return;
        unpublishAppVersions({ channels })
          .then((res) => {
            const code = res?.data?.error?.code || res?.data?.code;
            if (res && (res.status === 409 || code === 'no_previous')) {
              window.DayPilot.alert(apiErrorMessage(res) || NO_PREVIOUS_COPY);
              return;
            }
            if (res && res.status < 400) {
              window.DayPilot.alert('Unpublish succeeded.');
              mergePublished(res.data?.doc || res.data, { remount: true });
              refreshVersionHistory();
            } else {
              window.DayPilot.alert(
                'There was a problem unpublishing: ' + apiErrorMessage(res),
              );
            }
          })
          .catch((e) => {
            console.log('ERROR --->', e);
            window.DayPilot.alert(
              'There was a problem unpublishing: ' + apiErrorMessage(e),
            );
          });
      })
      .catch((e) => {
        console.log('Error: ' + e);
      });
  };

  const handlePreflight = () => {
    preflightAppVersions({
      manifestUrl: formValue('desktopManifestUrl'),
      landingUrl: formValue('desktopVersionDownloadLink'),
    })
      .then((res) => {
        if (!res || res.status >= 400) {
          window.DayPilot.alert(
            'There was a problem running preflight: ' + apiErrorMessage(res),
          );
          setPreflightResult(res.data || { ok: false, reason: apiErrorMessage(res) });
          return;
        }
        setPreflightResult(res.data || res);
      })
      .catch((e) => {
        console.log('ERROR --->', e);
        window.DayPilot.alert(
          'There was a problem running preflight: ' + apiErrorMessage(e),
        );
      });
  };

  const fieldIsHighlighted = (name) => {
    if (!Object.hasOwn(versionFormData, name)) return false;
    if (name === 'desktopVersionReleaseDate') {
      const asIso = datetimeLocalToUtcIso(versionFormData[name]);
      if (!asIso) return false;
      return asIso !== (live[name] ?? '');
    }
    return versionFormData[name] !== (live[name] ?? '');
  };

  const fieldPrefilledValue = (field) => {
    if (field.name === 'desktopVersionReleaseDate') return desktopDatePrefill;
    const value = live[field.name];
    if (value == null) return '';
    if (typeof value === 'object') return '';
    return String(value);
  };

  ////////////////////////////////////////
  /// OUTPUT
  ////////////////////////////////////////
  return (
    <Fragment>
      <button
        type="button"
        onClick={handleOpenAdminTools}
        className={styles['admin-toggle-button']}
      >
        {!adminToolsOpen && <span>Open</span>}{' '}
        {adminToolsOpen && <span>&darr; CLOSE</span>} Admin Tools
      </button>{' '}
      <div
        className={
          styles.backdrop + ' ' + (adminToolsOpen && styles['admin-open'])
        }
      ></div>
      <div
        className={
          styles['admin-container'] +
          ' ' +
          (adminToolsOpen && styles['admin-open'])
        }
      >
        <h3 key="home" className="section-title">
          Admin Tools
        </h3>
        {user && user.isAdmin && (
          <div className={styles['version-release-tools-container']}>
            <div className={styles['new-version-pre-release-container']}>
              <ul className={styles['new-version-release-checklist']}>
                <h3>Software Release Checklist</h3>
                <h2>Pre-Push Checklist</h2>
                {softwareReleaseChecklist.prePush.map((item, index) => (
                  <li
                    key={'pre-' + index}
                    className={
                      releaseCheckboxes.includes(cleanStr(item))
                        ? styles.checked
                        : undefined
                    }
                  >
                    <input
                      type="checkbox"
                      id={'admin-checklist-pre-' + index}
                      name={'admin-checklist-pre-' + index}
                      value={item}
                      checked={releaseCheckboxes.includes(cleanStr(item))}
                      onChange={handleToggleReleaseCheckbox}
                    />
                    <label htmlFor={'admin-checklist-pre-' + index}>
                      {item}
                    </label>
                    <br />
                  </li>
                ))}

                <h2>Post-Push Checklist</h2>
                {softwareReleaseChecklist.postPush.map((item, index) => (
                  <li
                    key={'post-' + index}
                    className={
                      releaseCheckboxes.includes(cleanStr(item))
                        ? styles.checked
                        : undefined
                    }
                  >
                    <input
                      type="checkbox"
                      id={'admin-checklist-post-' + index}
                      name={'admin-checklist-post-' + index}
                      value={item}
                      checked={releaseCheckboxes.includes(cleanStr(item))}
                      onChange={handleToggleReleaseCheckbox}
                    />
                    <label htmlFor={'admin-checklist-post-' + index}>
                      {item}
                    </label>
                    <br />
                  </li>
                ))}
              </ul>
              <div
                className={
                  styles['new-version-pre-release-notes'] +
                  ' ' +
                  (notesNeedsToBeSaved && styles.highlight)
                }
              >
                <h3>Pre-Release Notes</h3>
                {notesData && (
                  <textarea onChange={handleNotesChange} value={notesData} />
                )}
                <button
                  className={
                    styles['save-notes-button'] +
                    ' ' +
                    (notesNeedsToBeSaved && styles.pulse)
                  }
                  onClick={handleSaveNotes}
                >
                  Save Notes
                </button>
              </div>
            </div>{' '}
            <h3>Push Software New Version</h3>
            <div className={styles['version-release-alert-container']}>
              {((!raisedChannelHasDate && canPushVersions) ||
                (raisedChannelHasDate && !canPushVersions)) && (
                <div className={styles['version-release-alert']}>
                  <h4>
                    Either the version number or release date needs to be
                    updated!
                  </h4>
                </div>
              )}
              {canPushVersions && (
                <p className={styles['version-info-success']}>
                  New Version number is set.
                </p>
              )}
              {(desktopOlder || webOlder) && (
                <p className={styles['version-info-caution']}>
                  {desktopOlder
                    ? 'Desktop form ' +
                      (formDesktop || '(empty)') +
                      ' is older than live ' +
                      liveDesktop +
                      '. '
                    : ''}
                  {webOlder
                    ? 'Web form ' +
                      (formWeb || '(empty)') +
                      ' is older than live ' +
                      liveWeb +
                      '. '
                    : ''}
                  Push is hidden until neither channel is older than live.
                </p>
              )}
              {!canPushVersions && !desktopOlder && !webOlder && (
                <p className={styles['version-info-caution']}>
                  Current version number needs to be set.
                </p>
              )}
              {raisedChannelHasDate && (
                <p className={styles['version-info-success']}>
                  {currentVersionIsScheduled
                    ? 'Release date is in the future. Running apps will see this version after that date.'
                    : 'Release date is set. Running apps will see this version as soon as you push.'}
                </p>
              )}
              {!raisedChannelHasDate && (
                <p className={styles['version-info-caution']}>
                  Current version release date needs to be set.
                </p>
              )}
            </div>
            {hasCopyEdits &&
              raisedChannelHasDate &&
              canPushVersions && (
                <div className={styles['ready-to-push-version']}>
                  CURRENT VERSION IS READY BUT HAS NOT BEEN PUSHED! CLICK THE
                  "PUSH NEW VERSION" BUTTON.
                </div>
              )}
            <div className={styles['form-input-container']}>
              {VERSION_WRITE_FIELDS.map((field) => (
                <div
                  key={field.name + '-' + formEpoch}
                  className={
                    fieldIsHighlighted(field.name) ? styles.highlight : undefined
                  }
                  data-elmid={field.name}
                >
                  <FormInput
                    formNumber={'VFORM'}
                    inputDataObj={{
                      name: field.name,
                      title: field.title,
                      type: field.type,
                      value: fieldPrefilledValue(field),
                      preFilledData: fieldPrefilledValue(field),
                      placeholder: field.title,
                    }}
                    requiredError={{}}
                    onChange={handleVersionFormChange}
                    elmid={field.name}
                  />
                  {field.name === 'desktopVersionReleaseDate' &&
                    !desktopDatePrefill &&
                    live.desktopVersionReleaseDate && (
                      <p className={styles['legacy-date-hint']}>
                        Live date: {live.desktopVersionReleaseDate}
                      </p>
                    )}
                </div>
              ))}
              <div
                className={styles['preflight-panel']}
                data-elmid="preflight-panel"
              >
                <h4>Preflight</h4>
                {!formValue('desktopManifestUrl') && (
                  <p className={styles['version-info-caution']}>
                    No desktopManifestUrl. Desktop Push needs a successful
                    Check download or the manual hatch.
                  </p>
                )}
                <button type="button" onClick={handlePreflight}>
                  Check download
                </button>
                {preflightResult && (
                  <ul className={styles['preflight-results']}>
                    <li>ok: {String(preflightResult.ok)}</li>
                    <li>reason: {formatAdminValue(preflightResult.reason)}</li>
                    <li>
                      landingStatus:{' '}
                      {formatAdminValue(preflightResult.landingStatus)}
                    </li>
                    <li>
                      manifestStatus:{' '}
                      {formatAdminValue(preflightResult.manifestStatus)}
                    </li>
                    {Array.isArray(preflightResult.files) &&
                      preflightResult.files.map((file, index) => (
                        <li key={(file && file.arch) || index}>
                          {(file && file.arch) || 'file'}: status=
                          {formatAdminValue(file && file.status)} contentLength=
                          {formatAdminValue(file && file.contentLength)}{' '}
                          contentType=
                          {formatAdminValue(file && file.contentType)} ok=
                          {String(file && file.ok)}
                        </li>
                      ))}
                  </ul>
                )}
                <label htmlFor="admin-manual-preflight">
                  <input
                    type="checkbox"
                    id="admin-manual-preflight"
                    name="admin-manual-preflight"
                    checked={manualPreflightVerified}
                    onChange={(e) =>
                      setManualPreflightVerified(e.target.checked)
                    }
                  />
                  I verified the files manually
                </label>
              </div>
              <div className={styles['new-version-button-container']}>
                {hasCopyEdits && (
                  <button
                    className={styles['new-version-save-button']}
                    type="submit"
                    onClick={handleSubmitVersionForm}
                  >
                    Save copy
                  </button>
                )}
                {canPushVersions && (
                  <button
                    className={
                      styles['new-version-push-button'] +
                      ' ' +
                      (pushBlockedForDate
                        ? styles.prevent + ' ' + styles['prevent-date']
                        : '') +
                      ' ' +
                      (pushBlockedForPreflight
                        ? styles.prevent + ' ' + styles['prevent-preflight']
                        : '') +
                      ' ' +
                      (raisedChannelHasDate &&
                        desktopPushAllowed &&
                        styles.pulse)
                    }
                    type="submit"
                    onClick={handlePushNewVersion}
                  >
                    Push New Version
                  </button>
                )}
              </div>
              <div
                className={styles['unpublish-panel']}
                data-elmid="unpublish-panel"
              >
                <h4>Unpublish</h4>
                <label htmlFor="admin-unpublish-desktop">
                  <input
                    type="checkbox"
                    id="admin-unpublish-desktop"
                    name="admin-unpublish-desktop"
                    checked={unpublishDesktop}
                    onChange={(e) => setUnpublishDesktop(e.target.checked)}
                  />
                  desktop
                </label>
                <label htmlFor="admin-unpublish-web">
                  <input
                    type="checkbox"
                    id="admin-unpublish-web"
                    name="admin-unpublish-web"
                    checked={unpublishWeb}
                    onChange={(e) => setUnpublishWeb(e.target.checked)}
                  />
                  web
                </label>
                <button
                  type="button"
                  className={styles['unpublish-button']}
                  onClick={handleUnpublish}
                >
                  Unpublish
                </button>
              </div>
              <div className={styles['fixed-version-elms']}>
                {live.localData && typeof live.localData === 'object' && (
                  <div>
                    <label>localData</label>
                    {Object.entries(live.localData).map((item) => (
                      <li key={'localData-' + item[0]}>
                        {item[0]}: {formatAdminValue(item[1])}
                      </li>
                    ))}
                  </div>
                )}
                {live.updatedAt && (
                  <li>updatedAt: {formatAdminValue(live.updatedAt)}</li>
                )}
                <li>
                  previous desktop:{' '}
                  {previousDesktop || NO_PREVIOUS_COPY}
                </li>
                <li>previous web: {previousWeb || NO_PREVIOUS_COPY}</li>
                {lastPushedAt && (
                  <li>
                    lastPushedAt:{' '}
                    {formatReleaseDateDisplay(lastPushedAt) ||
                      formatAdminValue(lastPushedAt)}
                  </li>
                )}
              </div>
            </div>
          </div>
        )}
        <div className={styles['other-tools-container']}>
          <h3>Other Tools</h3>
          <div className={styles['new-version-button-container']}>
            <button onClick={downloadPicsButtonHandler}>Download Pics</button>
            {showImageDownload && <ImageDownload />}
            <button onClick={setImageURLSButtonHandler}>Set IMage URL's</button>
            {setImageURLS && <SetImageURLS />}
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default Admin;
