"use client";

import { useEffect, useState } from "react";
import {
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
} from "../ai-elements/reasoning";
import { Shimmer } from "../ai-elements/shimmer";

type MessageReasoningProps = {
  isLoading: boolean;
  reasoning: string;
};

const getMojoThinkingMessage = (isStreaming: boolean, duration?: number) => {
  if (isStreaming || duration === 0) {
    return (
      <Shimmer className="font-medium" duration={1}>
        Cooking up a take...
      </Shimmer>
    );
  }
  if (duration === undefined) {
    return <p>Cooked for a beat</p>;
  }
  return <p>Cooked for {duration}s</p>;
};

export function MessageReasoning({
  isLoading,
  reasoning,
}: MessageReasoningProps) {
  const [hasBeenStreaming, setHasBeenStreaming] = useState(isLoading);

  useEffect(() => {
    if (isLoading) {
      setHasBeenStreaming(true);
    }
  }, [isLoading]);

  return (
    <Reasoning
      data-testid="message-reasoning"
      defaultOpen={hasBeenStreaming}
      isStreaming={isLoading}
    >
      <ReasoningTrigger getThinkingMessage={getMojoThinkingMessage} />
      <ReasoningContent>{reasoning}</ReasoningContent>
    </Reasoning>
  );
}
