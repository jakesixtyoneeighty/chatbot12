"use client";

import type { Attachment, ChatMessage } from "@/lib/types";

export function getMessageAttachments(message: ChatMessage): Attachment[] {
  return message.parts
    .filter((part) => part.type === "file")
    .map((part) => ({
      contentType: part.mediaType,
      name:
        part.filename ??
        ("name" in part && typeof part.name === "string" ? part.name : "file"),
      url: part.url,
    }));
}

export function getMessageParts(attachments: Attachment[], text: string) {
  const parts: ChatMessage["parts"] = attachments.map((attachment) => ({
    filename: attachment.name,
    mediaType: attachment.contentType,
    type: "file",
    url: attachment.url,
  }));
  if (text.trim()) {
    parts.push({ text, type: "text" });
  }
  return parts;
}
