import {
  ANALYSIS_PROMPT,
  classifyHttpError,
  parseProviderResponse,
} from "./prompt.ts";
import {
  type AnalyzeImageInput,
  type ImageAnalysisResult,
  ProviderError,
} from "./types.ts";

interface OpenAICompatibleOptions {
  providerName: string;
  endpoint: string;
  apiKey: string;
  model: string;
  extraHeaders?: Record<string, string>;
  useJsonResponseFormat?: boolean;
}

interface ChatCompletionPayload {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  result?: {
    response?: string;
    description?: string;
  };
}

export async function callOpenAICompatibleVision(
  options: OpenAICompatibleOptions,
  input: AnalyzeImageInput,
  signal: AbortSignal
): Promise<ImageAnalysisResult> {
  const body: Record<string, unknown> = {
    model: options.model,
    temperature: 0.2,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: ANALYSIS_PROMPT },
          {
            type: "image_url",
            image_url: {
              url: `data:${input.mimeType};base64,${input.imageBase64}`,
            },
          },
        ],
      },
    ],
  };

  if (options.useJsonResponseFormat) {
    body.response_format = { type: "json_object" };
  }

  const response = await fetch(options.endpoint, {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${options.apiKey}`,
      ...options.extraHeaders,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw classifyHttpError(response.status, options.providerName, detail);
  }

  const data = (await response.json()) as ChatCompletionPayload;
  const text =
    data.choices?.[0]?.message?.content?.trim() ||
    data.result?.response?.trim() ||
    data.result?.description?.trim();

  if (!text) {
    throw new ProviderError(
      "transient",
      `${options.providerName} returned an empty response.`
    );
  }

  return parseProviderResponse(text);
}
