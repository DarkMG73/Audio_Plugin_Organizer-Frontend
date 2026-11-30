const fs = require("fs");
const path = require("path");

describe("Home FilterTools", () => {
   test("mounts FilterTools once", () => {
      const src = fs.readFileSync(path.join(__dirname, "Home.js"), "utf8");
      const matches = src.match(/<FilterTools\b/g) || [];
      expect(matches).toHaveLength(1);
   });
});
