import usePasswordValidator, { validatePassword } from "./usePasswordValidator";

describe("validatePassword", () => {
   test("rejects short passwords and accepts 15 characters", () => {
      expect(validatePassword("Ab1cdefgh").isValid).toBe(false);
      expect(validatePassword("StudioPass12345").isValid).toBe(true);
      expect(validatePassword("password123").isValid).toBe(false);
   });

   test("hook wrapper returns the same 15-character result", () => {
      const check = usePasswordValidator();
      expect(check("StudioPass12345", true).isValid).toBe(true);
   });
});
