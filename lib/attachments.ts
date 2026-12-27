import type { ModelCapabilities } from "./ai/models";

const MB = 1024 * 1024;
export const MAX_ATTACHMENTS = 4;

const formats = [
  ["jpg", "image/jpeg", "vision", 5 * MB],
  ["png", "image/png", "vision", 5 * MB],
  ["webp", "image/webp", "vision", 5 * MB],
  ["pdf", "application/pdf", "file", 10 * MB],
  ["txt", "text/plain", "file", 128 * 1024],
  ["md", "text/markdown", "file", 128 * 1024],
  ["csv", "text/csv", "file", 128 * 1024],
  ["json", "application/json", "file", 128 * 1024],
  ["mp4", "video/mp4", "video", 50 * MB],
  ["mov", "video/quicktime", "video", 50 * MB],
  ["webm", "video/webm", "video", 50 * MB],
] as const;

export const attachmentFormats = formats.map(
  ([extension, mediaType, capability, maxBytes]) => ({
    capability,
    extension,
    maxBytes,
    mediaType,
  })
);

export function formatForFile(file: File) {
  const suffix = file.name.split(".").at(-1)?.toLowerCase();
  const extension = suffix === "jpeg" ? "jpg" : suffix;
  const format = attachmentFormats.find((item) => item.extension === extension);
  // Some browsers report no MIME type or text/plain for Markdown or CSV.
  if (
    !file.type ||
    (file.type === "video/mov" && extension === "mov") ||
    file.type === "application/octet-stream" ||
    (file.type === "text/plain" &&
      format?.capability === "file" &&
      format.extension !== "pdf") ||
    (file.type === "application/vnd.ms-excel" && extension === "csv")
  ) {
    return format;
  }
  return attachmentFormats.find((item) => item.mediaType === file.type);
}

export function formatForType(mediaType: string) {
  return attachmentFormats.find((item) => item.mediaType === mediaType);
}

export function acceptedFormats(capabilities: ModelCapabilities) {
  return attachmentFormats.filter((item) => capabilities[item.capability]);
}

export function fileUrl(chatId: string, key: string) {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/files/${chatId}/${key}`;
}

export function blobPath(userId: string, chatId: string, key: string) {
  return `attachments/${userId}/${chatId}/${key}`;
}
