const fs = require("fs");
const path = require("path");
const { defineConfig, transformWithEsbuild } = require("vite");
const react = require("@vitejs/plugin-react");
const pkg = require("./package.json");

function flattenHtml() {
  const outDir = path.resolve(__dirname, "../midi_plugin/ui/bundle");
  return {
    name: "flatten-html",
    closeBundle() {
      const nested = path.join(outDir, "midi-plugin.html");
      const dest = path.join(outDir, "index.html");
      if (!fs.existsSync(nested)) return;
      fs.renameSync(nested, dest);
      const leftover = path.join(outDir, "src");
      if (fs.existsSync(leftover)) {
        fs.rmSync(leftover, { recursive: true, force: true });
      }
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

module.exports = defineConfig({
  plugins: [jsxInJs(), react(), flattenHtml()],
  base: "./",
  publicDir: false,
  build: {
    outDir: path.resolve(__dirname, "../midi_plugin/ui/bundle"),
    emptyOutDir: true,
    sourcemap: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      input: path.resolve(__dirname, "midi-plugin.html"),
      output: {
        entryFileNames: "midi-plugin.js",
        chunkFileNames: "midi-plugin-[name].js",
        assetFileNames: (info) => {
          if (info.name && info.name.endsWith(".css")) return "midi-plugin.css";
          return "[name][extname]";
        },
      },
    },
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    "process.env.REACT_APP_VERSION": JSON.stringify(pkg.version),
    "process.env.REACT_APP_NAME": JSON.stringify("midi-manager-plugin"),
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        ".js": "jsx",
      },
    },
  },
});
