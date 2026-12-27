import { z } from "zod";
import { auth } from "@/app/(auth)/auth";
import { keyFormat, signedReadUrl } from "@/lib/ai/attachments";
import { blobPath, fileUrl } from "@/lib/attachments";
import { getChatById, getMessagesByChatId } from "@/lib/db/queries";
import { convertToUIMessages } from "@/lib/utils";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ chatId: string; key: string }> }
) {
  const session = await auth();
  if (!session?.user.id) {
    return new Response(null, { status: 401 });
  }
  const { chatId, key } = await params;
  if (!z.uuid().safeParse(chatId).success || !keyFormat(key)) {
    return new Response(null, { status: 404 });
  }

  const chat = await getChatById({ id: chatId });
  // An owner can preview before sending. Shared viewers may only access
  // files that actually appear in the saved conversation.
  if (chat && chat.userId !== session.user.id) {
    if (chat.visibility !== "public") {
      return new Response(null, { status: 403 });
    }
    const messages = convertToUIMessages(
      await getMessagesByChatId({ id: chatId })
    );
    if (
      !messages.some(
        (m) =>
          m.role === "user" &&
          m.parts.some(
            (p) => p.type === "file" && p.url === fileUrl(chatId, key)
          )
      )
    ) {
      return new Response(null, { status: 404 });
    }
  }
  const path = blobPath(chat?.userId ?? session.user.id, chatId, key);
  try {
    return new Response(null, {
      headers: {
        "Cache-Control": "private, no-store",
        Location: await signedReadUrl(path),
      },
      status: 307,
    });
  } catch {
    return new Response(null, { status: 503 });
  }
}
