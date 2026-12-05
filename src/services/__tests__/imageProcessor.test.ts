import { describe, expect, it } from "vitest";
import {
  MAX_INPUT_SIZE_BYTES,
  validateImageFile,
} from "../imageProcessor";

function makeFakeFile(name: string, type: string, size: number): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("validateImageFile", () => {
  it("accepts standard and additional browser-supported image formats", () => {
    expect(
      validateImageFile(makeFakeFile("photo.jpg", "image/jpeg", 500_000))
    ).toBeNull();
    expect(
      validateImageFile(makeFakeFile("diagram.png", "image/png", 1_000_000))
    ).toBeNull();
    expect(
      validateImageFile(makeFakeFile("scan.webp", "image/webp", 250_000))
    ).toBeNull();
    expect(
      validateImageFile(makeFakeFile("animation.gif", "image/gif", 10_000))
    ).toBeNull();
    expect(
      validateImageFile(makeFakeFile("modern.avif", "image/avif", 10_000))
    ).toBeNull();
    expect(
      validateImageFile(makeFakeFile("bitmap.bmp", "", 10_000))
    ).toBeNull();
  });

  it("rejects non-image files", () => {
    expect(
      validateImageFile(makeFakeFile("doc.pdf", "application/pdf", 10_000))
    ).toMatch(/does not appear to be an image/i);
    expect(
      validateImageFile(makeFakeFile("empty.jpg", "image/jpeg", 0))
    ).toMatch(/empty/i);
  });

  it("rejects input files over the browser processing limit", () => {
    expect(
      validateImageFile(
        makeFakeFile("huge.jpg", "image/jpeg", MAX_INPUT_SIZE_BYTES + 1)
      )
    ).toMatch(/too large/i);
  });
});
