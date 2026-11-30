import { toTitleCase } from "./utility";
import { passwordRequirements } from "./usePasswordValidator";

const VALID_EMAIL_REGEX =
   /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

export function isBlankRegisterField(value) {
   return typeof value !== "string" || value.trim().length === 0;
}

export function validateRegisterInputs(inputNameObject, passwordValidator) {
   for (const key in inputNameObject) {
      const value = inputNameObject[key];

      if (isBlankRegisterField(value)) {
         return {
            valid: false,
            message:
               'The "' +
               toTitleCase(key, true) +
               '" field is empty. Please fill this in.'
         };
      }

      if (key === "email" && !value.match(VALID_EMAIL_REGEX)) {
         return {
            valid: false,
            message:
               "The email address is not a valid email format. Please use a standard email address."
         };
      }

      if (key === "email" && !value.includes(".")) {
         const confirmPeriod =
            typeof window !== "undefined" &&
            typeof window.confirm === "function"
               ? window.confirm(
                    'There does not appear to be period "." in the email address. If there is no period in this email address, click "OK" to submit the form.\n\nMost email addresses have a period and a suffix like ".com" or ".net". If this email address should have a period, then click "CANCEL" to return to the registration form'
                 )
               : true;
         if (!confirmPeriod) {
            return {
               valid: false,
               message: "Registration paused so the email can be corrected."
            };
         }
      }

      if (key === "password") {
         const passwordValidCheck = passwordValidator(value, true);
         if (!passwordValidCheck.isValid) {
            return {
               valid: false,
               message: `The password does not meet the requirements. It failed with these errors:<br/><br/>${passwordValidCheck.details
                  .map((error, i) => {
                     const groomedMessage = error.message
                        .replace("string", "password")
                        .replace("digit", "number");
                     return "   " + (i + 1) + ": " + groomedMessage + ". ";
                  })
                  .join(
                     "\n"
                  )}\n\nHere are all of the password requirements: ${passwordRequirements}`
            };
         }
      }
   }

   return {
      valid: true,
      message: "Everything checked out OK"
   };
}
