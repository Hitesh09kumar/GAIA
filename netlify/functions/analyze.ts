import {
  AllProvidersFailedError,
  defaultProviderManager,
  type ProviderManager,
} from "./providers/manager.ts";
import {
  type AnalyzeImageInput,
  ProviderError,
  type SupportedMimeType,
} from "./providers/types.ts";

const ALLOWED_MIME_TYPES = new Set<SupportedMimeType>([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const GENERIC_FAILURE_MESSAGE =
  "Something went wrong. Please try again in a moment.";
const INVALID_IMAGE_MESSAGE =
  "The image could not be processed. Please try a different image file.";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function parseAndValidateInput(rawBody: unknown): AnalyzeImageInput | null {
  if (!rawBody || typeof rawBody !== "object" || Array.isArray(rawBody)) {
    return null;
  }

  const record = rawBody as Record<string, unknown>;
  const mimeType = record.mimeType;
  const rawImage = record.imageBase64;

  if (
    typeof mimeType !== "string" ||
    !ALLOWED_MIME_TYPES.has(mimeType as SupportedMimeType)
  ) {
    return null;
  }

  if (typeof rawImage !== "string" || rawImage.trim().length === 0) {
    return null;
  }

  const cleanedBase64 = rawImage.replace(/^data:[^;]+;base64,/i, "").trim();
  if (!/^[A-Za-z0-9+/=]+$/.test(cleanedBase64) || cleanedBase64.length % 4 !== 0) {
    return null;
  }

  const decodedBytes = Buffer.from(cleanedBase64, "base64").byteLength;
  if (decodedBytes === 0 || decodedBytes > MAX_IMAGE_BYTES) {
    return null;
  }

  return {
    imageBase64: cleanedBase64,
    mimeType: mimeType as SupportedMimeType,
  };
}

export function createAnalyzeHandler(
  manager: ProviderManager = defaultProviderManager
) {
  return async function handleAnalyzeRequest(req: Request): Promise<Response> {
    if (req.method !== "POST") {
      return jsonResponse({ error: "Method not allowed." }, 405);
    }

    let parsedBody: unknown;
    try {
      parsedBody = await req.json();
    } catch {
      return jsonResponse({ error: INVALID_IMAGE_MESSAGE }, 400);
    }

    const input = parseAndValidateInput(parsedBody);
    if (!input) {
      return jsonResponse({ error: INVALID_IMAGE_MESSAGE }, 400);
    }

    try {
      const result = await manager.analyze(input);
      if (!result.safe) {
        return jsonResponse({ safe: false }, 200);
      }
      return jsonResponse(result, 200);
    } catch (error) {
      if (error instanceof ProviderError && error.kind === "user_error") {
        return jsonResponse({ error: INVALID_IMAGE_MESSAGE }, 400);
      }
      if (error instanceof AllProvidersFailedError) {
        return jsonResponse({ error: GENERIC_FAILURE_MESSAGE }, 503);
      }
      return jsonResponse({ error: GENERIC_FAILURE_MESSAGE }, 500);
    }
  };
}

export default createAnalyzeHandler();
