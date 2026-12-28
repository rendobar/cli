import { describe, it, expect } from "bun:test";
import { numberedPath, outputFormatWarning, outputImages, shortSetNote } from "../lib/image-output.js";

describe("outputImages", () => {
  it("returns the single file when output.file is set", () => {
    const file = { url: "https://x/1" };
    expect(outputImages({ file, files: [file] })).toEqual([file]);
  });

  it("returns every file of a set, in order, when output.file is null", () => {
    const files = [{ url: "https://x/1" }, { url: "https://x/2" }];
    expect(outputImages({ file: null, files })).toEqual(files);
  });

  it("returns nothing for a missing output", () => {
    expect(outputImages(null)).toEqual([]);
  });
});

describe("numberedPath", () => {
  it("keeps the path for a single image", () => {
    expect(numberedPath("logo.webp", 0, 1)).toBe("logo.webp");
  });

  it("numbers each image of a set before the extension", () => {
    expect(numberedPath("out/bike.jpeg", 0, 3)).toBe("out/bike-1.jpeg");
    expect(numberedPath("out/bike.jpeg", 2, 3)).toBe("out/bike-3.jpeg");
    expect(numberedPath("bike", 1, 2)).toBe("bike-2");
  });
});

describe("shortSetNote", () => {
  it("says how many of a short set finished", () => {
    expect(shortSetNote({ files: [], data: { requested: 4, produced: 2 } })).toMatch(/^2 of 4 images finished/);
  });

  it("is null for a full set or any other data", () => {
    expect(shortSetNote({ files: [] })).toBeNull();
    expect(shortSetNote({ files: [], data: { requested: 2, produced: 2 } })).toBeNull();
    expect(shortSetNote({ files: [], data: "text" })).toBeNull();
  });
});

describe("outputFormatWarning", () => {
  it("warns when the extension names another format", () => {
    expect(outputFormatWarning("a.png", null)).toMatch(/\.png but the image will be webp/);
    expect(outputFormatWarning("a.webp", "jpeg")).toMatch(/--format webp/);
    // gif is not a format the API writes, so only renaming is offered.
    expect(outputFormatWarning("a.gif", null)).toMatch(/Rename the file\.$/);
    expect(outputFormatWarning("a.gif", null)).not.toMatch(/--format/);
  });

  it("accepts a matching extension, jpg for jpeg, and no extension", () => {
    expect(outputFormatWarning("a.webp", null)).toBeNull();
    expect(outputFormatWarning("a.jpg", "jpeg")).toBeNull();
    expect(outputFormatWarning("a", "png")).toBeNull();
    expect(outputFormatWarning(null, "png")).toBeNull();
  });
});
