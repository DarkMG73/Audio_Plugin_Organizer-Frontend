import {
   mapVendorCategories,
   functionSlashValue,
   buildScanImportRow
} from "./pluginCategoryMap";

describe("mapVendorCategories", () => {
   test("maps VST3 Fx|EQ to Audio Effects and EQ", () => {
      expect(mapVendorCategories(["Fx|EQ"])).toEqual({
         functions: ["Category ~ Audio Effects", "Frequency Control ~ EQ"],
         unmapped: []
      });
   });

   test("maps the starter vendor table", () => {
      expect(mapVendorCategories(["Fx|Reverb"]).functions).toEqual([
         "Category ~ Audio Effects",
         "Time and Space ~ Reverb"
      ]);
      expect(mapVendorCategories(["Instrument|Synth"]).functions).toEqual([
         "Category ~ Synth or Sampler"
      ]);
      expect(mapVendorCategories(["Instrument|Drum"]).functions).toEqual([
         "Category ~ Instrument Percussion"
      ]);
      expect(mapVendorCategories(["AU|Fx"]).functions).toEqual([
         "Category ~ Audio Effects"
      ]);
      expect(mapVendorCategories(["aumu"]).functions).toEqual([
         "Category ~ Synth or Sampler"
      ]);
   });

   test("uses the first two segments of a longer VST3 category", () => {
      expect(mapVendorCategories(["Fx|EQ|Stereo"]).functions).toEqual([
         "Category ~ Audio Effects",
         "Frequency Control ~ EQ"
      ]);
   });

   test("keeps unknown vendor categories unmapped", () => {
      expect(mapVendorCategories(["Fx|Pitch Shift"])).toEqual({
         functions: [],
         unmapped: ["Fx|Pitch Shift"]
      });
   });

   test("does not guess Audio Effects when nothing maps", () => {
      expect(mapVendorCategories([])).toEqual({ functions: [], unmapped: [] });
      expect(mapVendorCategories(["Mystery"])).toEqual({
         functions: [],
         unmapped: ["Mystery"]
      });
   });
});

describe("buildScanImportRow", () => {
   const titles = [
      "name",
      "company",
      "functions",
      "status",
      "rating",
      "masterLibraryID",
      "notes"
   ];

   test("prefills name, company, and mapped functions from a sidecar hit", () => {
      const row = buildScanImportRow(
         {
            name: "ValhallaRoom",
            company: "Valhalla DSP",
            categories: ["Fx|Reverb"]
         },
         titles
      );
      expect(row[titles.indexOf("name")]).toBe("ValhallaRoom");
      expect(row[titles.indexOf("company")]).toBe("Valhalla DSP");
      expect(row[titles.indexOf("functions")]).toBe("/Audio Effects/Reverb/");
      expect(row[titles.indexOf("status")]).toBe("active");
      expect(row[titles.indexOf("rating")]).toBe("3");
      expect(row[titles.indexOf("masterLibraryID")]).toBe("valhallaroom");
      expect(row[titles.indexOf("notes")]).toBe("");
   });

   test("leaves functions empty and notes the vendor category when unmapped", () => {
      const row = buildScanImportRow(
         {
            name: "Oddbox",
            company: "Example Audio",
            categories: ["Fx|Pitch Shift"]
         },
         titles
      );
      expect(row[titles.indexOf("company")]).toBe("Example Audio");
      expect(row[titles.indexOf("functions")]).toBe("");
      expect(row[titles.indexOf("notes")]).toBe(
         "Vendor category: Fx|Pitch Shift"
      );
   });

   test("functionSlashValue encodes APO tags for the add form", () => {
      expect(
         functionSlashValue([
            "Category ~ Audio Effects",
            "Frequency Control ~ EQ"
         ])
      ).toBe("/Audio Effects/EQ/");
      expect(functionSlashValue([])).toBe("");
   });

   test("prefills formats, bundleId, and bundleVersion when those titles exist", () => {
      const titlesWithScan = [
         ...titles,
         "formats",
         "bundleId",
         "bundleVersion",
         "photoURL"
      ];
      const row = buildScanImportRow(
         {
            name: "IconEQ",
            format: "vst3",
            formats: ["vst3", "component"],
            bundleId: "com.example.iconeq",
            version: "1.1",
            iconDataUrl: "data:image/png;base64,abc"
         },
         titlesWithScan
      );
      expect(row[titlesWithScan.indexOf("formats")]).toBe("vst3,component");
      expect(row[titlesWithScan.indexOf("bundleId")]).toBe("com.example.iconeq");
      expect(row[titlesWithScan.indexOf("bundleVersion")]).toBe("1.1");
      expect(row[titlesWithScan.indexOf("photoURL")]).toBe("");
   });

   test("does not set photoURL from a bundle icon thumbnail", () => {
      const titlesWithPhoto = [...titles, "photoURL"];
      const row = buildScanImportRow(
         {
            name: "IconEQ",
            iconDataUrl: "data:image/png;base64,abc"
         },
         titlesWithPhoto
      );
      expect(row[titlesWithPhoto.indexOf("name")]).toBe("IconEQ");
      expect(row[titlesWithPhoto.indexOf("photoURL")]).toBe("");
   });
});
