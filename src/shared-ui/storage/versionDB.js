import axios from 'axios';
import ipcExchange from '../clientController';

axios.defaults.withCredentials = true;

export const FALLBACK_DESKTOP_DOWNLOAD_URL =
  'https://www.glassinteractive.com/download-the-audio-plugin-organizer';

export const FALLBACK_APP_VERSIONS = {
  desktopVersion: '',
  desktopVersionReleaseDate: '',
  desktopVersionMsg: '',
  webVersion: '',
  webVersionReleaseDate: '',
  webVersionMsg: '',
  desktopVersionDownloadLink: FALLBACK_DESKTOP_DOWNLOAD_URL,
  desktopManifestUrl: '',
};

const VERSION_UPDATE_FIELDS = [
  'desktopVersion',
  'desktopVersionReleaseDate',
  'desktopVersionMsg',
  'desktopVersionDownloadLink',
  'desktopManifestUrl',
  'webVersion',
  'webVersionReleaseDate',
  'webVersionMsg',
];

const jsonConfig = {
  headers: {
    'Content-Type': 'application/json',
  },
};

const handleError = (error, functionName) => {
  const defaultMessage = `There was an error. Advise the website admin the following error occurred:\\n\\nEA-U-${functionName}`;
  if (Object.hasOwn(error, 'data')) {
    if (
      Object.hasOwn(error.data, 'message') &&
      error.data.message.constructor === String
    )
      return error.message + '\\n\\nFunction name: ' + functionName;
    return defaultMessage;
  }

  if (!Object.hasOwn(error, 'data')) {
    if (Object.hasOwn(error, 'message') && error.message.constructor === String)
      return error.message + '\\n\\nFunction name: ' + functionName;
    return defaultMessage;
  }

  return defaultMessage;
};

const isValidLocalVersion = (localData) =>
  localData &&
  typeof localData === 'object' &&
  typeof localData.versionNumber === 'string';

const webLocalVersion = () => ({
  versionNumber:
    (typeof process !== 'undefined' &&
      process.env &&
      process.env.REACT_APP_VERSION) ||
    '',
  versionName: 'Web',
  copyrightDate: '',
  appName: 'Audio Plugin Organizer',
  platform: 'web',
});

export function sanitizeAppVersionPayload(dataObj) {
  const output = {};
  VERSION_UPDATE_FIELDS.forEach((key) => {
    if (dataObj && Object.prototype.hasOwnProperty.call(dataObj, key)) {
      output[key] = dataObj[key];
    }
  });
  return output;
}

/// GET LOCAL APP VERSION /////////////////////////////
export const getLocalAppVersion = async () => {
  const hasIpc =
    typeof window !== 'undefined' && window.electron && window.electron.ipcRenderer;
  if (hasIpc) {
    try {
      const res = await ipcExchange('appVersion:find-local', {});
      if (isValidLocalVersion(res)) return res;
    } catch (error) {
      return handleError(error, 'getLocalPluginData');
    }
  }
  return webLocalVersion();
};

/// GET THE APP VERSIONS /////////////////////////////
export const getAppVersions = async () => {
  const localData = await getLocalAppVersion();
  const localMerge = isValidLocalVersion(localData) ? { localData } : {};
  const axiosConfig = {
    headers: {
      'Content-Type': 'application/json',
    },
    maxBodyLength: Infinity,
    timeout: 60000,
  };

  try {
    const res = await axios.get('/api/app-versions/get', axiosConfig);
    const remote = Array.isArray(res.data) ? res.data[0] : res.data;
    if (!remote || typeof remote !== 'object') {
      return { ...FALLBACK_APP_VERSIONS, ...localMerge };
    }
    return {
      ...FALLBACK_APP_VERSIONS,
      ...remote,
      ...localMerge,
      desktopVersionDownloadLink:
        remote.desktopVersionDownloadLink || FALLBACK_DESKTOP_DOWNLOAD_URL,
    };
  } catch (e) {
    console.log('ERROR --->', e);
    return { ...FALLBACK_APP_VERSIONS, ...localMerge };
  }
};

const asAxiosResult = (err) => err?.response || err;

/// UPDATE APP VERSIONS //////////////////////////////////
export async function updateAppVersions(dataObj, options = {}) {
  const mode = options && options.mode;
  const response = await axios
    .post(
      `/api/app-versions/update/`,
      { dataObj: sanitizeAppVersionPayload(dataObj), mode },
      jsonConfig,
    )
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      return asAxiosResult(err);
    });
  return response;
}

export async function preflightAppVersions({ manifestUrl, landingUrl }) {
  const response = await axios
    .post(
      '/api/app-versions/preflight',
      { manifestUrl, landingUrl },
      jsonConfig,
    )
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      return asAxiosResult(err);
    });
  return response;
}

export async function unpublishAppVersions({ channels }) {
  const response = await axios
    .post('/api/app-versions/unpublish', { channels }, jsonConfig)
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      return asAxiosResult(err);
    });
  return response;
}

export async function getAppVersionHistory({ limit } = {}) {
  const config = { ...jsonConfig };
  if (limit != null) config.params = { limit };
  const response = await axios
    .get('/api/app-versions/history', config)
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      return asAxiosResult(err);
    });
  return response;
}
