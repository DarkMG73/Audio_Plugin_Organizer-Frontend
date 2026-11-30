const fs = require("fs");
const path = require("path");

test("App imports Home from shared-ui", () => {
   const src = fs.readFileSync(path.join(__dirname, "App.js"), "utf8");
   expect(src).toMatch(/from ["']\.\/shared-ui\/Pages\/Home\/Home["']/);
});

test("shared-ui exports Home", () => {
   const src = fs.readFileSync(
      path.join(__dirname, "shared-ui/index.js"),
      "utf8"
   );
   expect(src).toMatch(/Pages\/Home\/Home/);
   expect(
      fs.existsSync(path.join(__dirname, "shared-ui/Pages/Home/Home.js"))
   ).toBe(true);
});
