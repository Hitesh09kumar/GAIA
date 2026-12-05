import type { SelectedImage, SupportedMimeType } from "../types/analysis";

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGE_DIMENSION_PX = 1024;
const OUTPUT_QUALITY = 0.85;

const ALLOWED_MIME_TYPES = new Set<SupportedMimeType>([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function inferMimeType(file: File): SupportedMimeType | null {
  if (ALLOWED_MIME_TYPES.has(file.type as SupportedMimeType)) {
    return file.type as SupportedMimeType;
  }

  const lower = file.name.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return null;
}

export function validateImageFile(file: File): string | null {
  const mimeType = inferMimeType(file);
  if (!mimeType) {
    return "Unsupported file type. Please choose a JPG, PNG, or WEBP image.";
  }

  if (file.size === 0) {
    return "The selected file is empty. Please choose another image.";
  }

  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image is too large. Maximum allowed size is 10 MB.";
  }

  return null;
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(new Error("Could not read this image. Please try another file."));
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
          reject(new Error("Failed to process image."));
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

async function encodeCanvasImage(
  canvas: HTMLCanvasElement,
  preferredMime: SupportedMimeType,
  fileName: string,
  originalSizeBytes: number
): Promise<SelectedImage> {
  const targetMime: SupportedMimeType =
    preferredMime === "image/png" ? "image/webp" : preferredMime;

  let blob = await canvasToBlob(canvas, targetMime, OUTPUT_QUALITY);
  let actualMime: SupportedMimeType = ALLOWED_MIME_TYPES.has(
    blob.type as SupportedMimeType
  )
    ? (blob.type as SupportedMimeType)
    : targetMime;

  if (actualMime === "image/png" && blob.size > 1_500_000) {
    blob = await canvasToBlob(canvas, "image/jpeg", OUTPUT_QUALITY);
    actualMime = "image/jpeg";
  }

  const previewUrl = await blobToDataUrl(blob);
  const commaIdx = previewUrl.indexOf(",");
  const base64Data = commaIdx >= 0 ? previewUrl.slice(commaIdx + 1) : previewUrl;

  return {
    fileName,
    mimeType: actualMime,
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

  const sourceMime = inferMimeType(file) ?? "image/jpeg";
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await loadImageElement(objectUrl);
    const { width, height } = computeTargetSize(
      img.naturalWidth || img.width,
      img.naturalHeight || img.height,
      MAX_IMAGE_DIMENSION_PX
    );

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser image processing is unavailable.");
    }

    ctx.drawImage(img, 0, 0, width, height);
    return await encodeCanvasImage(canvas, sourceMime, file.name, file.size);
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
  return encodeCanvasImage(canvas, "image/jpeg", "camera-photo.jpg", 0);
}
