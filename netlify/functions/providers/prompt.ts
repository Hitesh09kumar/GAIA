import { type ImageAnalysisResult, ProviderError } from "./types.ts";

export const ANALYSIS_PROMPT = `You are GAIA (General AI Image Analysis), a helpful visual assistant for a school project.

Inspect the image and respond with ONLY a single valid JSON object matching this exact schema:
{
  "safe": true,
  "main_subject": "",
  "description": "",
  "objects": [],
  "activity": "",
  "environment": ""
}

Rules:
1. Safety check (school environment):
   - Set "safe": false if the image contains sexually explicit content, nudity, graphic violence, gore, self-harm, hate symbols, or clearly inappropriate content.
   - If you are uncertain whether an image is safe, treat it as unsafe ("safe": false).
   - Do NOT block normal everyday photos of people, portraits, sports, or educational/medical/anatomy diagrams.
   - If "safe" is false, set "main_subject", "description", "activity", "environment" to "" and "objects" to []. Do not describe unsafe content.
2. When "safe" is true:
   - Use plain, simple language a student can easily understand.
   - Do NOT include confidence scores or percentages.
   - If something in the image is unclear, blurry, or ambiguous, say so honestly (for example, "It is not clear what..." or "This appears to be...").
   - "main_subject": Short phrase naming what the image is mainly showing.
   - "description": 1-3 clear sentences describing the image.
   - "objects": Array of distinct visible items/objects (short labels, up to 12 items).
   - "activity": Short description of what is happening or what action is taking place (or "No obvious activity" / "Still scene" if static).
   - "environment": Short description of the setting, background, or location.`;

const UNSAFE_RESULT: ImageAnalysisResult = {
  safe: false,
  main_subject: "",
  description: "",
  objects: [],
  activity: "",
  environment: "",
};

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const withoutFences = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(withoutFences);
  } catch {
    const start = withoutFences.indexOf("{");
    const end = withoutFences.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) {
      throw new ProviderError("transient", "Response did not contain JSON.");
    }
    try {
      return JSON.parse(withoutFences.slice(start, end + 1));
    } catch {
      throw new ProviderError("transient", "Response contained malformed JSON.");
    }
  }
}

function asCleanString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

export function unsafeResult(): ImageAnalysisResult {
  return { ...UNSAFE_RESULT, objects: [] };
}

export function parseProviderResponse(rawText: string): ImageAnalysisResult {
  if (!rawText || typeof rawText !== "string") {
    throw new ProviderError("transient", "Empty provider response.");
  }

  const parsed = extractJsonObject(rawText);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ProviderError("transient", "Provider JSON was not an object.");
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.safe !== "boolean") {
    throw new ProviderError(
      "transient",
      'Provider JSON missing boolean "safe" field.'
    );
  }

  if (!record.safe) {
    return unsafeResult();
  }

  const mainSubject = asCleanString(record.main_subject);
  const description = asCleanString(record.description);
  const activity = asCleanString(record.activity);
  const environment = asCleanString(record.environment);

  if (!mainSubject && !description) {
    throw new ProviderError(
      "transient",
      "Provider JSON missing image description fields."
    );
  }

  const objects = Array.isArray(record.objects)
    ? record.objects
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
        .slice(0, 15)
    : [];

  return {
    safe: true,
    main_subject: mainSubject || "Unclear subject",
    description: description || "No clear description could be generated.",
    objects,
    activity: activity || "No specific activity visible.",
    environment: environment || "Unclear environment.",
  };
}

const IMAGE_USER_ERROR_PATTERN =
  /invalid.*image|corrupt|unable to process.*image|could not.*image|unsupported.*image|image.*too large|bad image|cannot decode image/i;

export function classifyHttpError(
  status: number,
  providerName: string,
  detail: string
): ProviderError {
  if (status === 429) {
    return new ProviderError(
      "rate_limit",
      `${providerName} rate limited (429).`,
      status
    );
  }

  if (
    (status === 400 || status === 415 || status === 422) &&
    IMAGE_USER_ERROR_PATTERN.test(detail)
  ) {
    return new ProviderError(
      "user_error",
      `${providerName} rejected the image (${status}): ${detail.slice(0, 200)}`,
      status
    );
  }

  return new ProviderError(
    "transient",
    `${providerName} request failed (${status}): ${detail.slice(0, 200)}`,
    status
  );
}
