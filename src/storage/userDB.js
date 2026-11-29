import axios from "axios";
import Storage from "../storage/storage";
import {
   clearLegacyJwtStorage,
   clearMemoryBearer,
   publicUserFromAuthPayload,
   setMemoryBearer
} from "./sessionAuth";

axios.defaults.withCredentials = true;

function isElectronRenderer() {
   return typeof window !== "undefined" && window.electron;
}

export async function registerAUser(user) {
   const output = await axios
      .post(`/api/users/auth/register/`, user)
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log(
            "%c --> %cline:12%cerr",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(130, 57, 53);padding:3px;border-radius:2px",
            err
         );
         const error = err.response;
         console.log(
            "%c --> %cline:14%cerror",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(130, 57, 53);padding:3px;border-radius:2px",
            error
         );
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         ) {
            if (error.data.message.constructor === String) return error;

            if (Object.hasOwn(error.data.message, "code")) {
               // MongoDB error 11000 is a duplicate error
               if (error.data.message.code === 11000) {
                  console.log(
                     "%c --> %cline:51%c(error.data.message.code === 11000",
                     "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
                     "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
                     "color:#fff;background:rgb(251, 178, 23);padding:3px;border-radius:2px",
                     error.data.message.code === 11000
                  );
                  const errorMessage = {
                     status: 400,
                     message: `${error.data.message.keyValue.email} is already being used in the database. Please use a different email address or login with this email address and the password originally set.`
                  };
                  return errorMessage;
               }
               return error.message.code;
            }
         }

         console.log("error", error);
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         )
            console.log("errors", error.data.message);
      });

   return output;
}

export async function updateUserPluginPaths(user, dataObj) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + user.token
      }
   };

   const output = await axios
      .post(`/api/users/auth/update-plugin-paths/`, { dataObj }, axiosConfig)
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log(
            "%c --> %cline:12%cerr",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(130, 57, 53);padding:3px;border-radius:2px",
            err
         );
         const error = err.response;
         console.log(
            "%c --> %cline:14%cerror",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(130, 57, 53);padding:3px;border-radius:2px",
            error
         );
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         ) {
            console.log(
               "%c --> %cline:30%cerror.data.hasOwnProperty(message)",
               "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
               "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
               "color:#fff;background:rgb(252, 157, 154);padding:3px;border-radius:2px",
               Object.hasOwn(error.data, "message")
            );

            if (error.data.message.constructor === String) return error;

            if (Object.hasOwn(error.data.message, "code")) {
               console.log(
                  "%c --> %cline:41%cerror.data.message.hasOwnProperty(code)",
                  "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
                  "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
                  "color:#fff;background:rgb(56, 13, 49);padding:3px;border-radius:2px",
                  Object.hasOwn(error.data.message, "code")
               );
               // MongoDB error 11000 is a duplicate error
               if (error.data.message.code === 11000) {
                  console.log(
                     "%c --> %cline:51%c(error.data.message.code === 11000",
                     "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
                     "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
                     "color:#fff;background:rgb(251, 178, 23);padding:3px;border-radius:2px",
                     error.data.message.code === 11000
                  );
                  const errorMessage = {
                     status: 400,
                     message: `${error.data.message.keyValue.email} is already being used in the database. Please use a different email address or login with this email address and the password originally set.`
                  };
                  return errorMessage;
               }
               return error.message.code;
            }
         }

         console.log("error", error);
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         )
            console.log("errors", error.data.message);
      });

   return output;
}
export async function updateIgnoredPlugins(user, dataArray) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + user.token
      }
   };

   const output = await axios
      .post(
         `/api/users/auth/update-ignored-plugins/`,
         { dataArray },
         axiosConfig
      )
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log(
            "%c --> %cline:12%cerr",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(130, 57, 53);padding:3px;border-radius:2px",
            err
         );
         const error = err.response;
         console.log(
            "%c --> %cline:14%cerror",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(130, 57, 53);padding:3px;border-radius:2px",
            error
         );
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         ) {
            if (error.data.message.constructor === String) return error;

            if (Object.hasOwn(error.data.message, "code")) {
               // MongoDB error 11000 is a duplicate error
               if (error.data.message.code === 11000) {
                  console.log(
                     "%c --> %cline:51%c(error.data.message.code === 11000",
                     "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
                     "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
                     "color:#fff;background:rgb(251, 178, 23);padding:3px;border-radius:2px",
                     error.data.message.code === 11000
                  );
                  const errorMessage = {
                     status: 400,
                     message: `${error.data.message.keyValue.email} is already being used in the database. Please use a different email address or login with this email address and the password originally set.`
                  };
                  return errorMessage;
               }
               return error.message.code;
            }
         }

         console.log("error", error);
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         )
            console.log("errors", error.data.message);
      });

   return output;
}
export async function updateMissingIgnoredPlugins(user, dataArray) {
   const axiosConfig = {
      headers: {
         "Content-Type": "application/json",
         Authorization: "JWT " + user.token
      }
   };

   const output = await axios
      .post(
         `/api/users/auth/update-missing-ignored-plugins/`,
         { dataArray },
         axiosConfig
      )
      .then((res) => {
         return res;
      })
      .catch((err) => {
         console.log(
            "%c --> %cline:12%cerr",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(130, 57, 53);padding:3px;border-radius:2px",
            err
         );
         const error = err.response;
         console.log(
            "%c --> %cline:14%cerror",
            "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
            "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
            "color:#fff;background:rgb(130, 57, 53);padding:3px;border-radius:2px",
            error
         );
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         ) {
            if (error.data.message.constructor === String) return error;

            if (Object.hasOwn(error.data.message, "code")) {
               // MongoDB error 11000 is a duplicate error
               if (error.data.message.code === 11000) {
                  console.log(
                     "%c --> %cline:51%c(error.data.message.code === 11000",
                     "color:#fff;background:#ee6f57;padding:3px;border-radius:2px",
                     "color:#fff;background:#1f3c88;padding:3px;border-radius:2px",
                     "color:#fff;background:rgb(251, 178, 23);padding:3px;border-radius:2px",
                     error.data.message.code === 11000
                  );
                  const errorMessage = {
                     status: 400,
                     message: `${error.data.message.keyValue.email} is already being used in the database. Please use a different email address or login with this email address and the password originally set.`
                  };
                  return errorMessage;
               }
               return error.message.code;
            }
         }

         console.log("error", error);
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         )
            console.log("errors", error.data.message);
      });

   return output;
}

