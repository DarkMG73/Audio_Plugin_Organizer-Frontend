import {
   cleanPluginKey,
   pluginNamesMatch,
   fileNameFromPluginFile,
   findLibraryMatch,
   normalizeScanResult,
   asPluginHit,
   dedupePluginHits,
   formatLabels,
   mergeScanSighting,
   scanPersistFields,
   summarizeScan
} from "./pluginIdentity";

describe("pluginIdentity", () => {
   test("strips plugin extensions", () => {
      expect(fileNameFromPluginFile("ValhallaRoom.vst3")).toBe("ValhallaRoom");
      expect(fileNameFromPluginFile("Pro-Q 3.component")).toBe("Pro-Q 3");
   });

   test("matches names ignoring spaces, dashes, and case", () => {
      expect(pluginNamesMatch("Pro-Q 3", "proq3")).toBe(true);
      expect(pluginNamesMatch("Valhalla Room", "ValhallaRoom")).toBe(true);
      expect(pluginNamesMatch("EQ", "Decapitator")).toBe(false);
   });

   test("finds a library row from a scanned file name", () => {
      const tools = {
         a: { _id: "a", name: "FabFilter Pro-Q 3", masterLibraryID: "proq3" }
      };
      expect(findLibraryMatch("Pro-Q 3.vst3", tools).name).toBe(
         "FabFilter Pro-Q 3"
      );
      expect(findLibraryMatch("Something Else.vst3", tools)).toBeNull();
   });

   test("matches a scan hit by bundleId before name", () => {
      const tools = {
         a: {
            _id: "a",
            name: "Other EQ",
            masterLibraryID: "othereq",
            bundleId: "com.other.eq"
         },
         b: {
            _id: "b",
            name: "FabFilter Pro-Q 3",
            masterLibraryID: "proq3",
            bundleId: "com.fabfilter.ProQ3"
         }
      };
      const hit = {
         name: "Other EQ",
         format: "vst3",
         bundleId: "com.fabfilter.ProQ3"
      };
      expect(findLibraryMatch(hit, tools).name).toBe("FabFilter Pro-Q 3");
   });

   test("matches bundleId against a dotted identifier", () => {
      const tools = {
         a: {
            _id: "a",
            name: "ValhallaRoom",
            identifier: "com.valhalladsp.valhallaroom"
         }
      };
      expect(
         findLibraryMatch(
            {
               name: "Room",
               format: "vst3",
               bundleId: "com.valhalladsp.valhallaroom"
            },
            tools
         ).name
      ).toBe("ValhallaRoom");
   });

   test("uses company to pick among name matches", () => {
      const tools = {
         a: { _id: "a", name: "EQ", company: "Acme", masterLibraryID: "eq" },
         b: {
            _id: "b",
            name: "EQ",
            company: "FabFilter",
            masterLibraryID: "ffeq"
         }
      };
      expect(
         findLibraryMatch(
            { name: "EQ", format: "vst3", company: "FabFilter" },
            tools
         )._id
      ).toBe("b");
   });

   test("cleanPluginKey drops WaveShell prefixes", () => {
      expect(cleanPluginKey("WaveShell1-VST3 14.12")).toBe("1412");
   });
});

