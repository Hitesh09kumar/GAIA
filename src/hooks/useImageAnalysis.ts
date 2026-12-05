import { useCallback, useRef, useState } from "react";
import { analyzeImageRequest } from "../services/analyzeApi";
import type { ImageAnalysisResult, SelectedImage } from "../types/analysis";

export const UNSAFE_IMAGE_MESSAGE =
  "This image cannot be processed because it may contain inappropriate content. Please upload a different image.";

export function useImageAnalysis() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<ImageAnalysisResult | null>(null);
  const [unsafeMessage, setUnsafeMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inFlightRef = useRef(false);

  const resetAnalysis = useCallback(() => {
    setResult(null);
    setUnsafeMessage(null);
    setError(null);
  }, []);

  const analyze = useCallback(async (image: SelectedImage) => {
    if (inFlightRef.current) {
      return;
    }

    inFlightRef.current = true;
    setIsAnalyzing(true);
    setResult(null);
    setUnsafeMessage(null);
    setError(null);

    try {
      const response = await analyzeImageRequest(
        image.base64Data,
        image.mimeType
      );

      if (!response.safe) {
        setUnsafeMessage(UNSAFE_IMAGE_MESSAGE);
        return;
      }

      setResult(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again in a moment."
      );
    } finally {
      inFlightRef.current = false;
      setIsAnalyzing(false);
    }
  }, []);

  return {
    isAnalyzing,
    result,
    unsafeMessage,
    error,
    analyze,
    resetAnalysis,
  };
}
