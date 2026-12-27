import { z } from "zod";

import { formatForType, MAX_ATTACHMENTS } from "@/lib/attachments";

const textPartSchema = z.object({
  text: z.string().min(1).max(2000),
  type: z.enum(["text"]),
});

const filePartSchema = z.object({
  filename: z.string().min(1).max(255),
  mediaType: z.string().refine((type) => Boolean(formatForType(type))),
  type: z.enum(["file"]),
  url: z.string().max(200),
});

const partSchema = z.union([textPartSchema, filePartSchema]);

const userMessageSchema = z.object({
  id: z.uuid(),
  parts: z
    .array(partSchema)
    .min(1)
    .refine(
      (parts) =>
        parts.filter((p) => p.type === "file").length <= MAX_ATTACHMENTS
    ),
  role: z.enum(["user"]),
});

const toolApprovalMessageSchema = z.object({
  id: z.string(),
  parts: z.array(z.record(z.string(), z.unknown())),
  role: z.enum(["user", "assistant"]),
});

export const postRequestBodySchema = z
  .object({
    edit: z.boolean().optional(),
    id: z.uuid(),
    message: userMessageSchema.optional(),
    messages: z.array(toolApprovalMessageSchema).optional(),
    selectedChatModel: z.string(),
    selectedVisibilityType: z.enum(["public", "private"]),
  })
  .refine(
    (body) =>
      Boolean(body.message) !== Boolean(body.messages) &&
      (!body.edit || !!body.message)
  );

export type PostRequestBody = z.infer<typeof postRequestBodySchema>;
