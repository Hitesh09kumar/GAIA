import type { ImageAnalysisResult, SupportedMimeType } from "../types/analysis";

const GENERIC_ERROR_MESSAGE =
  "Something went wrong. Please try again in a moment.";

export async function analyzeImageRequest(
  imageBase64: string,
  mimeType: SupportedMimeType
): Promise<ImageAnalysisResult> {
  let response: Response;

  try {
    response = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        imageBase64,
        mimeType,
      }),
    });
  } catch {
    throw new Error(GENERIC_ERROR_MESSAGE);
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error(GENERIC_ERROR_MESSAGE);
  }

  const record =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : null;

  if (!response.ok) {
    const serverMessage =
      typeof record?.error === "string" && record.error.trim().length > 0
        ? record.error
        : GENERIC_ERROR_MESSAGE;
    throw new Error(serverMessage);
  }

  if (!record || typeof record.safe !== "boolean") {
    throw new Error(GENERIC_ERROR_MESSAGE);
  }

  if (!record.safe) {
    return {
      safe: false,
      main_subject: "",
      description: "",
      objects: [],
      activity: "",
      environment: "",
    };
  }

  return {
    safe: true,
    main_subject:
      typeof record.main_subject === "string" ? record.main_subject : "",
    description:
      typeof record.description === "string" ? record.description : "",
    objects: Array.isArray(record.objects)
      ? record.objects.filter((item): item is string => typeof item === "string")
      : [],
    activity: typeof record.activity === "string" ? record.activity : "",
    environment:
      typeof record.environment === "string" ? record.environment : "",
  };
}
