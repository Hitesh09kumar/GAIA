import type { SelectedImage, SupportedMimeType } from "../types/analysis";

export const MAX_OUTPUT_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_INPUT_SIZE_BYTES = 50 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION_PX = 1024;
const OUTPUT_QUALITY = 0.85;

const IMAGE_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".bmp",
  ".avif",
  ".svg",
  ".ico",
  ".tif",
  ".tiff",
  ".jfif",
]);

function hasImageExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  for (const ext of IMAGE_EXTENSIONS) {
    if (lower.endsWith(ext)) {
      return true;
    }
  }
  return false;
}

export function validateImageFile(file: File): string | null {
  if (file.size === 0) {
    return "The selected file is empty. Please choose another image.";
  }

  if (file.size > MAX_INPUT_SIZE_BYTES) {
    return "Image file is too large to process in the browser (max 50 MB).";
  }

  const isImageMime = file.type.startsWith("image/");
  if (!isImageMime && !hasImageExtension(file.name)) {
    return "This file does not appear to be an image. Please choose an image file.";
  }

  return null;
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new Error(
          "Could not decode this image in your browser. Try a JPG, PNG, WEBP, GIF, BMP, or AVIF file."
        )
      );
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: SupportedMimeType,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Failed to convert image."));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to encode image."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to encode image."));
    reader.readAsDataURL(blob);
  });
}

function computeTargetSize(
  sourceWidth: number,
  sourceHeight: number,
  maxDimension: number
): { width: number; height: number } {
  const longestSide = Math.max(sourceWidth, sourceHeight);
  if (longestSide <= maxDimension) {
    return { width: sourceWidth, height: sourceHeight };
  }
  const scale = maxDimension / longestSide;
  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  };
}

async function encodeCanvasAsJpeg(
  canvas: HTMLCanvasElement,
  fileName: string,
  originalSizeBytes: number
): Promise<SelectedImage> {
  const outputMime: SupportedMimeType = "image/jpeg";
  let blob = await canvasToBlob(canvas, outputMime, OUTPUT_QUALITY);

  if (blob.size > MAX_OUTPUT_SIZE_BYTES) {
    blob = await canvasToBlob(canvas, outputMime, 0.65);
  }
  if (blob.size > MAX_OUTPUT_SIZE_BYTES) {
    throw new Error("Processed image still exceeds the 10 MB limit.");
  }

  const previewUrl = await blobToDataUrl(blob);
  const commaIdx = previewUrl.indexOf(",");
  const base64Data = commaIdx >= 0 ? previewUrl.slice(commaIdx + 1) : previewUrl;

  return {
    fileName,
    mimeType: outputMime,
    previewUrl,
    base64Data,
    originalSizeBytes,
    processedSizeBytes: blob.size,
    width: canvas.width,
    height: canvas.height,
  };
}

export async function processImageFile(file: File): Promise<SelectedImage> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await loadImageElement(objectUrl);
    const { width, height } = computeTargetSize(
      img.naturalWidth || img.width || 1024,
      img.naturalHeight || img.height || 1024,
      MAX_IMAGE_DIMENSION_PX
    );

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser image processing is unavailable.");
    }

    // Fill white background before drawing so transparent PNG/WEBP/GIF/SVG convert cleanly to JPEG.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    return await encodeCanvasAsJpeg(canvas, file.name, file.size);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function captureVideoFrame(
  video: HTMLVideoElement
): Promise<SelectedImage> {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;

  if (!sourceWidth || !sourceHeight) {
    throw new Error("Camera feed is not ready yet. Please try again.");
  }

  const { width, height } = computeTargetSize(
    sourceWidth,
    sourceHeight,
    MAX_IMAGE_DIMENSION_PX
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Browser image processing is unavailable.");
  }

  ctx.drawImage(video, 0, 0, width, height);
  return encodeCanvasAsJpeg(canvas, "camera-photo.jpg", 0);
}
