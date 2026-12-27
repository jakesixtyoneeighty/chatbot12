import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned } from "@vercel/blob/client";
import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import { keyFormat } from "@/lib/ai/attachments";
import { allowedModelIds, getModelCapabilities } from "@/lib/ai/models";
import { blobPath } from "@/lib/attachments";

const uploadSchema = z.object({
  payload: z.object({
    clientPayload: z.string().refine((id) => allowedModelIds.has(id)),
    multipart: z.boolean(),
    pathname: z.string().max(200),
  }),
  type: z.literal("blob.generate-presigned-url"),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user.id) {
    return Response.json(
      { error: "Sign in to attach files." },
      { status: 401 }
    );
  }
  const body = uploadSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: "Invalid upload request." }, { status: 400 });
  }
  const { pathname, clientPayload: modelId } = body.data.payload;
  const [, , chatId, key] = pathname.split("/");
  const format = keyFormat(key ?? "");
  if (
    !format ||
    !z.uuid().safeParse(chatId).success ||
    pathname !== blobPath(session.user.id, chatId, key)
  ) {
    return Response.json(
      { error: "Invalid attachment path." },
      { status: 400 }
    );
  }
  const capabilities = await getModelCapabilities(modelId);
  if (!capabilities[format.capability]) {
    return Response.json(
      { error: "Unsupported file for this model." },
      { status: 400 }
    );
  }

  try {
    const limits = {
      allowedContentTypes: [format.mediaType],
      maximumSizeInBytes: format.maxBytes,
    };
    const result = await handleUploadPresigned({
      body: body.data,
      getSignedToken: async () => ({
        token: await issueSignedToken({
          ...limits,
          operations: ["put"],
          pathname,
          validUntil: Date.now() + 10 * 60_000,
        }),
        urlOptions: {
          ...limits,
          addRandomSuffix: false,
          allowOverwrite: false,
        },
      }),
      request,
    });
    return Response.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.warn(
      "Private upload signing failed",
      error instanceof Error ? error.name : "unknown"
    );
    return Response.json(
      { error: "File storage is unavailable. Try again later." },
      { status: 503 }
    );
  }
}
