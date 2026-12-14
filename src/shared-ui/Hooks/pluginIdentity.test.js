import {
   cleanPluginKey,
   pluginNamesMatch,
   fileNameFromPluginFile,
   findLibraryMatch,
   normalizeScanResult,
   asPluginHit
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
         metadataSource: "filename"
      });
   });
});
