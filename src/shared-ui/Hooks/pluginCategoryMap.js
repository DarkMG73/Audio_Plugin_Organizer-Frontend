const VENDOR_CATEGORY_MAP = {
   "fx|eq": ["Category ~ Audio Effects", "Frequency Control ~ EQ"],
   "fx|filter": ["Category ~ Audio Effects", "Frequency Control ~ Filter"],
   "fx|dynamics": ["Category ~ Audio Effects", "Dynamics ~ Compressor"],
   "fx|reverb": ["Category ~ Audio Effects", "Time and Space ~ Reverb"],
   "fx|delay": ["Category ~ Audio Effects", "Time and Space ~ Delay"],
   "fx|modulation": [
      "Category ~ Audio Effects",
      "Modulation ~ Chorus-Flanger-Phaser-Tremolo"
   ],
   "fx|distortion": ["Category ~ Audio Effects", "Saturation ~ Distortion"],
   "fx|analyzer": ["Category ~ Audio Effects", "Analyzers ~ Meter"],
   "instrument|synth": ["Category ~ Synth or Sampler"],
   "instrument|sampler": ["Category ~ Synth or Sampler"],
   "instrument|drum": ["Category ~ Instrument Percussion"],
   "au|fx": ["Category ~ Audio Effects"],
   "au|instrument": ["Category ~ Synth or Sampler"],
   aufx: ["Category ~ Audio Effects"],
   aumu: ["Category ~ Synth or Sampler"],
   aumf: ["Category ~ Synth or Sampler"]
};

function normalizeCategory(raw) {
   return String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/\s*\|\s*/g, "|")
      .replace(/\s+/g, "");
}

function lookupCategory(normalized) {
   if (!normalized) return null;
   if (VENDOR_CATEGORY_MAP[normalized]) return VENDOR_CATEGORY_MAP[normalized];
   const parts = normalized.split("|").filter(Boolean);
   if (parts.length > 2) {
      const head = parts.slice(0, 2).join("|");
      if (VENDOR_CATEGORY_MAP[head]) return VENDOR_CATEGORY_MAP[head];
   }
   return null;
}

function uniqueStrings(values) {
   const seen = new Set();
   const out = [];
   values.forEach((value) => {
      if (!value || seen.has(value)) return;
      seen.add(value);
      out.push(value);
   });
   return out;
}

function mapVendorCategories(categories) {
   const source = Array.isArray(categories) ? categories : [];
   const functions = [];
   const unmapped = [];

   source.forEach((raw) => {
      const normalized = normalizeCategory(raw);
      const mapped = lookupCategory(normalized);
      if (mapped) {
         functions.push(...mapped);
         return;
      }
      const text = String(raw || "").trim();
      if (text) unmapped.push(text);
   });

   return {
      functions: uniqueStrings(functions),
      unmapped: uniqueStrings(unmapped)
   };
}

function functionSlashValue(functionTags) {
   const names = uniqueStrings(
      (functionTags || []).map((tag) => {
         if (!tag) return "";
         if (!tag.includes("~")) return String(tag).trim();
         return tag.split("~").pop().trim();
      })
   );
   if (names.length === 0) return "";
   return "/" + names.join("/") + "/";
}

function masterLibraryIdFromName(name) {
   return String(name || "")
      .toLowerCase()
      .replaceAll(" ", "");
}

function setRowValue(row, categoryTitles, key, value) {
   const index = categoryTitles.indexOf(key);
   if (index < 0) return;
   row[index] = value == null ? "" : String(value);
}

function buildScanImportRow(hit, categoryTitles) {
   const titles = Array.isArray(categoryTitles) ? categoryTitles : [];
   const row = titles.map(() => "");
   const source = hit && typeof hit === "object" ? hit : { name: String(hit || "") };
   const mapped = mapVendorCategories(source.categories);

   setRowValue(row, titles, "name", source.name || "");
   setRowValue(row, titles, "company", source.company || "");
   setRowValue(row, titles, "status", "active");
   setRowValue(row, titles, "rating", "3");
   setRowValue(row, titles, "masterLibraryID", masterLibraryIdFromName(source.name));
   setRowValue(row, titles, "functions", functionSlashValue(mapped.functions));
   if (mapped.unmapped.length > 0) {
      setRowValue(
         row,
         titles,
         "notes",
         "Vendor category: " + mapped.unmapped.join(", ")
      );
   }
   const formats = Array.isArray(source.formats)
      ? source.formats.filter(Boolean)
      : source.format
        ? [source.format]
        : [];
   if (formats.length > 0) {
      setRowValue(row, titles, "formats", formats.join(","));
   }
   if (source.bundleId) {
      setRowValue(row, titles, "bundleId", source.bundleId);
   }
   if (source.version || source.bundleVersion) {
      setRowValue(
         row,
         titles,
         "bundleVersion",
         source.version || source.bundleVersion
      );
   }
   return row;
}

export {
   VENDOR_CATEGORY_MAP,
   mapVendorCategories,
   functionSlashValue,
   buildScanImportRow
};
