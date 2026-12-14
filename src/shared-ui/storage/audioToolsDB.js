import axios from 'axios';
import ipcExchange from '../clientController';
import { normalizeScanResult } from '../Hooks/pluginIdentity';

// HELPER FUNCTIONS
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

const PLUGIN_LIST_LIMIT = 50;
const PLUGIN_LIST_MAX_PAGES = 50;

function isElectronRenderer() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.electron && window.electron.ipcRenderer && window.electron.ipcRenderer.invoke)
  );
}

function userKey(user) {
  if (!user) return '';
  return String(user.id || user._id || '');
}

async function rememberLocalPlugin(user, plugin) {
  const userId = userKey(user);
  if (!isElectronRenderer() || !userId || !plugin) return;
  await ipcExchange('plugins:local-upsert', { userId, plugin });
}

export function listPluginsFromResponse(data) {
  if (!data || typeof data !== 'object') return [];
  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.audioPlugins)) return data.audioPlugins;
  return [];
}

async function fetchPluginPage(params, axiosConfig) {
  const res = await axios.get('/api/plugins', {
    ...axiosConfig,
    params,
  });
  return res.data;
}

async function fetchAllPluginPages(user, options) {
  const axiosConfig = { timeout: 60000 };
  const baseParams = user ? {} : { library: 'master' };
  const q =
    options && typeof options.q === 'string' ? options.q.trim().slice(0, 80) : '';
  if (q) baseParams.q = q;
  const first = await fetchPluginPage(
    { ...baseParams, page: 1, limit: PLUGIN_LIST_LIMIT },
    axiosConfig,
  );
  const imagesOEMData = Array.isArray(first.imagesOEMData)
    ? first.imagesOEMData
    : [];
  const items = listPluginsFromResponse(first).slice();
  let page = Number(first.page) || 1;
  const limit = Number(first.limit) || PLUGIN_LIST_LIMIT;
  let total = typeof first.total === 'number' ? first.total : null;

  while (
    items.length > 0 &&
    page < PLUGIN_LIST_MAX_PAGES &&
    (total == null || page * limit < total)
  ) {
    page += 1;
    const next = await fetchPluginPage(
      { ...baseParams, page, limit },
      axiosConfig,
    );
    const nextItems = listPluginsFromResponse(next);
    if (nextItems.length === 0) break;
    items.push(...nextItems);
    if (typeof next.total === 'number') total = next.total;
  }

  return { audioPlugins: items, imagesOEMData, syncError: null };
}

async function pushLocalPlugins(user, rows) {
  const toPatch = {};
  const toCreate = [];
  (rows || []).forEach((row) => {
    const id = String((row && row._id) || '');
    if (/^[a-f0-9]{24}$/i.test(id)) toPatch[id] = row;
    else toCreate.push(row);
  });
  if (Object.keys(toPatch).length > 0) {
    await UpdateManyAudioPlugins(toPatch, user);
  }
  if (toCreate.length > 0) {
    await saveManyPlugins({ user, theData: toCreate });
  }
}

/// GET THE PLUGINS/////////////////////////////
export const getData = async (user, options) => {
  let remote = { audioPlugins: [], imagesOEMData: [], syncError: null };
  let remoteError = null;
  try {
    remote = await fetchAllPluginPages(user, options);
  } catch (err) {
    remoteError = err;
    remote.syncError =
      (err && err.message) || 'Could not reach the plugin server.';
  }

  const userId = userKey(user);
  if (isElectronRenderer() && userId) {
    const synced = await ipcExchange('plugins:local-sync', {
      userId,
      remoteItems: remote.syncError ? [] : remote.audioPlugins,
      syncError: remote.syncError,
    });
    if (synced && synced.status !== 524 && Array.isArray(synced.items)) {
      if (
        Array.isArray(synced.toPush) &&
        synced.toPush.length > 0 &&
        !remote.syncError
      ) {
        try {
          await pushLocalPlugins(user, synced.toPush);
        } catch (err) {
          synced.syncError =
            synced.syncError ||
            (err && err.message) ||
            'Sync push failed.';
        }
      }
      return {
        audioPlugins: synced.items,
        imagesOEMData: remote.imagesOEMData,
        syncError: synced.syncError || remote.syncError,
      };
    }
    const local = await ipcExchange('plugins:local-list', { userId });
    if (local && Array.isArray(local.items)) {
      return {
        audioPlugins: local.items,
        imagesOEMData: remote.imagesOEMData,
        syncError:
          remote.syncError ||
          (local.items.length > 0
            ? 'Using the on-disk library. Sync did not finish.'
            : remote.syncError),
      };
    }
  }

  if (remoteError && !isElectronRenderer()) {
    throw remoteError;
  }
  return remote;
};

/// GET ONE PLUGIN /////////////////////////////
export const getPluginBy_Id = async (user, tool_Id) => {
  let axiosConfig = null;

  if (user) {
    axiosConfig = {
      headers: {
        'Content-Type': 'text/plain',
        Authorization: 'JWT ' + user.token,
      },
      timeout: 60000,
    };
  }

  const res = await axios.get('/api/plugins/' + tool_Id, axiosConfig);
  return res.data;
};

