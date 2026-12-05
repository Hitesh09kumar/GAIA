import { callOpenAICompatibleVision } from "./openaiCompatible.ts";
import { ProviderError, type VisionProvider } from "./types.ts";

export const groqProvider: VisionProvider = {
  name: "groq",

  isConfigured(): boolean {
    return Boolean(
      process.env.GROQ_API_KEY?.trim() && process.env.GROQ_MODEL?.trim()
    );
  },

  analyze(input, signal) {
    const apiKey = process.env.GROQ_API_KEY?.trim();
    const model = process.env.GROQ_MODEL?.trim();
    if (!apiKey || !model) {
      throw new ProviderError("transient", "Groq is not configured.");
    }

    return callOpenAICompatibleVision(
      {
        providerName: "Groq",
        endpoint: "https://api.groq.com/openai/v1/chat/completions",
        apiKey,
        model,
        useJsonResponseFormat: true,
      },
      input,
      signal
    );
  },
};