describe("normalizeScanResult", () => {
   test("keeps plugins[] from a full scan payload", () => {
      const result = normalizeScanResult({
         plugins: [
            {
               name: "ValhallaRoom",
               format: "vst3",
               bundleId: "com.valhalladsp.valhallaroom",
               company: "Valhalla DSP"
            }
         ],
         names: ["ValhallaRoom.vst3"],
         data: ["ValhallaRoom.vst3"],
         errors: [],
         scannedFolders: ["/tmp/plugins"]
      });
      expect(result.plugins).toHaveLength(1);
      expect(result.plugins[0].bundleId).toBe("com.valhalladsp.valhallaroom");
      expect(result.names).toEqual(["ValhallaRoom.vst3"]);
      expect(result.scannedFolders).toEqual(["/tmp/plugins"]);
   });

   test("rebuilds hits when only names are present", () => {
      const fromArray = normalizeScanResult(["Pro-Q 3.vst3", "Room.component"]);
      expect(fromArray.plugins.map((plugin) => plugin.name)).toEqual([
         "Pro-Q 3",
         "Room"
      ]);
      expect(fromArray.plugins.map((plugin) => plugin.format)).toEqual([
         "vst3",
         "component"
      ]);

      const fromLegacy = normalizeScanResult({
         data: ["Nice.vst3"],
         names: ["Nice.vst3"]
      });
      expect(fromLegacy.plugins).toEqual([
         {
            name: "Nice",
            path: "",
            format: "vst3",
            formats: ["vst3"],
            metadataSource: "filename"
         }
      ]);
   });

   test("treats timeout payloads as an empty scan", () => {
      expect(
         normalizeScanResult({
            status: 524,
            code: 524,
            data: { message: "timeout" },
            message: "timeout"
         })
      ).toEqual({
         plugins: [],
         names: [],
         errors: [],
         scannedFolders: []
      });
   });

   test("asPluginHit accepts a file name string", () => {
      expect(asPluginHit("Deep.component")).toEqual({
         name: "Deep",
         path: "",
         format: "component",
         formats: ["component"],
         metadataSource: "filename"
      });
   });

   test("asPluginHit copies iconDataUrl from a scan hit", () => {
      expect(
         asPluginHit({
            name: "EQ",
            format: "vst3",
            iconDataUrl: "data:image/png;base64,abc"
         }).iconDataUrl
      ).toBe("data:image/png;base64,abc");
   });
});

