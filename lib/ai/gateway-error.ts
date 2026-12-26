function errorStatus(error: unknown): number | undefined {
  if (!(error instanceof Error)) {
    return;
  }
  if ("statusCode" in error && typeof error.statusCode === "number") {
    return error.statusCode;
  }
  if ("lastError" in error && error.lastError instanceof Error) {
    return errorStatus(error.lastError);
  }
}

export function logGenerationError(
  stage: "chat" | "title",
  error: unknown,
  modelId: string
) {
  // Provider errors can contain the entire request, including private profile data.
  console.error("AI generation failed", {
    modelId,
    stage,
    statusCode: errorStatus(error) ?? "unknown",
  });
}

export function streamErrorMessage(error: unknown) {
  if (
    error instanceof Error &&
    error.message.includes("AI Gateway requires a valid credit card")
  ) {
    return "AI Gateway requires a valid credit card on file to service requests.";
  }
  switch (errorStatus(error)) {
    case 401:
    case 403:
      return "Mojo couldn’t access the AI service. The host needs to check AI Gateway access.";
    case 402:
      return "The host needs to check AI Gateway billing before Mojo can reply.";
    case 429:
      return "The model is busy. Please wait a moment or choose another model.";
    default:
      return "Mojo couldn’t finish the reply. Please try again.";
  }
}
