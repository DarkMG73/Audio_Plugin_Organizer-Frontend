const { defineConfig, transformWithEsbuild } = require("vite");
const react = require("@vitejs/plugin-react");
const pkg = require("./package.json");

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
  plugins: [jsxInJs(), react()],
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
