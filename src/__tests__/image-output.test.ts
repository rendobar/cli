import { describe, it, expect } from "bun:test";
import { numberedPath, outputImages } from "../lib/image-output.js";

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
