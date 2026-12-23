import { auth } from "@/app/(auth)/auth";
import { ChatbotError } from "@/lib/errors";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return new ChatbotError("unauthorized:chat").toResponse();
  }

  return new Response(null, { status: 204 });
}
