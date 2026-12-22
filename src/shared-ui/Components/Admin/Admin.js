import styles from './Admin.module.css';
import { useState, useEffect, Fragment } from 'react';
import { useDispatch, useSelector } from 'react-redux';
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
import {
  resolveMessageTemplate,
  toMessageTemplate,
} from '../../Hooks/versionMessage';
import Storage from '../../storage/storage';
import { getAdminNotes, updateAdminNotes } from '../../storage/adminDB';
import softwareReleaseChecklist from '../../data/releaseChecklist.json';
import { authActions } from '../../store/authSlice';

const VERSION_WRITE_FIELDS = [
  {
    name: 'desktopVersion',
    title: 'Desktop version',
    type: 'text',
    channel: 'desktop',
  },
  {
    name: 'desktopVersionReleaseDate',
    title: 'Show banner after',
    type: 'datetime-local',
    channel: 'desktop',
  },
  {
    name: 'desktopVersionMsg',
    title: 'Banner message',
    type: 'text',
    channel: 'desktop',
    placeholder: 'New desktop version {version} is ready',
    versionField: 'desktopVersion',
  },
  {
    name: 'desktopVersionDownloadLink',
    title: 'Download page',
    type: 'text',
    channel: 'desktop',
  },
  {
    name: 'desktopManifestUrl',
    title: 'latest.json URL',
    type: 'text',
    channel: 'desktop',
  },
  { name: 'webVersion', title: 'Web version', type: 'text', channel: 'web' },
  {
    name: 'webVersionReleaseDate',
    title: 'Web release date',
    type: 'text',
    channel: 'web',
  },
  {
    name: 'webVersionMsg',
    title: 'Web message',
    type: 'text',
    channel: 'web',
    placeholder: 'Web version {version} is live',
    versionField: 'webVersion',
  },
];

const MESSAGE_VERSION_FIELDS = VERSION_WRITE_FIELDS.reduce((acc, field) => {
  if (field.versionField) acc[field.name] = field.versionField;
  return acc;
}, {});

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

const SHIP_STEPS = [
  { id: 1, label: 'What' },
  { id: 2, label: 'Files' },
  { id: 3, label: 'Announcement' },
  { id: 4, label: 'Review' },
];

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

const checklistText = (item) =>
  typeof item === 'string' ? item : item?.text || '';

const checklistChannels = (item) => {
  if (typeof item === 'string') return ['desktop', 'web'];
  return Array.isArray(item?.channels) ? item.channels : ['desktop', 'web'];
};

const filterChecklist = (items, channels) =>
  (items || []).filter((item) =>
    checklistChannels(item).some((channel) => channels.includes(channel)),
  );

const formatBytes = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1000000) return `${Math.round(n / 1000000)} MB`;
  if (n >= 1000) return `${Math.round(n / 1000)} KB`;
  return `${n} B`;
};

const summarizePreflight = (result) => {
  if (!result) return '';
  if (result.ok) {
    const files = Array.isArray(result.files) ? result.files : [];
    if (files.length === 0) return 'Download files look good.';
    return files
      .map((file) => {
        const arch = (file && file.arch) || 'file';
        const size = formatBytes(file && file.contentLength);
        const ok = file && file.ok;
        return `${arch} ${ok ? 'OK' : 'failed'}${size ? ` (${size})` : ''}`;
      })
      .join(' · ');
  }
  return result.reason || 'Check download failed.';
};