describe("dedupePluginHits", () => {
   test("merges the same bundleId across formats into one hit", () => {
      const merged = dedupePluginHits([
         {
            name: "ValhallaRoom",
            format: "vst3",
            bundleId: "com.valhalladsp.valhallaroom",
            company: "Valhalla DSP",
            metadataSource: "moduleinfo"
         },
         {
            name: "ValhallaRoom",
            format: "component",
            bundleId: "com.valhalladsp.valhallaroom",
            metadataSource: "plist"
         }
      ]);
      expect(merged).toHaveLength(1);
      expect(merged[0].formats).toEqual(["vst3", "component"]);
      expect(merged[0].format).toBe("vst3");
      expect(merged[0].company).toBe("Valhalla DSP");
      expect(formatLabels(merged[0])).toBe("VST3 · AU");
   });

   test("merges by company and clean name when bundle ids differ", () => {
      const merged = dedupePluginHits([
         {
            name: "Pro-Q 3",
            format: "vst3",
            company: "FabFilter",
            bundleId: "com.fabfilter.ProQ3"
         },
         {
            name: "Pro-Q 3",
            format: "component",
            company: "FabFilter",
            bundleId: "com.fabfilter.Pro-Q3"
         }
      ]);
      expect(merged).toHaveLength(1);
      expect(merged[0].formats).toEqual(["vst3", "component"]);
   });

   test("keeps two plugins that share a name but not a company", () => {
      const merged = dedupePluginHits([
         { name: "EQ", format: "vst3", company: "Acme" },
         { name: "EQ", format: "component", company: "FabFilter" }
      ]);
      expect(merged).toHaveLength(2);
   });

   test("merges filename-only hits that share a stem across formats", () => {
      const merged = dedupePluginHits([
         asPluginHit("Room.vst3"),
         asPluginHit("Room.component")
      ]);
      expect(merged).toHaveLength(1);
      expect(merged[0].formats).toEqual(["vst3", "component"]);
   });

   test("does not merge names that only substring-match", () => {
      const merged = dedupePluginHits([
         { name: "ValhallaRoom", format: "vst3", company: "Valhalla DSP" },
         { name: "Valhalla", format: "component", company: "Valhalla DSP" }
      ]);
      expect(merged).toHaveLength(2);
   });

   test("scanPersistFields copies formats, bundleId, version, and path", () => {
      const fields = scanPersistFields(
         {
            name: "Room",
            format: "vst3",
            formats: ["vst3", "component"],
            bundleId: "com.valhalladsp.valhallaroom",
            version: "2.0.0",
            path: "/Library/Audio/Plug-Ins/VST3/ValhallaRoom.vst3"
         },
         new Date("2026-12-14T12:00:00.000Z")
      );
      expect(fields.formats).toEqual(["vst3", "component"]);
      expect(fields.bundleId).toBe("com.valhalladsp.valhallaroom");
      expect(fields.bundleVersion).toBe("2.0.0");
      expect(fields.lastSeenAt).toBe("2026-12-14T12:00:00.000Z");
      expect(fields.path).toBe(
         "/Library/Audio/Plug-Ins/VST3/ValhallaRoom.vst3"
      );
   });

   test("mergeScanSighting keeps an existing bundleId and unions formats", () => {
      const patch = mergeScanSighting(
         {
            _id: "abc",
            bundleId: "com.existing.eq",
            formats: ["vst3"],
            name: "EQ"
         },
         {
            name: "EQ",
            format: "component",
            bundleId: "com.other.eq",
            version: "9.9"
         },
         new Date("2026-12-14T12:00:00.000Z")
      );
      expect(patch._id).toBe("abc");
      expect(patch.bundleId).toBeUndefined();
      expect(patch.formats).toEqual(["vst3", "component"]);
      expect(patch.bundleVersion).toBe("9.9");
      expect(patch.lastSeenAt).toBe("2026-12-14T12:00:00.000Z");
      expect(patch.name).toBeUndefined();
      expect(patch.path).toBeUndefined();
   });

   test("joins a bundleId hit with a company-name hit through a third", () => {
      const merged = dedupePluginHits([
         {
            name: "Room",
            format: "vst3",
            bundleId: "com.valhalladsp.valhallaroom"
         },
         {
            name: "ValhallaRoom",
            format: "aaxplugin",
            company: "Valhalla DSP"
         },
         {
            name: "ValhallaRoom",
            format: "component",
            bundleId: "com.valhalladsp.valhallaroom",
            company: "Valhalla DSP"
         }
      ]);
      expect(merged).toHaveLength(1);
      expect(merged[0].formats).toEqual(["vst3", "component", "aaxplugin"]);
   });
});

describe("summarizeScan", () => {
   const tools = {
      a: {
         _id: "a",
         name: "FabFilter Pro-Q 3",
         masterLibraryID: "proq3",
         bundleId: "com.fabfilter.ProQ3"
      },
      b: {
         _id: "b",
         name: "ValhallaRoom",
         masterLibraryID: "valhallaroom"
      },
      c: {
         _id: "c",
         name: "Missing Delay",
         masterLibraryID: "missingdelay"
      }
   };

   test("counts new, missing, and unchanged hits", () => {
      expect(
         summarizeScan({
            hits: [
               {
                  name: "Pro-Q 3",
                  format: "vst3",
                  bundleId: "com.fabfilter.ProQ3"
               },
               { name: "New Compressor", format: "vst3" }
            ],
            allTools: tools
         })
      ).toEqual({ newCount: 1, missingCount: 2, unchangedCount: 1 });
   });

   test("honors ignoredPlugins and missingIgnoredPlugins", () => {
      expect(
         summarizeScan({
            hits: [
               { name: "New Compressor", format: "vst3" },
               { name: "Skip Me", format: "vst3" }
            ],
            allTools: tools,
            ignoredPlugins: ["Skip Me"],
            missingIgnoredPlugins: ["Missing Delay"]
         })
      ).toEqual({ newCount: 1, missingCount: 2, unchangedCount: 0 });
   });
});
