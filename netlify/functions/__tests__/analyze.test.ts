import { describe, expect, it } from "vitest";
import { createAnalyzeHandler } from "../analyze.ts";
import { ProviderManager } from "../providers/manager.ts";
import { type VisionProvider } from "../providers/types.ts";

const VALID_BASE64 = Buffer.from("sample-jpeg-content").toString("base64");

function makeRequest(body: unknown, method = "POST"): Request {
  return new Request("http://localhost/api/analyze", {
    method,
    headers: { "Content-Type": "application/json" },
    body: method === "POST" ? JSON.stringify(body) : undefined,
  });
}

describe("analyze handler", () => {
  it("returns generic failure when all providers fail without leaking provider names", async () => {
    const failingProvider: VisionProvider = {
      name: "gemini",
      isConfigured: () => true,
      analyze: async () => {
        throw new Error("Upstream gemini outage");
      },
    };

    const handler = createAnalyzeHandler(
      new ProviderManager({ providers: [failingProvider] })
    );

    const response = await handler(
      makeRequest({ imageBase64: VALID_BASE64, mimeType: "image/jpeg" })
    );

    expect(response.status).toBe(503);
    const json = (await response.json()) as Record<string, unknown>;
    expect(json).toEqual({
      error: "Something went wrong. Please try again in a moment.",
    });
  });

  it("returns { safe: false } when an image is flagged unsafe", async () => {
    const unsafeProvider: VisionProvider = {
      name: "gemini",
      isConfigured: () => true,
      analyze: async () => ({
        safe: false,
        main_subject: "",
        description: "",
        objects: [],
        activity: "",
        environment: "",
      }),
    };

    const handler = createAnalyzeHandler(
      new ProviderManager({ providers: [unsafeProvider] })
    );

    const response = await handler(
      makeRequest({ imageBase64: VALID_BASE64, mimeType: "image/png" })
    );

    expect(response.status).toBe(200);
    const json = (await response.json()) as Record<string, unknown>;
    expect(json).toEqual({ safe: false });
  });

  it("rejects unsupported MIME types with 400", async () => {
    const unusedProvider: VisionProvider = {
      name: "gemini",
      isConfigured: () => true,
      analyze: async () => {
        throw new Error("Should not be called");
      },
    };

    const handler = createAnalyzeHandler(
      new ProviderManager({ providers: [unusedProvider] })
    );

    const response = await handler(
      makeRequest({ imageBase64: VALID_BASE64, mimeType: "image/gif" })
    );

    expect(response.status).toBe(400);
  });
});