const Admin = ({ appVersions, user }) => {
  const dispatch = useDispatch();
  const adminPanelOpen = useSelector((state) => state.auth.adminPanelOpen);
  const [view, setView] = useState('overview');
  const [shipStep, setShipStep] = useState(1);
  const [shipDesktop, setShipDesktop] = useState(true);
  const [shipWeb, setShipWeb] = useState(true);
  const [showImageDownload, setShowImageDownload] = useState(false);
  const [setImageURLS, setSetImageURLS] = useState(false);
  const [versionFormData, setVersionFormData] = useState({});
  const [publishedVersions, setPublishedVersions] = useState(appVersions);
  const [notesData, setNotesData] = useState('');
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
  const [justPushed, setJustPushed] = useState(false);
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
  const lastPush = lastPushFromHistory(versionHistory);
  const lastPushedAt = lastPush?.at || '';
  const previousDesktop = lastPush?.before?.desktopVersion || '';
  const previousWeb = lastPush?.before?.webVersion || '';
  const messageTemplateFor = (msgKey) => {
    const versionKey = MESSAGE_VERSION_FIELDS[msgKey];
    const previous =
      versionKey === 'desktopVersion' ? previousDesktop : previousWeb;
    return toMessageTemplate(formValue(msgKey), [
      formValue(versionKey),
      live[versionKey],
      previous,
    ]);
  };
  const resolvedMessageFor = (msgKey, versionOverride) => {
    const versionKey = MESSAGE_VERSION_FIELDS[msgKey];
    const version =
      versionOverride != null ? versionOverride : formValue(versionKey);
    return resolveMessageTemplate(messageTemplateFor(msgKey), version);
  };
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
    const liveVal = live[key] ?? '';
    if (MESSAGE_VERSION_FIELDS[key]) {
      const versionKey = MESSAGE_VERSION_FIELDS[key];
      return resolvedMessageFor(key, live[versionKey]) !== liveVal;
    }
    if (!Object.hasOwn(versionFormData, key)) return false;
    const formVal = versionFormData[key];
    if (key === 'desktopVersionReleaseDate') {
      const asIso = datetimeLocalToUtcIso(formVal);
      if (!asIso) return false;
      return asIso !== liveVal;
    }
    return formVal !== liveVal;
  });
  const currentVersionIsScheduled =
    desktopNewer &&
    Boolean(desktopDateIso) &&
    dateAIsLaterThanB(desktopDateIso, new Date());
  const desktopDatePrefill = utcIsoToDatetimeLocal(
    live.desktopVersionReleaseDate,
  );
  const activeChannels = [
    ...(shipDesktop ? ['desktop'] : []),
    ...(shipWeb ? ['web'] : []),
  ];
  const visibleFields = VERSION_WRITE_FIELDS.filter((field) =>
    activeChannels.includes(field.channel),
  );
  const copyFields = VERSION_WRITE_FIELDS.filter((field) =>
    COPY_FIELDS.includes(field.name),
  );
  const prePushItems = filterChecklist(
    softwareReleaseChecklist.prePush,
    activeChannels,
  );
  const postPushItems = filterChecklist(
    softwareReleaseChecklist.postPush,
    activeChannels.length ? activeChannels : ['desktop', 'web'],
  );

  const closePanel = () => dispatch(authActions.closeAdminPanel());

  const goOverview = () => {
    setView('overview');
    setShipStep(1);
  };

  const startShip = () => {
    setJustPushed(false);
    setView('ship');
    setShipStep(1);
  };

  const pickShipChannels = (desktop, web) => {
    setShipDesktop(desktop);
    setShipWeb(web);
    setShipStep(2);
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
    if (adminPanelOpen) {
      setView('overview');
      setShipStep(1);
    }
  }, [adminPanelOpen]);

  useEffect(() => {
    if (!adminPanelOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') closePanel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [adminPanelOpen]);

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
        if (typeof data === 'string' && data !== 'nope') setNotesData(data);
      })
      .catch((e) => {
        console.log('Error --->', e);
      });
  }, []);

  useEffect(() => {
    refreshVersionHistory();
  }, []);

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
      if (MESSAGE_VERSION_FIELDS[key]) {
        if (
          Object.hasOwn(versionFormData, key) ||
          (live[key] != null && live[key] !== '')
        ) {
          payload[key] = resolvedMessageFor(
            key,
            live[MESSAGE_VERSION_FIELDS[key]],
          );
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
      if (MESSAGE_VERSION_FIELDS[key]) {
        if (
          Object.hasOwn(versionFormData, key) ||
          (live[key] != null && live[key] !== '')
        ) {
          payload[key] = resolvedMessageFor(key);
        }
        return;
      }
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
          if (mode === 'push') {
            setReleaseCheckboxes([]);
            setJustPushed(true);
            setView('overview');
            setShipStep(1);
          }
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

  const handleToggleReleaseCheckbox = (e) => {
    setReleaseCheckboxes((prevState) => {
      const oldState = [...prevState];
      const value = cleanStr(e.target.value);
      if (oldState.includes(value)) {
        return oldState.filter((item) => item !== value);
      }
      oldState.push(value);
      return oldState;
    });
  };

  const handleNotesChange = (e) => {
    setNotesData(e.target.value);
    setNotesNeedsToBeSaved(true);
  };

  const handleSaveNotes = () => {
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
              setView('overview');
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
    if (MESSAGE_VERSION_FIELDS[name]) {
      const versionKey = MESSAGE_VERSION_FIELDS[name];
      return (
        resolvedMessageFor(name, formValue(versionKey)) !== (live[name] ?? '')
      );
    }
    if (!Object.hasOwn(versionFormData, name)) return false;
    if (name === 'desktopVersionReleaseDate') {
      const asIso = datetimeLocalToUtcIso(versionFormData[name]);
      if (!asIso) return false;
      return asIso !== (live[name] ?? '');
    }
    return versionFormData[name] !== (live[name] ?? '');
  };

  const fieldPrefilledValue = (field) => {
    if (MESSAGE_VERSION_FIELDS[field.name]) {
      return messageTemplateFor(field.name);
    }
    if (Object.hasOwn(versionFormData, field.name)) {
      const staged = versionFormData[field.name];
      return staged == null ? '' : String(staged);
    }
    if (field.name === 'desktopVersionReleaseDate') return desktopDatePrefill;
    const value = live[field.name];
    if (value == null) return '';
    if (typeof value === 'object') return '';
    return String(value);
  };

  const renderField = (field) => (
    <div
      key={field.name + '-' + formEpoch}
      className={fieldIsHighlighted(field.name) ? styles.highlight : undefined}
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
          placeholder: field.placeholder || field.title,
        }}
        requiredError={{}}
        onChange={handleVersionFormChange}
        elmid={field.name}
      />
      {MESSAGE_VERSION_FIELDS[field.name] && (
        <div className={styles.messageHint}>
          <p className={styles.help}>
            Use {'{version}'} for the number. It follows the version field.
          </p>
          <p
            className={styles.messagePreview}
            data-elmid={field.name + '-preview'}
            data-testid={field.name + '-preview'}
          >
            Shows as: {resolvedMessageFor(field.name) || '(empty)'}
          </p>
        </div>
      )}
      {field.name === 'desktopVersionReleaseDate' &&
        !desktopDatePrefill &&
        live.desktopVersionReleaseDate && (
          <p className={styles['legacy-date-hint']}>
            Live date: {live.desktopVersionReleaseDate}
          </p>
        )}
    </div>
  );

  const renderChecklist = (items, prefix) => (
    <ul className={styles.checklist}>
      {items.map((item, index) => {
        const text = checklistText(item);
        const checked = releaseCheckboxes.includes(cleanStr(text));
        const id = `admin-checklist-${prefix}-${index}`;
        return (
          <li key={prefix + index} className={checked ? styles.checked : undefined}>
            <input
              type="checkbox"
              id={id}
              name={id}
              value={text}
              checked={checked}
              onChange={handleToggleReleaseCheckbox}
            />
            <label htmlFor={id}>{text}</label>
          </li>
        );
      })}
    </ul>
  );

  const reviewSummary = () => {
    const lines = [];
    if (shipDesktop && desktopNewer) {
      lines.push(`Desktop ${liveDesktop || '(none)'} → ${formDesktop}.`);
      lines.push(
        currentVersionIsScheduled
          ? `Banner after ${formatReleaseDateDisplay(desktopDateIso) || desktopDateLocal}.`
          : 'Banner as soon as you push.',
      );
    } else if (shipDesktop) {
      lines.push(`Desktop stays ${liveDesktop || '(none)'}.`);
    }
    if (shipDesktop) {
      const banner = resolvedMessageFor('desktopVersionMsg');
      if (banner) lines.push(`Banner: ${banner}`);
    }
    if (shipWeb && webNewer) {
      lines.push(`Web ${liveWeb || '(none)'} → ${formWeb}.`);
    } else if (shipWeb) {
      lines.push(`Web stays ${liveWeb || '(none)'}.`);
    }
    if (shipWeb) {
      const webMsg = resolvedMessageFor('webVersionMsg');
      if (webMsg) lines.push(`Web message: ${webMsg}`);
    }
    if (desktopNewer) {
      lines.push(
        desktopPushAllowed
          ? 'Files checked.'
          : 'Check download (or the hatch) is still required.',
      );
    }
    return lines.join(' ');
  };

  if (!adminPanelOpen) return null;

  return (
    <Fragment>
      <div className={styles.backdrop} onClick={closePanel} />
      <div
        className={styles.panel}
        id="apo-admin-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apo-admin-title"
      >
        <header className={styles.panelHeader}>
          <div>
            <p className={styles.kicker}>Admin</p>
            <h2 id="apo-admin-title" className={styles.panelTitle}>
              {view === 'ship' && 'Announce a release'}
              {view === 'edit' && 'Edit live banner'}
              {view === 'unpublish' && 'Undo last push'}
              {view === 'catalog' && 'Catalog utilities'}
              {view === 'overview' && 'Live versions'}
            </h2>
          </div>
          <button type="button" className={styles.closeBtn} onClick={closePanel}>
            Close
          </button>
        </header>

        {view !== 'overview' && (
          <button type="button" className={styles.backLink} onClick={goOverview}>
            ← Live versions
          </button>
        )}

        {view === 'overview' && (
          <div className={styles.body}>
            {justPushed && (
              <p className={styles.successBanner}>
                Push succeeded. Live versions below are current.
              </p>
            )}
            <div className={styles.statusGrid}>
              <section className={styles.statusCard}>
                <h3>Desktop</h3>
                <p className={styles.version}>{liveDesktop || '—'}</p>
                <p className={styles.meta}>
                  {formatReleaseDateDisplay(live.desktopVersionReleaseDate) ||
                    live.desktopVersionReleaseDate ||
                    'No banner date'}
                </p>
              </section>
              <section className={styles.statusCard}>
                <h3>Web</h3>
                <p className={styles.version}>{liveWeb || '—'}</p>
                <p className={styles.meta}>
                  {formatReleaseDateDisplay(live.webVersionReleaseDate) ||
                    live.webVersionReleaseDate ||
                    'No web date'}
                </p>
              </section>
            </div>
            <p className={styles.historyLine}>
              Last push:{' '}
              {lastPushedAt
                ? formatReleaseDateDisplay(lastPushedAt) || lastPushedAt
                : 'none yet'}
              . Unpublish would restore desktop{' '}
              {previousDesktop || '—'} / web {previousWeb || '—'}.
            </p>
            <div className={styles.actionRow}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={startShip}
              >
                Announce a release
              </button>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => setView('edit')}
              >
                Edit live banner
              </button>
              <button
                type="button"
                className={styles.quietBtn}
                onClick={() => setView('unpublish')}
              >
                Undo last push
              </button>
            </div>
            {justPushed && postPushItems.length > 0 && (
              <section className={styles.section}>
                <h3>After this push</h3>
                {renderChecklist(postPushItems, 'post')}
              </section>
            )}
            <section
              className={
                styles.notes +
                (notesNeedsToBeSaved ? ' ' + styles.highlight : '')
              }
            >
              <h3>Operator notes</h3>
              <textarea
                aria-label="Operator notes"
                value={notesData}
                onChange={handleNotesChange}
              />
              <button
                type="button"
                className={
                  styles.secondaryBtn +
                  (notesNeedsToBeSaved ? ' ' + styles.pulse : '')
                }
                onClick={handleSaveNotes}
              >
                Save Notes
              </button>
            </section>
            <button
              type="button"
              className={styles.textLink}
              onClick={() => setView('catalog')}
            >
              Catalog utilities
            </button>
          </div>
        )}

        {view === 'ship' && (
          <div className={styles.body}>
            <ol className={styles.steps} aria-label="Release steps">
              {SHIP_STEPS.map((step) => (
                <li
                  key={step.id}
                  className={
                    styles.step +
                    (shipStep === step.id ? ' ' + styles.stepActive : '') +
                    (shipStep > step.id ? ' ' + styles.stepDone : '')
                  }
                >
                  <button
                    type="button"
                    disabled={step.id > 1 && shipStep === 1}
                    onClick={() => {
                      if (step.id === 1 || shipStep >= step.id) setShipStep(step.id);
                    }}
                  >
                    {step.id}. {step.label}
                  </button>
                </li>
              ))}
            </ol>

            {shipStep === 1 && (
              <section className={styles.section}>
                <h3>What are you shipping?</h3>
                <p className={styles.help}>
                  This hides the other channel, skips dmg checks for web-only, and
                  filters the checklist.
                </p>
                <div className={styles.choiceRow}>
                  <button
                    type="button"
                    className={styles.choiceBtn}
                    onClick={() => pickShipChannels(true, false)}
                  >
                    Desktop only
                  </button>
                  <button
                    type="button"
                    className={styles.choiceBtn}
                    onClick={() => pickShipChannels(false, true)}
                  >
                    Web only
                  </button>
                  <button
                    type="button"
                    className={styles.choiceBtn}
                    onClick={() => pickShipChannels(true, true)}
                  >
                    Desktop and web
                  </button>
                </div>
              </section>
            )}

            {shipStep === 2 && (
              <section className={styles.section}>
                <h3>Files are live</h3>
                {renderChecklist(prePushItems, 'pre')}
                <div className={styles.stepNav}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => setShipStep(1)}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => setShipStep(3)}
                  >
                    Continue
                  </button>
                </div>
              </section>
            )}

            {shipStep === 3 && (
              <section className={styles.section}>
                <h3>Announcement</h3>
                <div className={styles.formGrid}>
                  {visibleFields.map(renderField)}
                </div>
                {shipDesktop && (
                  <div className={styles.preflightPanel} data-elmid="preflight-panel">
                    <h4>Check download</h4>
                    {!formValue('desktopManifestUrl') && (
                      <p className={styles.caution}>
                        Add a latest.json URL, or use the hatch if you already
                        verified the files.
                      </p>
                    )}
                    <button type="button" onClick={handlePreflight}>
                      Check download
                    </button>
                    {preflightResult && (
                      <p
                        className={
                          preflightResult.ok ? styles.successText : styles.caution
                        }
                      >
                        {summarizePreflight(preflightResult)}
                      </p>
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
                )}
                <div className={styles.stepNav}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => setShipStep(2)}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={() => setShipStep(4)}
                  >
                    Continue
                  </button>
                </div>
              </section>
            )}

            {shipStep === 4 && (
              <section className={styles.section}>
                <h3>Review and push</h3>
                <p className={styles.reviewCopy}>{reviewSummary()}</p>
                {shipDesktop && (
                  <div className={styles.preflightPanel} data-elmid="preflight-panel">
                    {preflightResult && (
                      <p
                        className={
                          preflightResult.ok ? styles.successText : styles.caution
                        }
                      >
                        {summarizePreflight(preflightResult)}
                      </p>
                    )}
                    <button type="button" onClick={handlePreflight}>
                      Check download
                    </button>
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
                )}
                {(desktopOlder || webOlder) && (
                  <p className={styles.caution}>
                    {desktopOlder
                      ? `Desktop form ${formDesktop || '(empty)'} is older than live ${liveDesktop}. `
                      : ''}
                    {webOlder
                      ? `Web form ${formWeb || '(empty)'} is older than live ${liveWeb}. `
                      : ''}
                    Push is hidden until neither channel is older than live.
                  </p>
                )}
                <div className={styles['new-version-button-container']}>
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
                  {!canPushVersions && !desktopOlder && !webOlder && (
                    <p className={styles.caution}>
                      Raise a version number on the announcement step to push.
                    </p>
                  )}
                </div>
                <div className={styles.stepNav}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => setShipStep(3)}
                  >
                    Back
                  </button>
                </div>
              </section>
            )}
          </div>
        )}

        {view === 'edit' && (
          <div className={styles.body}>
            <p className={styles.help}>
              This updates the live banner without changing version numbers.
              Unpublish restores the last Push, not this Save.
            </p>
            <div className={styles.formGrid}>{copyFields.map(renderField)}</div>
            <div className={styles.actionRow}>
              {hasCopyEdits && (
                <button
                  className={styles['new-version-save-button']}
                  type="submit"
                  onClick={handleSubmitVersionForm}
                >
                  Save copy
                </button>
              )}
            </div>
          </div>
        )}

        {view === 'unpublish' && (
          <div className={styles.body}>
            <p className={styles.help}>
              Restores the snapshot from the last Push. It does not undo a later
              Save.
            </p>
            <div className={styles.unpublishPanel} data-elmid="unpublish-panel">
              <label htmlFor="admin-unpublish-desktop">
                <input
                  type="checkbox"
                  id="admin-unpublish-desktop"
                  name="admin-unpublish-desktop"
                  checked={unpublishDesktop}
                  onChange={(e) => setUnpublishDesktop(e.target.checked)}
                />
                desktop {liveDesktop}
                {previousDesktop ? ` → ${previousDesktop}` : ` — ${NO_PREVIOUS_COPY}`}
              </label>
              <label htmlFor="admin-unpublish-web">
                <input
                  type="checkbox"
                  id="admin-unpublish-web"
                  name="admin-unpublish-web"
                  checked={unpublishWeb}
                  onChange={(e) => setUnpublishWeb(e.target.checked)}
                />
                web {liveWeb}
                {previousWeb ? ` → ${previousWeb}` : ` — ${NO_PREVIOUS_COPY}`}
              </label>
              <button
                type="button"
                className={styles.unpublishButton}
                onClick={handleUnpublish}
              >
                Unpublish
              </button>
            </div>
          </div>
        )}

        {view === 'catalog' && (
          <div className={styles.body}>
            <p className={styles.help}>
              Internal catalog utilities. Download Pics does not save files yet.
              Set Image URLs rewrites photo names in memory only.
            </p>
            <div className={styles.otherTools}>
              <button
                type="button"
                onClick={() => setShowImageDownload(!showImageDownload)}
              >
                Download Pics
              </button>
              {showImageDownload && <ImageDownload />}
              <button
                type="button"
                onClick={() => setSetImageURLS(!setImageURLS)}
              >
                Set Image URLs
              </button>
              {setImageURLS && <SetImageURLS />}
            </div>
          </div>
        )}
      </div>
    </Fragment>
  );
};

export default Admin;
