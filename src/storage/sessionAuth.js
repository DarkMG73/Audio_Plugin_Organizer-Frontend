const JWT_STORE_KEY = "giProductionTool";

let memoryBearer = null;

export function isJwt(value) {
   return typeof value === "string" && value.split(".").length === 3;
}

export function publicUserFromAuthPayload(data) {
   if (!data || typeof data !== "object") {
      return data;
   }
   const user = { ...data };
   delete user.token;
   delete user.hash_password;
   return user;
}

export function setMemoryBearer(token) {
   memoryBearer = isJwt(token) ? token : null;
   return memoryBearer;
}

export function getMemoryBearer() {
   return memoryBearer;
}

export function clearMemoryBearer() {
   memoryBearer = null;
}

export function clearLegacyJwtStorage() {
   try {
      if (typeof sessionStorage !== "undefined") {
         sessionStorage.removeItem(JWT_STORE_KEY);
      }
   } catch (err) {
      /* ignore */
   }
   try {
      if (typeof localStorage !== "undefined") {
         localStorage.removeItem(JWT_STORE_KEY);
      }
   } catch (err) {
      /* ignore */
   }
}

export async function applyAuthToRequest(request) {
   const headers = request.headers || {};
   request.headers = headers;
   const token = getMemoryBearer();
   if (token) {
      headers.Authorization = "Bearer " + token;
      return request;
   }
   delete headers.Authorization;
   return request;
}

export { JWT_STORE_KEY };
