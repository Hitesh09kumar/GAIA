import { describe, expect, it } from "vitest";
import {
  MAX_IMAGE_SIZE_BYTES,
  validateImageFile,
} from "../imageProcessor";

function makeFakeFile(name: string, type: string, size: number): File {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

describe("validateImageFile", () => {
  it("accepts valid JPG, PNG, and WEBP files under 10 MB", () => {
    expect(
      validateImageFile(makeFakeFile("photo.jpg", "image/jpeg", 500_000))
    ).toBeNull();
    expect(
      validateImageFile(makeFakeFile("diagram.png", "image/png", 1_000_000))
    ).toBeNull();
    expect(
      validateImageFile(makeFakeFile("scan.webp", "image/webp", 250_000))
    ).toBeNull();
  });

  it("rejects unsupported file types", () => {
    expect(
      validateImageFile(makeFakeFile("animation.gif", "image/gif", 10_000))
    ).toMatch(/Unsupported file type/i);
    expect(
      validateImageFile(makeFakeFile("doc.pdf", "application/pdf", 10_000))
    ).toMatch(/Unsupported file type/i);
  });

  it("rejects files over 10 MB", () => {
    expect(
      validateImageFile(
        makeFakeFile("huge.jpg", "image/jpeg", MAX_IMAGE_SIZE_BYTES + 1)
      )
    ).toMatch(/10 MB/i);
  });
});
