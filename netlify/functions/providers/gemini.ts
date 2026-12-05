import {
  ANALYSIS_PROMPT,
  classifyHttpError,
  parseProviderResponse,
  unsafeResult,
} from "./prompt.ts";
import {
  type AnalyzeImageInput,
  type ImageAnalysisResult,
  ProviderError,
  type VisionProvider,
} from "./types.ts";

interface GeminiResponse {
  promptFeedback?: {
    blockReason?: string;
  };
  candidates?: Array<{
    finishReason?: string;
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export const geminiProvider: VisionProvider = {
  name: "gemini",

  isConfigured(): boolean {
    return Boolean(
      process.env.GEMINI_API_KEY?.trim() && process.env.GEMINI_MODEL?.trim()
    );
  },

  async analyze(
    input: AnalyzeImageInput,
    signal: AbortSignal
  ): Promise<ImageAnalysisResult> {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const model = process.env.GEMINI_MODEL?.trim();

    if (!apiKey || !model) {
      throw new ProviderError("transient", "Gemini is not configured.");
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    const response = await fetch(endpoint, {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: ANALYSIS_PROMPT },
              {
                inlineData: {
                  mimeType: input.mimeType,
                  data: input.imageBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw classifyHttpError(response.status, "Gemini", detail);
    }

    const data = (await response.json()) as GeminiResponse;

    if (
      data.promptFeedback?.blockReason === "SAFETY" ||
      data.candidates?.[0]?.finishReason === "SAFETY"
    ) {
      return unsafeResult();
    }

    const text = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? "")
      .join("")
      .trim();

    if (!text) {
      throw new ProviderError("transient", "Gemini returned an empty response.");
    }

    return parseProviderResponse(text);
  },
};
