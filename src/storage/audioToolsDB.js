import axios from "axios";
import ipcExchange from "../clientController";

// HELPER FUNCTIONS
const handleError = (error, functionName) => {
   const defaultMessage = `There was an error. Advise the website admin the following error occurred:\\n\\nEA-U-${functionName}`;
   if (Object.hasOwn(error, "data")) {
      if (
         Object.hasOwn(error.data, "message") &&
         error.data.message.constructor === String
      )
         return error.message + "\\n\\nFunction name: " + functionName;
      return defaultMessage;
   }

   if (!Object.hasOwn(error, "data")) {
      if (
         Object.hasOwn(error, "message") &&
         error.message.constructor === String
      )
         return error.message + "\\n\\nFunction name: " + functionName;
      return defaultMessage;
   }

   return defaultMessage;
};

const PLUGIN_LIST_LIMIT = 50;
const PLUGIN_LIST_MAX_PAGES = 50;

export function listPluginsFromResponse(data) {
   if (!data || typeof data !== "object") return [];
   if (Array.isArray(data.items)) return data.items;
   if (Array.isArray(data.audioPlugins)) return data.audioPlugins;
   return [];
}

async function fetchPluginPage(params, axiosConfig) {
   const res = await axios.get("/api/plugins", {
      ...axiosConfig,
      params
   });
   return res.data;
}

/// GET THE PLUGINS/////////////////////////////
export const getData = async (user) => {
   const axiosConfig = { timeout: 60000 };
   const baseParams = user ? {} : { library: "master" };
   const first = await fetchPluginPage(
      { ...baseParams, page: 1, limit: PLUGIN_LIST_LIMIT },
      axiosConfig
   );
   const imagesOEMData = Array.isArray(first.imagesOEMData)
      ? first.imagesOEMData
      : [];
   const items = listPluginsFromResponse(first).slice();
   let page = Number(first.page) || 1;
   const limit = Number(first.limit) || PLUGIN_LIST_LIMIT;
   let total = typeof first.total === "number" ? first.total : null;

   while (
      items.length > 0 &&
      page < PLUGIN_LIST_MAX_PAGES &&
      (total == null || page * limit < total)
   ) {
      page += 1;
      const next = await fetchPluginPage(
         { ...baseParams, page, limit },
         axiosConfig
      );
      const nextItems = listPluginsFromResponse(next);
      if (nextItems.length === 0) break;
      items.push(...nextItems);
      if (typeof next.total === "number") total = next.total;
   }

   return { audioPlugins: items, imagesOEMData };
};

/// GET ONE PLUGIN /////////////////////////////
export const getPluginBy_Id = async (user, tool_Id) => {
   let axiosConfig = null;

   if (user) {
      axiosConfig = {
         headers: {
            "Content-Type": "text/plain",
            Authorization: "JWT " + user.token
         },
         timeout: 60000
      };
   }

   const res = await axios.get("/api/plugins/" + tool_Id, axiosConfig);
   return res.data;
};

/// GET LOCAL PLUGINS/////////////////////////////
export const getLocalPluginData = async (user, pluginPathsObj) => {
   let comConfig = null;

   if (user) {
      comConfig = {
         headers: {
            "Content-Type": "text/plain",
            Authorization: "JWT " + user.token
         },
         timeout: 60000
      };
   }
   try {
      const res = await ipcExchange(
         "plugins:find-local",
         { params: { ...pluginPathsObj } },
         comConfig
      );

      return res.data;
   } catch (error) {
      return handleError(error, "getLocalPluginData");
   }
};

/// SAVE ONE /////////////////////////////////////
export async function savePlugin(userAndDataObject) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + userAndDataObject.user.token
      }
   };

   const response = await axios
      .post(`/api/plugins/`, userAndDataObject, axiosConfig)
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log("err", err);
         // console.log("errors", err.response.data.err.message);
         return err;
      });
   return response;
}

/// SAVE MANY /////////////////////////////////
export async function saveManyPlugins(userAndDataObject) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + userAndDataObject.user.token
      }
   };

   const response = await axios
      .post(`/api/plugins/bulk`, userAndDataObject, axiosConfig)
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log("err", err);
         // console.log("errors", err.response.data.err.message);
         return err;
      });
   return response;
}

/// UPDATE //////////////////////////////////
export async function updateAPlugin(id, dataObj, user) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + user.token
      }
   };

   const response = await axios
      .patch(`/api/plugins/${id}`, { dataObj }, axiosConfig)
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log("err", err);
         // console.log("errors", err.response.data.err.message);
         return err;
      });
   return response;
}
/// UPDATE MANY//////////////////////////////////
export async function UpdateManyAudioPlugins(dataObj, user) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + user.token
      }
   };

   const response = await axios
      .patch(`/api/plugins/`, { dataObj }, axiosConfig)
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log("err", err);
         // console.log("errors", err.response.data.err.message);
         return err;
      });
   return response;
}

/// DELETE ////////////////////////////////
export async function deleteAPlugin(id, user) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + user.token
      }
   };
   const response = await axios
      .delete(`/api/plugins/${id}`, axiosConfig)
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log("err", err);
         console.log("errors", err.response.data.err.message);
         return err;
      });
   return response;
}

/// DELETE ALL ///////////////////////////
export async function deleteAllPlugins(user) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + user.token
      }
   };
   const response = await axios
      .delete(`/api/plugins/`, axiosConfig)
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log(
            "%c --> %cline:102%cerr",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(3, 38, 58);padding:3px;border-radius:2px",
            err
         );
         console.log("err", err);
         console.log("errors", err.response.data.err.message);
         return err;
      });
   return response;
}

/// GET AUDIO PLUGIN SCHEMA //////////////
export async function getSchemaForAudioPlugin() {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json"
      }
   };

   const output = await axios
      .get(`/api/plugins/model/`, axiosConfig)
      .then((res) => {
         return res.data.model;
      })
      .catch((err) => {
         const errOutput = { response: { request: {} } };
         console.log("err", err);
         console.log("errOutput", errOutput);

         if (err.code && err.code === "ERR_NETWORK") {
            errOutput.response.status = 500;
            errOutput.response.statusText = err.message;
            errOutput.response.request.responseURL = err.config.baseURL;
         }
         return errOutput.response;
      });

   return output;
}
