import { cloudflareProvider } from "./cloudflare.ts";
import { geminiProvider } from "./gemini.ts";
import { groqProvider } from "./groq.ts";
import { openrouterProvider } from "./openrouter.ts";
import {
  type AnalyzeImageInput,
  type ImageAnalysisResult,
  ProviderError,
  type VisionProvider,
} from "./types.ts";

export const PROVIDER_TIMEOUT_MS = 15_000;
export const RATE_LIMIT_COOLDOWN_MS = 5 * 60_000;

export class AllProvidersFailedError extends Error {
  constructor(message = "All configured vision providers failed.") {
    super(message);
    this.name = "AllProvidersFailedError";
  }
}

export interface ProviderManagerOptions {
  providers?: VisionProvider[];
  timeoutMs?: number;
  cooldownMs?: number;
  now?: () => number;
}

export class ProviderManager {
  private readonly providers: VisionProvider[];
  private readonly timeoutMs: number;
  private readonly cooldownMs: number;
  private readonly now: () => number;
  private readonly cooldownUntil = new Map<string, number>();

  constructor(options: ProviderManagerOptions = {}) {
    this.providers = options.providers ?? [
      geminiProvider,
      groqProvider,
      openrouterProvider,
      cloudflareProvider,
    ];
    this.timeoutMs = options.timeoutMs ?? PROVIDER_TIMEOUT_MS;
    this.cooldownMs = options.cooldownMs ?? RATE_LIMIT_COOLDOWN_MS;
    this.now = options.now ?? (() => Date.now());
  }

  isInCooldown(providerName: string): boolean {
    const until = this.cooldownUntil.get(providerName);
    if (until === undefined) {
      return false;
    }
    if (this.now() >= until) {
      this.cooldownUntil.delete(providerName);
      return false;
    }
    return true;
  }

  async analyze(input: AnalyzeImageInput): Promise<ImageAnalysisResult> {
    let attempted = 0;

    for (const provider of this.providers) {
      if (!provider.isConfigured() || this.isInCooldown(provider.name)) {
        continue;
      }

      attempted += 1;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

      try {
        return await provider.analyze(input, controller.signal);
      } catch (error) {
        if (error instanceof ProviderError) {
          if (error.kind === "user_error") {
            throw error;
          }
          if (error.kind === "rate_limit") {
            this.cooldownUntil.set(
              provider.name,
              this.now() + this.cooldownMs
            );
          }
        }
        // Switch to the next provider on 429, 5xx, timeout, network error, or invalid response.
      } finally {
        clearTimeout(timeoutId);
      }
    }

    if (attempted === 0) {
      throw new AllProvidersFailedError(
        "No vision providers are currently configured or available."
      );
    }

    throw new AllProvidersFailedError();
  }
}

export const defaultProviderManager = new ProviderManager();
