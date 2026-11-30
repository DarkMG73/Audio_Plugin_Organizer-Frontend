import { validateRegisterInputs } from "./validateRegisterInputs";
import usePasswordValidator from "./usePasswordValidator";

const passwordValidator = usePasswordValidator();

describe("validateRegisterInputs", () => {
   test("rejects empty name, email, and password", () => {
      expect(
         validateRegisterInputs(
            { userName: "", email: "a@b.com", password: "StudioPass123" },
            passwordValidator
         ).valid
      ).toBe(false);

      expect(
         validateRegisterInputs(
            { userName: "Ada", email: "   ", password: "StudioPass123" },
            passwordValidator
         ).message
      ).toMatch(/email/i);

      expect(
         validateRegisterInputs(
            { userName: "Ada", email: "ada@studio.com", password: "" },
            passwordValidator
         ).valid
      ).toBe(false);
   });

   test("accepts a 15-character password that meets the API rules", () => {
      const result = validateRegisterInputs(
         {
            userName: "Ada",
            email: "ada@studio.com",
            password: "StudioPass12345"
         },
         passwordValidator
      );
      expect(result.valid).toBe(true);
   });
});
