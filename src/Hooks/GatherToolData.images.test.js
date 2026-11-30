const fs = require("fs");
const path = require("path");

describe("GatherToolData generic images", () => {
   test("does not require.context the generic plugin JPG folder", () => {
      const src = fs.readFileSync(
         path.join(__dirname, "GatherToolData.js"),
         "utf8"
      );
      const active = src
         .split("\n")
         .filter((line) => !line.trim().startsWith("//"))
         .join("\n");
      expect(active).not.toMatch(/require\.context\s*\(/);
   });
});
