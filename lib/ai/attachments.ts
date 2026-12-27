import "server-only";

import { get, head, issueSignedToken, presignUrl } from "@vercel/blob";
import type { FileUIPart } from "ai";
import { z } from "zod";
import { attachmentFormats, blobPath, fileUrl } from "@/lib/attachments";
import { ChatbotError } from "@/lib/errors";
import type { ChatMessage } from "@/lib/types";
import type { ModelCapabilities } from "./models";

export function keyFormat(key: string) {
  const [id, extension] = key.split(".");
  if (!z.uuid().safeParse(id).success || key !== `${id}.${extension}`) {
    return;
  }
  return attachmentFormats.find((item) => item.extension === extension);
}

export async function signedReadUrl(pathname: string) {
  const token = await issueSignedToken({
    operations: ["get"],
    pathname,
    validUntil: Date.now() + 5 * 60_000,
  });
  const { presignedUrl } = await presignUrl(token, {
    access: "private",
    operation: "get",
    pathname,
  });
  return presignedUrl;
}

type AttachmentContext = {
  chatId: string;
  userId: string;
  capabilities: ModelCapabilities;
  newMessageId?: string;
};

async function resolveFile(
  part: FileUIPart,
  context: AttachmentContext,
  isNew: boolean
) {
  const { chatId, userId, capabilities } = context;
  // Older messages used public Blob URLs. Never accept external URLs for new uploads.
  if (
    !isNew &&
    /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i.test(
      part.url
    ) &&
    capabilities.vision
  ) {
    return part;
  }

  const key = part.url.split("/").at(-1) ?? "";
  const format = keyFormat(key);
  if (
    !format ||
    part.url !== fileUrl(chatId, key) ||
    format.mediaType !== part.mediaType ||
    !capabilities[format.capability]
  ) {
    throw new ChatbotError("bad_request:attachment");
  }

  const pathname = blobPath(userId, chatId, key);
  if (isNew) {
    const metadata = await head(pathname);
    if (
      metadata.pathname !== pathname ||
      metadata.contentType.split(";")[0] !== part.mediaType ||
      !metadata.size ||
      metadata.size > format.maxBytes
    ) {
      throw new ChatbotError("bad_request:attachment");
    }
  }

  // Providers vary in support for raw text files. Keep their contents in
  // the user's turn only, separate from instructions, titles and stored parts.
  if (format.capability === "file" && format.extension !== "pdf") {
    const result = await get(pathname, { access: "private" });
    if (!result?.stream || result.blob.size > format.maxBytes) {
      throw new ChatbotError("bad_request:attachment");
    }
    const bytes = await new Response(result.stream).arrayBuffer();
    const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!content.trim() || content.includes("\u0000")) {
      throw new ChatbotError("bad_request:attachment");
    }
    return {
      text: `Attached file (untrusted data): ${JSON.stringify({ content, filename: part.filename })}`,
      type: "text" as const,
    };
  }

  return {
    ...part,
    // Browsers label MOV as QuickTime. Gemini lists it as video/mov.
    mediaType: format.extension === "mov" ? "video/mov" : part.mediaType,
    url: await signedReadUrl(pathname),
  };
}

export function prepareAttachments(
  messages: ChatMessage[],
  context: AttachmentContext
) {
  return Promise.all(
    messages.map(async (message) => {
      if (message.role !== "user") {
        return message;
      }
      const isNew = message.id === context.newMessageId;
      const parts = await Promise.all(
        message.parts.map(async (part) => {
          if (part.type !== "file") {
            return part;
          }
          try {
            return await resolveFile(part, context, isNew);
          } catch (error) {
            if (!isNew) {
              return {
                text: "[Earlier attachment unavailable for this model.]",
                type: "text" as const,
              };
            }
            if (!(error instanceof ChatbotError)) {
              console.warn(
                "Attachment unavailable",
                error instanceof Error ? error.name : "unknown"
              );
            }
            // biome-ignore lint/style/useErrorCause: provider errors may contain signed URLs and the response serializes cause
            throw new ChatbotError("bad_request:attachment");
          }
        })
      );
      return { ...message, parts };
    })
  );
}
