import { callOpenAICompatibleVision } from "./openaiCompatible.ts";
import { ProviderError, type VisionProvider } from "./types.ts";

export const openrouterProvider: VisionProvider = {
  name: "openrouter",

  isConfigured(): boolean {
    return Boolean(
      process.env.OPENROUTER_API_KEY?.trim() &&
        process.env.OPENROUTER_MODEL?.trim()
    );
  },

  analyze(input, signal) {
    const apiKey = process.env.OPENROUTER_API_KEY?.trim();
    const model = process.env.OPENROUTER_MODEL?.trim();
    if (!apiKey || !model) {
      throw new ProviderError("transient", "OpenRouter is not configured.");
    }

    return callOpenAICompatibleVision(
      {
        providerName: "OpenRouter",
        endpoint: "https://openrouter.ai/api/v1/chat/completions",
        apiKey,
        model,
        extraHeaders: { "X-Title": "GAIA Image Analysis" },
        useJsonResponseFormat: true,
      },
      input,
      signal
    );
  },
};
