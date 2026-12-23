"use client";

import type { UseChatHelpers } from "@ai-sdk/react";
import { CodeXml, Dices, Feather, Lightbulb } from "lucide-react";
import { type MouseEvent, memo, useCallback } from "react";
import { suggestions } from "@/lib/constants";
import type { ChatMessage } from "@/lib/types";
import { emitWavePulse, triggerVibeBurstFromElement } from "./vibe-fx";

const icons = [Lightbulb, CodeXml, Feather, Dices];

export function PromptStarters({
  onSelect,
}: {
  onSelect: (prompt: string) => void;
}) {
  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      triggerVibeBurstFromElement(event.currentTarget, "starter");
      emitWavePulse(0.85);
      onSelect(event.currentTarget.value);
    },
    [onSelect]
  );
  return (
    <div className="starters" data-testid="suggested-actions">
      {suggestions.map(({ label, prompt }, index) => {
        const Icon = icons[index];
        return (
          <button
            className="starter holo-surface"
            key={label}
            onClick={handleClick}
            title={prompt}
            type="button"
            value={prompt}
          >
            <Icon aria-hidden="true" size={17} />
            {label}
          </button>
        );
      })}
    </div>
  );
}

export const SuggestedActions = memo(function PureSuggestedActions({
  chatId,
  sendMessage,
}: {
  chatId: string;
  sendMessage: UseChatHelpers<ChatMessage>["sendMessage"];
}) {
  const handleSuggestionClick = useCallback(
    (suggestion: string) => {
      window.history.pushState(
        {},
        "",
        `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/chat/${chatId}`
      );
      sendMessage({
        parts: [{ text: suggestion, type: "text" }],
        role: "user",
      });
    },
    [chatId, sendMessage]
  );

  return <PromptStarters onSelect={handleSuggestionClick} />;
});
