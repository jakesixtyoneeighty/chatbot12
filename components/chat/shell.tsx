"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useActiveChat } from "@/hooks/use-active-chat";
import {
  initialArtifactData,
  useArtifact,
  useArtifactSelector,
} from "@/hooks/use-artifact";
import type { Attachment, ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Artifact } from "./artifact";
import { ChatHeader } from "./chat-header";
import { DataStreamHandler } from "./data-stream-handler";
import { Greeting } from "./greeting";
import { getMessageAttachments } from "./message-editor";
import { Messages } from "./messages";
import type { MojoMood } from "./mojo";
import { MultimodalInput } from "./multimodal-input";
import { SoundWave } from "./sound-wave";
import { StudioFooter, useStudioMotion } from "./studio-footer";
import { VibeBurst } from "./vibe-burst";
import { emitWavePulse, useStudioFX } from "./vibe-fx";

export function ChatShell() {
  const {
    chatId,
    requestError,
    messages,
    setMessages,
    sendMessage,
    status,
    stop,
    regenerate,
    addToolApprovalResponse,
    input,
    setInput,
    visibilityType,
    isReadonly,
    isLoading,
    votes,
    currentModelId,
    setCurrentModelId,
    showCreditCardAlert,
    setShowCreditCardAlert,
  } = useActiveChat();

  const { paused, toggleMotion } = useStudioMotion();
  const studioRef = useRef<HTMLDivElement>(null);
  useStudioFX(studioRef, paused);

  const isEmpty = !isLoading && messages.length === 0;
  const [isTyping, setIsTyping] = useState(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(
    null
  );
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const isArtifactVisible = useArtifactSelector((state) => state.isVisible);
  const { setArtifact } = useArtifact();

  const stopRef = useRef(stop);
  useEffect(() => {
    stopRef.current = stop;
  }, [stop]);

  useEffect(
    () => () => {
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
      }
    },
    []
  );

  const handleTypingPulse = useCallback(() => {
    setIsTyping(true);
    emitWavePulse(0.42);
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
    }
    typingTimerRef.current = setTimeout(() => {
      setIsTyping(false);
      typingTimerRef.current = null;
    }, 900);
  }, []);

  useEffect(() => {
    if (status === "submitted" || status === "streaming") {
      setIsTyping(false);
      if (typingTimerRef.current) {
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    }
  }, [status]);

  const lastMessage = messages.at(-1);
  const streamingChars =
    status === "streaming" && lastMessage?.role === "assistant"
      ? lastMessage.parts.reduce(
          (sum, part) =>
            sum +
            (part.type === "text" || part.type === "reasoning"
              ? part.text.length
              : 0),
          0
        )
      : 0;

  const prevStreamingCharsRef = useRef(0);
  useEffect(() => {
    if (status !== "streaming") {
      prevStreamingCharsRef.current = 0;
      return;
    }
    const delta = streamingChars - prevStreamingCharsRef.current;
    prevStreamingCharsRef.current = streamingChars;
    if (delta > 0) {
      emitWavePulse(Math.min(1, 0.25 + delta / 36));
    }
  }, [status, streamingChars]);

  const studioMood: MojoMood =
    status === "error"
      ? "error"
      : status === "streaming"
        ? "streaming"
        : status === "submitted"
          ? "thinking"
          : isTyping
            ? "typing"
            : "idle";

  const isStreamingActive = status === "streaming" || status === "submitted";

  const prevChatIdRef = useRef(chatId);
  useEffect(() => {
    if (prevChatIdRef.current !== chatId) {
      prevChatIdRef.current = chatId;
      stopRef.current();
      setArtifact(initialArtifactData);
      setEditingMessage(null);
      setAttachments([]);
      setIsTyping(false);
    }
  }, [chatId, setArtifact]);

  const handleEditMessage = useCallback(
    (msg: ChatMessage) => {
      const text = msg.parts
        ?.filter((p) => p.type === "text")
        .map((p) => p.text)
        .join("");
      setInput(text ?? "");
      setAttachments(getMessageAttachments(msg));
      setEditingMessage(msg);
    },
    [setInput]
  );

  const handleCancelEdit = useCallback(() => {
    setEditingMessage(null);
    setAttachments([]);
    setInput("");
  }, [setInput]);

  // The SDK immediately replaces the visible branch, even if the server
  // rejects the request before saving. Keep a snapshot until it accepts.
  const pendingDraft = useRef<{
    chatId: string;
    messages: ChatMessage[];
    input: string;
    attachments: Attachment[];
    editingMessage: ChatMessage | null;
  } | null>(null);
  const sendFromComposer = useCallback<typeof sendMessage>(
    (message, options) => {
      pendingDraft.current = {
        attachments,
        chatId,
        editingMessage,
        input:
          input ||
          message?.parts?.find((part) => part.type === "text")?.text ||
          "",
        messages,
      };
      setEditingMessage(null);
      return sendMessage(message, options);
    },
    [chatId, messages, input, attachments, editingMessage, sendMessage]
  );

  useEffect(() => {
    const draft = pendingDraft.current;
    if (!draft || status === "submitted") {
      return;
    }
    pendingDraft.current = null;
    if (draft.chatId !== chatId || status !== "error" || !requestError) {
      return;
    }

    setMessages(draft.messages);
    // Do not overwrite a newer draft typed while the request was pending.
    if (!input && !attachments.length && !editingMessage) {
      setInput(draft.input);
      setAttachments(draft.attachments);
      if (requestError.surface !== "message") {
        setEditingMessage(draft.editingMessage);
      }
    }
  }, [
    chatId,
    requestError,
    status,
    input,
    attachments,
    editingMessage,
    setInput,
    setMessages,
  ]);

  const handleActivateGateway = useCallback(() => {
    window.open(
      "https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai%3Fmodal%3Dadd-credit-card",
      "_blank"
    );
    window.location.href = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`;
  }, []);

  return (
    <>
      <div className="flex h-dvh w-full flex-row overflow-hidden">
        <div
          className={cn(
            "studio flex min-w-0 flex-col bg-background transition-[width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
            isArtifactVisible ? "w-[40%]" : "w-full"
          )}
          data-mood={studioMood}
          data-paused={paused}
          data-streaming={isStreamingActive}
          data-typing={isTyping}
          ref={studioRef}
        >
          <ChatHeader
            chatId={chatId}
            isReadonly={isReadonly}
            onToggleMotion={toggleMotion}
            paused={paused}
            selectedVisibilityType={visibilityType}
            showMotionControl={!isEmpty}
          />

          <div className={cn("workspace", isEmpty && "on-air")}>
            {isEmpty ? (
              <Greeting mood={studioMood} paused={paused} />
            ) : (
              <Messages
                addToolApprovalResponse={addToolApprovalResponse}
                chatId={chatId}
                isArtifactVisible={isArtifactVisible}
                isReadonly={isReadonly}
                messages={messages}
                onEditMessage={handleEditMessage}
                regenerate={regenerate}
                requestError={requestError?.message}
                selectedModelId={currentModelId}
                setMessages={setMessages}
                status={status}
                votes={votes}
              />
            )}

            <div className="composer-dock">
              {!isEmpty && !isReadonly ? (
                <SoundWave
                  activity={studioMood}
                  paused={paused}
                  variant="dock"
                />
              ) : null}
              {!isReadonly && (
                <MultimodalInput
                  attachments={attachments}
                  chatId={chatId}
                  editingMessage={editingMessage}
                  input={input}
                  isLoading={isLoading}
                  messages={messages}
                  onCancelEdit={handleCancelEdit}
                  onModelChange={setCurrentModelId}
                  onTypingPulse={handleTypingPulse}
                  selectedModelId={currentModelId}
                  sendMessage={sendFromComposer}
                  setAttachments={setAttachments}
                  setInput={setInput}
                  setMessages={setMessages}
                  status={status}
                  stop={stop}
                />
              )}
            </div>
          </div>
          {isEmpty ? (
            <StudioFooter onToggle={toggleMotion} paused={paused} />
          ) : null}
        </div>

        <Artifact
          addToolApprovalResponse={addToolApprovalResponse}
          attachments={attachments}
          chatId={chatId}
          input={input}
          isReadonly={isReadonly}
          messages={messages}
          regenerate={regenerate}
          selectedModelId={currentModelId}
          selectedVisibilityType={visibilityType}
          sendMessage={sendFromComposer}
          setAttachments={setAttachments}
          setInput={setInput}
          setMessages={setMessages}
          status={status}
          stop={stop}
          votes={votes}
        />
      </div>

      <DataStreamHandler />
      <VibeBurst paused={paused} />

      <AlertDialog
        onOpenChange={setShowCreditCardAlert}
        open={showCreditCardAlert}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Plug in the AI Gateway</AlertDialogTitle>
            <AlertDialogDescription>
              Mojo’s Vibe House needs{" "}
              {process.env.NODE_ENV === "production" ? "the host" : "you"} to
              switch on Vercel AI Gateway before the booth goes live.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Later</AlertDialogCancel>
            <AlertDialogAction onClick={handleActivateGateway}>
              Switch it on
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
