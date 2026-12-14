const PLUGIN_EXTENSION = /\.(vst3|vst|component|aaxplugin|clap)$/i;
const FORMAT_ORDER = ["vst3", "component", "aaxplugin", "clap", "vst"];
const FORMAT_LABELS = {
   vst3: "VST3",
   vst: "VST",
   component: "AU",
   aaxplugin: "AAX",
   clap: "CLAP"
};

function cleanPluginKey(str) {
   return String(str || "")
      .toLowerCase()
      .replace(/waveshell[-_a-z0-9]*/g, "")
      .replace(/[\s_\-.'()[\]]/g, "");
}

function uniqueStrings(values) {
   const seen = new Set();
   const out = [];
   (values || []).forEach((value) => {
      const text = String(value || "").trim();
      if (!text || seen.has(text)) return;
      seen.add(text);
      out.push(text);
   });
   return out;
}

function formatsFromHit(hit) {
   if (!hit) return [];
   const raw = [];
   if (Array.isArray(hit.formats)) raw.push(...hit.formats);
   if (hit.format) raw.push(hit.format);
   return uniqueStrings(
      raw.map((item) => String(item || "").toLowerCase())
   );
}

function sortFormats(formats) {
   return uniqueStrings(formats).sort((a, b) => {
      const ia = FORMAT_ORDER.indexOf(a);
      const ib = FORMAT_ORDER.indexOf(b);
      const ra = ia === -1 ? FORMAT_ORDER.length : ia;
      const rb = ib === -1 ? FORMAT_ORDER.length : ib;
      if (ra !== rb) return ra - rb;
      return a.localeCompare(b);
   });
}

function formatLabels(hitOrFormats) {
   const formats = Array.isArray(hitOrFormats)
      ? sortFormats(hitOrFormats.map((item) => String(item || "").toLowerCase()))
      : sortFormats(formatsFromHit(hitOrFormats));
   return formats
      .map((item) => FORMAT_LABELS[item] || item.toUpperCase())
      .join(" · ");
}

function metadataSourceRank(source) {
   if (source === "moduleinfo") return 3;
   if (source === "plist") return 2;
   if (source === "filename") return 1;
   return 0;
}

function pickFilled(primary, secondary) {
   const a = primary == null ? "" : String(primary).trim();
   if (a) return primary;
   const b = secondary == null ? "" : String(secondary).trim();
   if (b) return secondary;
   return undefined;
}

function mergePluginHits(a, b) {
   const primary =
      metadataSourceRank(a.metadataSource) >= metadataSourceRank(b.metadataSource)
         ? a
         : b;
   const secondary = primary === a ? b : a;
   const formats = sortFormats(formatsFromHit(a).concat(formatsFromHit(b)));
   const categories = uniqueStrings(
      [].concat(a.categories || [], b.categories || [])
   );
   return {
      name: pickFilled(primary.name, secondary.name) || "",
      path: pickFilled(primary.path, secondary.path) || "",
      format: formats[0] || String(primary.format || ""),
      formats,
      company: pickFilled(primary.company, secondary.company),
      bundleId: pickFilled(primary.bundleId, secondary.bundleId),
      version: pickFilled(primary.version, secondary.version),
      copyright: pickFilled(primary.copyright, secondary.copyright),
      auManufacturer: pickFilled(primary.auManufacturer, secondary.auManufacturer),
      auType: pickFilled(primary.auType, secondary.auType),
      categories: categories.length > 0 ? categories : undefined,
      iconDataUrl: primary.iconDataUrl || secondary.iconDataUrl,
      metadataSource: primary.metadataSource || secondary.metadataSource
   };
}

function identityKeysForHit(hit) {
   const keys = [];
   const bundleId = String(hit && hit.bundleId ? hit.bundleId : "")
      .trim()
      .toLowerCase();
   if (bundleId) keys.push("id:" + bundleId);
   const company = cleanPluginKey(hit && hit.company);
   const name = cleanPluginKey(hit && hit.name);
   if (company && name) keys.push("cn:" + company + ":" + name);
   else if (name) keys.push("name:" + name);
   return keys;
}

function scanPersistFields(hit, now) {
   const out = {};
   if (!hit || typeof hit !== "object") return out;
   const formats = sortFormats(formatsFromHit(hit));
   if (formats.length > 0) out.formats = formats;
   const bundleId = String(hit.bundleId || "").trim();
   if (bundleId) out.bundleId = bundleId;
   const version = String(hit.version || hit.bundleVersion || "").trim();
   if (version) out.bundleVersion = version;
   const pluginPath = String(hit.path || "").trim();
   if (pluginPath) out.path = pluginPath;
   out.lastSeenAt = (now || new Date()).toISOString();
   return out;
}

function mergeScanSighting(tool, hit, now) {
   if (!tool || typeof tool !== "object") return null;
   const id = tool._id || tool.dbID;
   if (!id) return null;
   const scan = scanPersistFields(hit, now);
   const formats = sortFormats(
      uniqueStrings([].concat(tool.formats || [], scan.formats || []))
   );
   const patch = {
      _id: id,
      dbID: id,
      lastSeenAt: scan.lastSeenAt
   };
   if (!String(tool.bundleId || "").trim() && scan.bundleId) {
      patch.bundleId = scan.bundleId;
   }
   if (formats.length > 0) patch.formats = formats;
   if (scan.bundleVersion) patch.bundleVersion = scan.bundleVersion;
   if (scan.path) patch.path = scan.path;
   return patch;
}

function scanPersistFormFields(hit, now) {
   const fields = scanPersistFields(hit, now);
   return Object.keys(fields).map((name) => ({
      name,
      title: name,
      type: "hidden",
      options: [],
      required: false,
      preFilledData: Array.isArray(fields[name])
         ? fields[name].join(",")
         : String(fields[name])
   }));
}

function withFormats(hit) {
   if (!hit) return hit;
   const formats = sortFormats(formatsFromHit(hit));
   if (formats.length === 0) return hit;
   return Object.assign({}, hit, {
      format: hit.format || formats[0],
      formats
   });
}

function dedupePluginHits(hits) {
   const list = Array.isArray(hits) ? hits.filter(Boolean) : [];
   if (list.length === 0) return [];

   const groups = [];
   const keyToIndex = new Map();

   function attachKeys(index, hit) {
      identityKeysForHit(hit).forEach((key) => keyToIndex.set(key, index));
   }

   function retarget(fromIndex, toIndex) {
      keyToIndex.forEach((value, key) => {
         if (value === fromIndex) keyToIndex.set(key, toIndex);
      });
   }

   list.forEach((raw) => {
      const hit = asPluginHit(raw);
      if (!hit) return;
      const keys = identityKeysForHit(hit);
      const matched = [];
      keys.forEach((key) => {
         if (!keyToIndex.has(key)) return;
         const idx = keyToIndex.get(key);
         if (!matched.includes(idx)) matched.push(idx);
      });

      if (matched.length === 0) {
         groups.push(hit);
         attachKeys(groups.length - 1, hit);
         return;
      }

      const target = matched[0];
      groups[target] = mergePluginHits(groups[target], hit);
      matched.slice(1).forEach((other) => {
         if (other === target || groups[other] == null) return;
         groups[target] = mergePluginHits(groups[target], groups[other]);
         groups[other] = null;
         retarget(other, target);
      });
      attachKeys(target, groups[target]);
   });

   return groups.filter(Boolean).map(withFormats);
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
      const format = String(hitOrName.format || "").toLowerCase();
      const formats = sortFormats(formatsFromHit({ ...hitOrName, format }));
      return {
         name,
         path: hitOrName.path || "",
         format,
         formats: formats.length > 0 ? formats : undefined,
         company: hitOrName.company,
         bundleId: hitOrName.bundleId,
         version: hitOrName.version,
         copyright: hitOrName.copyright,
         auManufacturer: hitOrName.auManufacturer,
         auType: hitOrName.auType,
         categories: hitOrName.categories,
         iconDataUrl: hitOrName.iconDataUrl,
         metadataSource: hitOrName.metadataSource
      };
   }
   const raw = String(hitOrName);
   const match = raw.match(PLUGIN_EXTENSION);
   const format = match ? match[1].toLowerCase() : "";
   return {
      name: fileNameFromPluginFile(raw),
      path: "",
      format,
      formats: format ? [format] : undefined,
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
      const plugins = dedupePluginHits(
         raw.map((item) => asPluginHit(item)).filter(Boolean)
      );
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

   const plugins = dedupePluginHits(
      fromPlugins.length > 0 ? fromPlugins : fromNames
   );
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

function summarizeScan({
   hits = [],
   allTools = {},
   ignoredPlugins = [],
   missingIgnoredPlugins = []
} = {}) {
   const ignored = new Set((ignoredPlugins || []).map((name) => String(name)));
   const missingIgnored = new Set(
      (missingIgnoredPlugins || []).map((name) => String(name))
   );
   const tools = Object.values(allTools || {}).filter(
      (tool) => tool && tool._id !== "error"
   );

   let newCount = 0;
   let unchangedCount = 0;
   const matchedIds = new Set();

   (hits || []).forEach((hit) => {
      const match = findLibraryMatch(hit, allTools);
      if (match) {
         unchangedCount += 1;
         if (match._id) matchedIds.add(String(match._id));
         return;
      }
      const name = hit && hit.name ? String(hit.name) : "";
      if (name && !ignored.has(name)) newCount += 1;
   });

   const missingCount = tools.filter((tool) => {
      if (matchedIds.has(String(tool._id))) return false;
      const name = String(tool.name || "");
      const master = String(tool.masterLibraryID || "");
      for (const ignoredName of missingIgnored) {
         if (
            pluginNamesMatch(ignoredName, name) ||
            pluginNamesMatch(ignoredName, master)
         ) {
            return false;
         }
      }
      return true;
   }).length;

   return { newCount, missingCount, unchangedCount };
}

export {
   PLUGIN_EXTENSION,
   FORMAT_LABELS,
   cleanPluginKey,
   pluginNamesMatch,
   fileNameFromPluginFile,
   asPluginHit,
   formatLabels,
   dedupePluginHits,
   scanPersistFields,
   scanPersistFormFields,
   mergeScanSighting,
   normalizeScanResult,
   findLibraryMatch,
   summarizeScan
};
