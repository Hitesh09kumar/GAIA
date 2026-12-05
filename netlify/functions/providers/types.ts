export type SupportedMimeType = "image/jpeg" | "image/png" | "image/webp";

export interface ImageAnalysisResult {
  safe: boolean;
  main_subject: string;
  description: string;
  objects: string[];
  activity: string;
  environment: string;
}

export interface AnalyzeImageInput {
  imageBase64: string;
  mimeType: SupportedMimeType;
}

export type ProviderErrorKind = "rate_limit" | "transient" | "user_error";

export class ProviderError extends Error {
  readonly kind: ProviderErrorKind;
  readonly status?: number;

  constructor(kind: ProviderErrorKind, message: string, status?: number) {
    super(message);
    this.name = "ProviderError";
    this.kind = kind;
    this.status = status;
  }
}

export interface VisionProvider {
  readonly name: string;
  isConfigured(): boolean;
  analyze(
    input: AnalyzeImageInput,
    signal: AbortSignal
  ): Promise<ImageAnalysisResult>;
}
