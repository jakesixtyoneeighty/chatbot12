import type { NextAuthConfig } from "next-auth";
import type { JWT } from "next-auth/jwt";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

// Legacy guests have signed cookies and generated usernames, not email addresses.
export function isRegisteredToken(token: JWT | null) {
  return Boolean(
    token?.type === "regular" && token.id && token.email?.includes("@")
  );
}

export const authConfig = {
  basePath: "/api/auth",
  callbacks: {},
  pages: {
    newUser: `${base}/`,
    signIn: `${base}/login`,
  },
  providers: [],
  trustHost: true,
} satisfies NextAuthConfig;
