import { type NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { z } from "zod";
import { isRegisteredToken } from "./app/(auth)/auth.config";
import { ChatbotError } from "./lib/errors";

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (pathname === "/ping") {
    return new Response("pong", { status: 200 });
  }

  if (pathname === "/api/auth" || pathname.startsWith("/api/auth/")) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
    secureCookie: request.nextUrl.protocol === "https:",
  });

  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const authPage = pathname === "/login" || pathname === "/register";

  if (isRegisteredToken(token)) {
    if (authPage) {
      const chatId = z.uuid().safeParse(searchParams.get("chatId"));
      const path = chatId.success ? `/chat/${chatId.data}` : "/";
      return NextResponse.redirect(new URL(`${base}${path}`, request.url));
    }
    return NextResponse.next();
  }

  if (authPage) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return new ChatbotError("unauthorized:auth").toResponse();
  }

  const login = new URL(`${base}/login`, request.url);
  if (pathname.startsWith("/chat/")) {
    const chatId = z.uuid().safeParse(pathname.slice("/chat/".length));
    if (chatId.success) {
      login.searchParams.set("chatId", chatId.data);
    }
  }
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/", "/chat/:path*", "/api/:path*", "/login", "/register", "/ping"],
};
