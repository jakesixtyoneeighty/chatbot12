"use client";

import type { UseChatHelpers } from "@ai-sdk/react";
import { deleteTrailingMessages } from "@/app/(chat)/actions";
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

export async function submitEditedMessage({
  attachments,
  message,
  text,
  setMessages,
  regenerate,
}: {
  attachments: Attachment[];
  message: ChatMessage;
  text: string;
  setMessages: UseChatHelpers<ChatMessage>["setMessages"];
  regenerate: UseChatHelpers<ChatMessage>["regenerate"];
}) {
  const parts = getMessageParts(attachments, text);
  if (!parts.length) {
    return;
  }
  await deleteTrailingMessages({ id: message.id });

  setMessages((messages) => {
    const index = messages.findIndex((m) => m.id === message.id);
    if (index === -1) {
      return messages;
    }

    return [...messages.slice(0, index), { ...message, parts }];
  });

  regenerate();
}
