import { auth } from "@/app/(auth)/auth";
import { getUserProfile, saveUserProfile } from "@/lib/db/queries";
import { ChatbotError } from "@/lib/errors";
import { profileSchema } from "@/lib/profile";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return new ChatbotError("unauthorized:auth").toResponse();
  }

  try {
    const profile = await getUserProfile(session.user.id);
    return Response.json(profile, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return new ChatbotError("offline:api").toResponse();
  }
}

export async function PUT(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return new ChatbotError("unauthorized:auth").toResponse();
  }

  const profile = profileSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!profile.success) {
    return new ChatbotError("bad_request:api").toResponse();
  }

  try {
    await saveUserProfile(session.user.id, profile.data);
    return new Response(null, { status: 204 });
  } catch {
    return new ChatbotError("offline:api").toResponse();
  }
}
