const PLUGIN_EXTENSION = /\.(vst3|vst|component|aaxplugin|clap)$/i;

function cleanPluginKey(str) {
   return String(str || "")
      .toLowerCase()
      .replace(/waveshell[-_a-z0-9]*/g, "")
      .replace(/[\s_\-.'()[\]]/g, "");
}

function pluginNamesMatch(a, b) {
   const ca = cleanPluginKey(a);
   const cb = cleanPluginKey(b);
   if (!ca || !cb) return false;
   if (ca === cb) return true;
   if (ca.length >= 5 && cb.length >= 5 && (ca.includes(cb) || cb.includes(ca))) {
      return true;
   }
   return false;
}

function fileNameFromPluginFile(file) {
   return String(file || "").replace(PLUGIN_EXTENSION, "");
}

function basenameFromPath(filePath) {
   const parts = String(filePath || "").split(/[/\\]/);
   return parts[parts.length - 1] || "";
}

function fileStemFromHit(hit) {
   if (!hit || typeof hit !== "object") return "";
   const fromPath = fileNameFromPluginFile(basenameFromPath(hit.path));
   if (fromPath) return fromPath;
   return String(hit.name || "");
}

function bundleIdsMatch(a, b) {
   const ca = String(a || "")
      .trim()
      .toLowerCase();
   const cb = String(b || "")
      .trim()
      .toLowerCase();
   return Boolean(ca && cb && ca === cb);
}

function toolBundleId(tool) {
   if (!tool || typeof tool !== "object") return "";
   if (tool.bundleId) return String(tool.bundleId);
   const identifier = String(tool.identifier || "");
   if (identifier.includes(".")) return identifier;
   return "";
}

function asPluginHit(hitOrName) {
   if (!hitOrName) return null;
   if (typeof hitOrName === "object") {
      const name = String(hitOrName.name || fileStemFromHit(hitOrName) || "");
      if (!name && !hitOrName.bundleId) return null;
      return {
         name,
         path: hitOrName.path || "",
         format: String(hitOrName.format || "").toLowerCase(),
         company: hitOrName.company,
         bundleId: hitOrName.bundleId,
         version: hitOrName.version,
         copyright: hitOrName.copyright,
         auManufacturer: hitOrName.auManufacturer,
         auType: hitOrName.auType,
         categories: hitOrName.categories,
         metadataSource: hitOrName.metadataSource
      };
   }
   const raw = String(hitOrName);
   const match = raw.match(PLUGIN_EXTENSION);
   return {
      name: fileNameFromPluginFile(raw),
      path: "",
      format: match ? match[1].toLowerCase() : "",
      metadataSource: "filename"
   };
}

function emptyScanResult() {
   return { plugins: [], names: [], errors: [], scannedFolders: [] };
}

function isScanErrorPayload(raw) {
   if (!raw || typeof raw !== "object") return false;
   return raw.status === 524 || raw.code === 524;
}

function normalizeScanResult(raw) {
   if (!raw || typeof raw === "string" || isScanErrorPayload(raw)) {
      return emptyScanResult();
   }

   if (Array.isArray(raw)) {
      const plugins = raw
         .map((item) => asPluginHit(item))
         .filter(Boolean);
      return {
         plugins,
         names: plugins.map((plugin) =>
            plugin.format ? plugin.name + "." + plugin.format : plugin.name
         ),
         errors: [],
         scannedFolders: []
      };
   }

   const fromPlugins = Array.isArray(raw.plugins)
      ? raw.plugins.map((item) => asPluginHit(item)).filter(Boolean)
      : [];
   const legacyNames = Array.isArray(raw.names)
      ? raw.names
      : Array.isArray(raw.data)
        ? raw.data
        : [];
   const fromNames = legacyNames
      .filter((item) => typeof item === "string")
      .map((item) => asPluginHit(item))
      .filter(Boolean);

   const plugins = fromPlugins.length > 0 ? fromPlugins : fromNames;
   const names =
      legacyNames.length > 0
         ? legacyNames.filter((item) => typeof item === "string")
         : plugins.map((plugin) =>
              plugin.format ? plugin.name + "." + plugin.format : plugin.name
           );

   return {
      plugins,
      names,
      errors: Array.isArray(raw.errors) ? raw.errors : [],
      scannedFolders: Array.isArray(raw.scannedFolders) ? raw.scannedFolders : []
   };
}

function findLibraryMatch(hitOrName, allTools) {
   if (!allTools || typeof allTools !== "object") return null;
   const hit = asPluginHit(hitOrName);
   if (!hit) return null;

   const tools = Object.values(allTools).filter(
      (tool) => tool && tool._id !== "error"
   );

   if (hit.bundleId) {
      const bundleMatch = tools.find((tool) =>
         bundleIdsMatch(hit.bundleId, toolBundleId(tool))
      );
      if (bundleMatch) return bundleMatch;
   }

   const stem = fileStemFromHit(hit);
   const nameMatches = tools.filter((tool) => {
      return (
         pluginNamesMatch(hit.name, tool.masterLibraryID) ||
         pluginNamesMatch(hit.name, tool.name) ||
         (stem &&
            stem !== hit.name &&
            (pluginNamesMatch(stem, tool.masterLibraryID) ||
               pluginNamesMatch(stem, tool.name)))
      );
   });

   if (nameMatches.length === 0) return null;
   if (nameMatches.length === 1 || !hit.company) return nameMatches[0];

   const companyMatch = nameMatches.find((tool) =>
      pluginNamesMatch(hit.company, tool.company)
   );
   return companyMatch || nameMatches[0];
}

export {
   PLUGIN_EXTENSION,
   cleanPluginKey,
   pluginNamesMatch,
   fileNameFromPluginFile,
   asPluginHit,
   normalizeScanResult,
   findLibraryMatch
};
