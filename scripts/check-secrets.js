const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  "build",
  "dist",
  "coverage",
]);
const SKIP_FILES = new Set([
  "package-lock.json",
  "yarn.lock",
  "check-secrets.js",
]);
const PATTERNS = [
  { name: "api_secret string literal", re: /api_secret\s*:\s*['"`][^'"`]+['"`]/ },
  {
    name: "mongodb+srv with password",
    re: /mongodb\+srv:\/\/[^:/\s]+:[^@/\s]+@/,
    skipTests: true,
  },
  { name: "process.env.SECRET", re: /process\.env\.SECRET\b/ },
];

const hits = [];

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith(".") && entry.name !== ".github") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full);
      continue;
    }
    if (SKIP_FILES.has(entry.name)) continue;
    if (!/\.(js|jsx|ts|tsx|json|md|yml|yaml|env|example)$/i.test(entry.name)) {
      continue;
    }
    const text = fs.readFileSync(full, "utf8");
    const isTest = /\.test\.(js|jsx|ts|tsx)$/i.test(entry.name);
    for (const pattern of PATTERNS) {
      if (pattern.skipTests && isTest) continue;
      if (pattern.re.test(text)) {
        hits.push(path.relative(ROOT, full) + " (" + pattern.name + ")");
      }
    }
  }
}

walk(ROOT);
if (hits.length) {
  console.error("Possible secrets in tracked-style files:");
  hits.forEach((hit) => console.error("  " + hit));
  process.exit(1);
}
console.log("check-secrets.js: ok");
