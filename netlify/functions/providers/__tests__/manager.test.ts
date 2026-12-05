import { describe, expect, it, vi } from "vitest";
import {
  AllProvidersFailedError,
  ProviderManager,
} from "../manager.ts";
import {
  classifyHttpError,
  parseProviderResponse,
} from "../prompt.ts";
import {
  type AnalyzeImageInput,
  type ImageAnalysisResult,
  ProviderError,
  type VisionProvider,
} from "../types.ts";

const SAMPLE_INPUT: AnalyzeImageInput = {
  imageBase64: Buffer.from("fake-image-bytes").toString("base64"),
  mimeType: "image/jpeg",
};

const VALID_RESULT: ImageAnalysisResult = {
  safe: true,
  main_subject: "A red bicycle",
  description: "A red bicycle parked next to a brick wall.",
  objects: ["bicycle", "brick wall"],
  activity: "The bicycle is parked and stationary.",
  environment: "Outdoors on a sidewalk.",
};

function createMockProvider(
  name: string,
  impl: (input: AnalyzeImageInput, signal: AbortSignal) => Promise<ImageAnalysisResult>,
  configured = true
): VisionProvider {
  return {
    name,
    isConfigured: () => configured,
    analyze: vi.fn(impl),
  };
}

describe("ProviderManager", () => {
  it("falls back to the next provider on transient failure", async () => {
    const p1 = createMockProvider("gemini", async () => {
      throw new ProviderError("transient", "503 Service Unavailable", 503);
    });
    const p2 = createMockProvider("groq", async () => VALID_RESULT);

    const manager = new ProviderManager({ providers: [p1, p2] });
    const result = await manager.analyze(SAMPLE_INPUT);

    expect(result).toEqual(VALID_RESULT);
    expect(p1.analyze).toHaveBeenCalledTimes(1);
    expect(p2.analyze).toHaveBeenCalledTimes(1);
  });

  it("falls back when a provider times out", async () => {
    const slowProvider = createMockProvider("gemini", (_input, signal) => {
      return new Promise((_, reject) => {
        signal.addEventListener("abort", () => {
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
    });
    const backupProvider = createMockProvider("groq", async () => VALID_RESULT);

    const manager = new ProviderManager({
      providers: [slowProvider, backupProvider],
      timeoutMs: 20,
    });

    const result = await manager.analyze(SAMPLE_INPUT);

    expect(result).toEqual(VALID_RESULT);
    expect(slowProvider.analyze).toHaveBeenCalledTimes(1);
    expect(backupProvider.analyze).toHaveBeenCalledTimes(1);
  });

  it("skips a rate-limited (429) provider for 5 minutes and recovers afterward", async () => {
    let currentTime = 1_000_000;
    const p1 = createMockProvider("gemini", async () => {
      throw new ProviderError("rate_limit", "429 Too Many Requests", 429);
    });
    const p2 = createMockProvider("groq", async () => VALID_RESULT);

    const manager = new ProviderManager({
      providers: [p1, p2],
      cooldownMs: 5 * 60_000,
      now: () => currentTime,
    });

    // First call hits p1 -> 429 -> falls back to p2
    await expect(manager.analyze(SAMPLE_INPUT)).resolves.toEqual(VALID_RESULT);
    expect(p1.analyze).toHaveBeenCalledTimes(1);
    expect(p2.analyze).toHaveBeenCalledTimes(1);

    // Within 5 minutes, p1 should be skipped completely
    currentTime += 60_000;
    await expect(manager.analyze(SAMPLE_INPUT)).resolves.toEqual(VALID_RESULT);
    expect(p1.analyze).toHaveBeenCalledTimes(1);
    expect(p2.analyze).toHaveBeenCalledTimes(2);

    // After 5 minutes, p1 is tried again
    currentTime += 5 * 60_000;
    await expect(manager.analyze(SAMPLE_INPUT)).resolves.toEqual(VALID_RESULT);
    expect(p1.analyze).toHaveBeenCalledTimes(2);
  });

  it("does not switch providers for a user image error", async () => {
    const p1 = createMockProvider("gemini", async () => {
      throw new ProviderError("user_error", "Corrupted image", 400);
    });
    const p2 = createMockProvider("groq", async () => VALID_RESULT);

    const manager = new ProviderManager({ providers: [p1, p2] });

    await expect(manager.analyze(SAMPLE_INPUT)).rejects.toMatchObject({
      name: "ProviderError",
      kind: "user_error",
    });
    expect(p1.analyze).toHaveBeenCalledTimes(1);
    expect(p2.analyze).not.toHaveBeenCalled();
  });

  it("throws AllProvidersFailedError when every provider fails", async () => {
    const p1 = createMockProvider("gemini", async () => {
      throw new Error("Network failure");
    });
    const p2 = createMockProvider("groq", async () => {
      throw new ProviderError("transient", "500 Internal Error", 500);
    });

    const manager = new ProviderManager({ providers: [p1, p2] });

    await expect(manager.analyze(SAMPLE_INPUT)).rejects.toBeInstanceOf(
      AllProvidersFailedError
    );
  });
});

describe("parseProviderResponse safety & validation", () => {
  it("strips descriptive fields when safe is false", () => {
    const parsed = parseProviderResponse(
      JSON.stringify({
        safe: false,
        main_subject: "Should be cleared",
        description: "Should never be returned",
        objects: ["item"],
        activity: "something",
        environment: "somewhere",
      })
    );

    expect(parsed).toEqual({
      safe: false,
      main_subject: "",
      description: "",
      objects: [],
      activity: "",
      environment: "",
    });
  });

  it("parses fenced JSON responses cleanly", () => {
    const parsed = parseProviderResponse(`\`\`\`json
{
  "safe": true,
  "main_subject": "Notebook",
  "description": "An open spiral notebook on a wooden desk.",
  "objects": ["notebook", "pen", "desk"],
  "activity": "No active movement.",
  "environment": "Indoor study desk."
}
\`\`\``);

    expect(parsed.safe).toBe(true);
    expect(parsed.main_subject).toBe("Notebook");
    expect(parsed.objects).toEqual(["notebook", "pen", "desk"]);
  });
});

describe("classifyHttpError", () => {
  it("treats explicit bad-image 400 errors as user_error", () => {
    const err = classifyHttpError(400, "Gemini", "Unable to process input image");
    expect(err.kind).toBe("user_error");
  });

  it("treats non-image 400 provider errors as transient for fallback", () => {
    const err = classifyHttpError(
      400,
      "Groq",
      "response_format json_object is not supported for this model"
    );
    expect(err.kind).toBe("transient");
  });
});
