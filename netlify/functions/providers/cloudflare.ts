import { callOpenAICompatibleVision } from "./openaiCompatible.ts";
import { ProviderError, type VisionProvider } from "./types.ts";

export const cloudflareProvider: VisionProvider = {
  name: "cloudflare",

  isConfigured(): boolean {
    return Boolean(
      process.env.CLOUDFLARE_ACCOUNT_ID?.trim() &&
        process.env.CLOUDFLARE_API_TOKEN?.trim() &&
        process.env.CLOUDFLARE_MODEL?.trim()
    );
  },

  analyze(input, signal) {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
    const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
    const model = process.env.CLOUDFLARE_MODEL?.trim();
    if (!accountId || !apiToken || !model) {
      throw new ProviderError("transient", "Cloudflare is not configured.");
    }

    return callOpenAICompatibleVision(
      {
        providerName: "Cloudflare",
        endpoint: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
          accountId
        )}/ai/v1/chat/completions`,
        apiKey: apiToken,
        model,
      },
      input,
      signal
    );
  },
};
