const DENYLIST = [
   "password",
   "password123",
   "passw0rd",
   "1234567890",
   "audiopluginorganizer",
   "pluginorganizer",
   "audio plugin organizer"
];

export const passwordRequirements =
   "The password must be at least 10 characters, include at least one letter and one number, and must not be a common or personal value.";

function normalizeCandidate(value) {
   return String(value || "").trim().toLowerCase();
}

function denylistForEmail(email) {
   const extra = [];
   const local = String(email || "").split("@")[0];
   if (local) {
      extra.push(normalizeCandidate(local));
   }
   return DENYLIST.concat(extra);
}

export function validatePassword(password, options) {
   const details = [];
   const value = password == null ? "" : String(password);
   const email = options && options.email;

   if (value.length < 10) {
      details.push({ message: "The password must be at least 10 characters." });
   }
   if (!/[A-Za-z]/.test(value)) {
      details.push({ message: "The password must include at least one letter." });
   }
   if (!/\d/.test(value)) {
      details.push({ message: "The password must include at least one number." });
   }
   if (/\s/.test(value)) {
      details.push({ message: "The password cannot contain spaces." });
   }

   const lowered = normalizeCandidate(value);
   const blocked = denylistForEmail(email);
   if (blocked.indexOf(lowered) !== -1) {
      details.push({
         message: "The password is too common or too similar to your account."
      });
   }

   return {
      isValid: details.length === 0,
      details
   };
}

const usePasswordValidator = () => {
   return function checkPassword(passwordToCheck, _returnList, options) {
      if (options && typeof options === "object") {
         return validatePassword(passwordToCheck, options);
      }
      if (
         _returnList &&
         typeof _returnList === "object" &&
         !Array.isArray(_returnList)
      ) {
         return validatePassword(passwordToCheck, _returnList);
      }
      return validatePassword(passwordToCheck, {});
   };
};

export default usePasswordValidator;
