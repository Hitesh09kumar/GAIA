export type SupportedMimeType = "image/jpeg" | "image/png" | "image/webp";

export interface ImageAnalysisResult {
  safe: boolean;
  main_subject: string;
  description: string;
  objects: string[];
  activity: string;
  environment: string;
}

export interface SelectedImage {
  fileName: string;
  mimeType: SupportedMimeType;
  previewUrl: string;
  base64Data: string;
  originalSizeBytes: number;
  processedSizeBytes: number;
  width: number;
  height: number;
}
