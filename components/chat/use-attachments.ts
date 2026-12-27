"use client";

import { uploadPresigned } from "@vercel/blob/client";
import { useSession } from "next-auth/react";
import {
  type Dispatch,
  type SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import useSWR from "swr";
import { defaultCapabilities, type ModelCapabilities } from "@/lib/ai/models";
import {
  acceptedFormats,
  blobPath,
  fileUrl,
  formatForFile,
  MAX_ATTACHMENTS,
} from "@/lib/attachments";
import type { Attachment } from "@/lib/types";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function useAttachmentUploads({
  chatId,
  modelId,
  editingId,
  attachments,
  setAttachments,
  ready,
}: {
  chatId: string;
  modelId: string;
  editingId?: string;
  attachments: Attachment[];
  setAttachments: Dispatch<SetStateAction<Attachment[]>>;
  ready: boolean;
}) {
  const { data: session } = useSession();
  const { data } = useSWR(
    `${base}/api/models`,
    (url: string) => fetch(url).then((r) => r.json()),
    { dedupingInterval: 3_600_000, revalidateOnFocus: false }
  );
  const capabilities: ModelCapabilities =
    (data?.capabilities ?? data)?.[modelId] ?? defaultCapabilities(modelId);
  const formats = acceptedFormats(capabilities);
  const accept = formats
    .flatMap((f) => [f.mediaType, `.${f.extension}`])
    .join(",");
  const incompatible = attachments.find(
    (a) => !formats.some((f) => f.mediaType === a.contentType)
  );
  const [queue, setQueue] = useState<{ name: string; key: string }[]>([]);
  const active = useRef<AbortController | null>(null);
  const canAttach =
    ready &&
    !!session?.user.id &&
    !!formats.length &&
    !queue.length &&
    attachments.length < MAX_ATTACHMENTS;

  // The composer stays mounted across navigation and message edits.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reset pending uploads when the draft changes
  useEffect(() => {
    setQueue([]);
    return () => {
      active.current?.abort();
      active.current = null;
    };
  }, [chatId, editingId]);

  async function addFiles(files: FileList) {
    const userId = session?.user.id;
    if (!files.length) {
      return;
    }
    if (files.length + attachments.length > MAX_ATTACHMENTS) {
      toast.error(`Attach up to ${MAX_ATTACHMENTS} files per message.`);
      return;
    }
    if (!canAttach || !userId || active.current) {
      toast.error(
        "Wait for the current request to finish before attaching files."
      );
      return;
    }
    const pending = Array.from(files).flatMap((file) => {
      const format = formatForFile(file);
      if (!format || !capabilities[format.capability]) {
        toast.error(
          format?.capability === "video"
            ? "Choose a video-ready model like Gemini to attach this clip."
            : `This model accepts ${formats.map((f) => f.extension.toUpperCase()).join(", ")}.`
        );
        return [];
      }
      const limit =
        format.maxBytes >= 1_048_576
          ? `${format.maxBytes / 1_048_576} MB`
          : `${format.maxBytes / 1024} KB`;
      if (!file.size || file.size > format.maxBytes) {
        toast.error(
          file.size
            ? `${file.name} exceeds the ${limit} limit.`
            : `${file.name} is empty.`
        );
        return [];
      }
      return [
        {
          file,
          format,
          key: `${crypto.randomUUID()}.${format.extension}`,
          name: file.name.slice(0, 255),
        },
      ];
    });
    if (!pending.length) {
      return;
    }

    const controller = new AbortController();
    active.current = controller;
    setQueue(pending);
    const results = await Promise.all(
      pending.map(async ({ file, format, key, name }) => {
        const path = blobPath(userId, chatId, key);
        try {
          await uploadPresigned(path, file, {
            abortSignal: controller.signal,
            access: "private",
            clientPayload: modelId,
            contentType: format.mediaType,
            handleUploadUrl: `${base}/api/files/upload`,
            multipart: false,
          });
          return {
            contentType: format.mediaType,
            name,
            url: fileUrl(chatId, key),
          };
        } catch {
          if (!controller.signal.aborted) {
            toast.error(
              `Couldn’t upload ${name}. Try again or check file storage.`
            );
          }
        }
      })
    );
    if (!controller.signal.aborted) {
      setAttachments((current) => [
        ...current,
        ...results.filter((a) => a !== undefined),
      ]);
      active.current = null;
      setQueue([]);
    }
  }

  return {
    accept,
    addFiles,
    canAttach,
    incompatible,
    queue,
    title: `Attach ${formats.map((f) => f.extension.toUpperCase()).join(", ")}`,
  };
}
