import type { ChatMessage } from "@/lib/types";

// Step boundaries and UI data can arrive even when the provider never answers.
export function hasReplyContent(message: ChatMessage) {
  return message.parts.some(
    (part) =>
      (part.type === "text" && part.text.trim().length > 0) ||
      part.type === "file" ||
      part.type === "dynamic-tool" ||
      part.type.startsWith("tool-")
  );
}

export function keepChatMessage(message: ChatMessage) {
  return message.role !== "assistant" || hasReplyContent(message);
}