/// GET LOCAL PLUGINS/////////////////////////////
export const getLocalPluginData = async (user, pluginPathsObj, options) => {
  let comConfig = null;

  if (user) {
    comConfig = {
      headers: {
        'Content-Type': 'text/plain',
        Authorization: 'JWT ' + user.token,
      },
      timeout: 60000,
    };
  }
  try {
    const res = await ipcExchange(
      'plugins:find-local',
      {
        params: { ...pluginPathsObj },
        useDefaults: Boolean(options && options.useDefaults),
      },
      comConfig,
    );

    if (!res || res.status === 524 || res.code === 524) {
      return handleError(res || { message: 'Scan failed' }, 'getLocalPluginData');
    }

    return normalizeScanResult(res);
  } catch (error) {
    return handleError(error, 'getLocalPluginData');
  }
};

/// SAVE ONE /////////////////////////////////////
export async function savePlugin(userAndDataObject) {
  const axiosConfig = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'JWT ' + userAndDataObject.user.token,
    },
  };

  const response = await axios
    .post(`/api/plugins/`, { theData: userAndDataObject.theData }, axiosConfig)
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      // console.log("errors", err.response.data.err.message);
      return err;
    });
  if (response && response.status < 300) {
    await rememberLocalPlugin(
      userAndDataObject.user,
      response.data || userAndDataObject.theData,
    );
  }
  return response;
}

/// SAVE MANY /////////////////////////////////
export async function saveManyPlugins(userAndDataObject) {
  const axiosConfig = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'JWT ' + userAndDataObject.user.token,
    },
  };

  const response = await axios
    .post(`/api/plugins/bulk`, { theData: userAndDataObject.theData }, axiosConfig)
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      // console.log("errors", err.response.data.err.message);
      return err;
    });
  if (response && response.status < 300) {
    const saved = response.data;
    const rows = Array.isArray(saved)
      ? saved
      : Array.isArray(userAndDataObject.theData)
        ? userAndDataObject.theData
        : [];
    await Promise.all(
      rows.map((row) => rememberLocalPlugin(userAndDataObject.user, row)),
    );
  }
  return response;
}

/// UPDATE //////////////////////////////////
export async function updateAPlugin(id, dataObj, user) {
  const axiosConfig = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'JWT ' + user.token,
    },
  };

  const response = await axios
    .patch(`/api/plugins/${id}`, { dataObj }, axiosConfig)
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      // console.log("errors", err.response.data.err.message);
      return err;
    });
  if (response && response.status < 300) {
    await rememberLocalPlugin(user, response.data || { ...dataObj, _id: id });
  }
  return response;
}
/// UPDATE MANY//////////////////////////////////
export async function UpdateManyAudioPlugins(dataObj, user) {
  const axiosConfig = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'JWT ' + user.token,
    },
  };

  const response = await axios
    .patch(`/api/plugins/`, { dataObj }, axiosConfig)
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      // console.log("errors", err.response.data.err.message);
      return err;
    });
  return response;
}

/// DELETE ////////////////////////////////
export async function deleteAPlugin(id, user) {
  const axiosConfig = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'JWT ' + user.token,
    },
  };
  const response = await axios
    .delete(`/api/plugins/${id}`, axiosConfig)
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log('err', err);
      console.log('errors', err.response.data.err.message);
      return err;
    });
  if (response && response.status < 300 && isElectronRenderer()) {
    await ipcExchange('plugins:local-delete', {
      userId: userKey(user),
      id,
    });
  }
  return response;
}

/// DELETE ALL ///////////////////////////
export async function deleteAllPlugins(user) {
  const axiosConfig = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'JWT ' + user.token,
    },
  };
  const response = await axios
    .delete(`/api/plugins/`, axiosConfig)
    .then((res) => {
      return res;
    })
    .catch((err) => {
      console.log(
        '%c --> %cline:102%cerr',
        'color:#fff;background:#ee6f57;padding:3px;border-radius:2px',
        'color:#fff;background:#1f3c88;padding:3px;border-radius:2px',
        'color:#fff;background:rgb(3, 38, 58);padding:3px;border-radius:2px',
        err,
      );
      console.log('err', err);
      console.log('errors', err.response.data.err.message);
      return err;
    });
  return response;
}

/// GET AUDIO PLUGIN SCHEMA //////////////
export async function getSchemaForAudioPlugin() {
  const axiosConfig = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const output = await axios
    .get(`/api/plugins/model/`, axiosConfig)
    .then((res) => {
      return res.data.model;
    })
    .catch((err) => {
      const errOutput = { response: { request: {} } };
      console.log('err', err);
      console.log('errOutput', errOutput);

      if (err.code && err.code === 'ERR_NETWORK') {
        errOutput.response.status = 500;
        errOutput.response.statusText = err.message;
        errOutput.response.request.responseURL = err.config.baseURL;
      }
      return errOutput.response;
    });

  return output;
}
