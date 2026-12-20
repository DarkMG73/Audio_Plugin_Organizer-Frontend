const fs = require("fs");
const path = require("path");
const { defineConfig, transformWithEsbuild } = require("vite");
const react = require("@vitejs/plugin-react");
const pkg = require("./package.json");

function writeVersionJson() {
  return {
    name: "write-version-json",
    apply: "build",
    closeBundle() {
      const payload = {
        version: pkg.version,
        builtAt: new Date().toISOString(),
      };
      const outFile = path.join(__dirname, "build", "version.json");
      fs.mkdirSync(path.dirname(outFile), { recursive: true });
      fs.writeFileSync(outFile, `${JSON.stringify(payload, null, 2)}\n`);
    },
  };
}

function jsxInJs() {
  return {
    name: "jsx-in-js",
    enforce: "pre",
    async transform(code, id) {
      if (!id.includes("/src/") || !id.endsWith(".js")) {
        return null;
      }
      if (id.includes("node_modules")) {
        return null;
      }
      return transformWithEsbuild(code, id, {
        loader: "jsx",
        jsx: "automatic",
      });
    },
  };
}

module.exports = defineConfig(({ mode }) => ({
  plugins: [jsxInJs(), react(), writeVersionJson()],
  base: "./",
  publicDir: "public",
  server: {
    port: 3000,
    open: true,
  },
  preview: {
    port: 3000,
  },
  build: {
    outDir: "build",
    sourcemap: true,
    emptyOutDir: true,
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify(
      mode === "production" ? "production" : "development"
    ),
    "process.env.REACT_APP_VERSION": JSON.stringify(pkg.version),
    "process.env.REACT_APP_NAME": JSON.stringify(pkg.name),
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        ".js": "jsx",
      },
    },
  },
}));