export async function setUserCookie(user) {
   clearLegacyJwtStorage();
   if (isElectronRenderer() && user && user.token) {
      setMemoryBearer(user.token);
   } else {
      clearMemoryBearer();
   }
   const output = Promise.resolve({
      data: { cookie: null, user: publicUserFromAuthPayload(user) },
      status: 202
   });

   // const output = await axios
   //   .post(`/api/users/auth/setCookie`, { user, withCredentials: true })
   //   .then((res) => {
   //     console.log("res.data", res.data);
   //     return res;
   //   })
   //   .catch((err) => {
   //     console.log("err", err);
   //     console.log("errors", err.response.data.message);
   //     return err.response;
   //   });

   return output;
}

export async function deleteUserCookie() {
   clearMemoryBearer();
   clearLegacyJwtStorage();
   try {
      const res = await axios.post(
         `/api/users/auth/logout`,
         {},
         { withCredentials: true }
      );
      return res;
   } catch (err) {
      try {
         return await axios.get(`/api/users/auth/deleteCookie`, {
            withCredentials: true
         });
      } catch (fallbackErr) {
         return fallbackErr && fallbackErr.response
            ? fallbackErr.response
            : { status: 0 };
      }
   }
}

export async function getUserCookie() {
   clearLegacyJwtStorage();
   try {
      const res = await axios.get(`/api/users/auth/get_user_by_token/`, {
         withCredentials: true
      });
      return {
         status: res.status,
         data: {
            cookie: null,
            user: publicUserFromAuthPayload(res.data)
         }
      };
   } catch (err) {
      return err && err.response
         ? { status: err.response.status, data: { cookie: null, user: null } }
         : { status: 401, data: { cookie: null, user: null } };
   }
}

export async function sign_inAUser(token) {
   const output = await axios
      .post(`/api/users/auth/sign_in/`, token)
      .then((res) => {
         return res;
      })
      .catch((error) => {
         console.log("error", error);
         if (
            Object.hasOwn(error, "data") &&
            Object.hasOwn(error.data, "message")
         )
            console.log("errors", error.response.data.message);
         return error.response;
      });

   return output;
}

export async function requestPasswordReset(email) {
   const output = await axios
      .post(`/api/users/auth/forgot_password`, { email })
      .then((res) => {
         return res;
      })
      .catch((error) => {
         return error && error.response ? error.response : { status: 0 };
      });

   return output;
}

export async function getUserUserByToken(token) {
   const headers = {};
   if (token) {
      headers.Authorization = "JWT " + token;
   }
   const output = await axios
      .get(`/api/users/auth/get_user_by_token/`, {
         headers,
         withCredentials: true
      })
      .then((res) => {
         return publicUserFromAuthPayload(res.data);
      })
      .catch((err) => {
         console.log("err", err);

         return err.response;
      });

   return output;
}

export const addToUserNameMemory = (user, userNameMemory) => {
   if (!user || !user.email) {
      return;
   }
   const maxMemoryLimit = 2;
   const existing = Array.isArray(userNameMemory) ? userNameMemory : [];
   const newUserMemory = [user.email, ...existing];
   const newListSet = new Set();
   newUserMemory.forEach((name) => newListSet.add(name));
   const newListArray = Array.from(newListSet);
   const trimmedList = newListArray.slice(0, maxMemoryLimit);

   Storage("ADD", trimmedList, "appUserNameMemory");
};

export const getUserNameMemory = async () => {
   const output = new Promise((resolve) => {
      const appUserNameMemory = Storage("GET", {}, "appUserNameMemory");

      let status = 400;

      if (appUserNameMemory) status = 202;

      resolve({
         data: {
            appUserNameMemory
         },
         status
      });
   });
   return output;
};
