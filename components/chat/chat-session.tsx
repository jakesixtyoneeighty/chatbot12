"use client";

import { useSession } from "next-auth/react";
import { useEffect } from "react";

// A persistent workspace can outlive its session when another tab signs out.
export function ChatSession({
  children,
  userId,
}: {
  children: React.ReactNode;
  userId: string;
}) {
  const { data, status } = useSession();
  const changed = status !== "loading" && data?.user.id !== userId;

  useEffect(() => {
    if (changed) {
      window.location.reload();
    }
  }, [changed]);

  return changed ? null : children;
}
