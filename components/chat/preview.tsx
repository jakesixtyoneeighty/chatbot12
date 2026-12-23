"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { Greeting } from "./greeting";
import { MotionControl, useStudioMotion } from "./studio-footer";
import { PromptStarters } from "./suggested-actions";

export function Preview() {
  const router = useRouter();
  const { paused, toggleMotion } = useStudioMotion();
  const handleAction = useCallback(
    (query: string) => {
      router.push(`/?query=${encodeURIComponent(query)}`);
    },
    [router]
  );

  return (
    <div className="auth-preview" data-paused={paused}>
      <Greeting paused={paused} />
      <PromptStarters onSelect={handleAction} />
      <Link
        className="text-sm text-muted-foreground hover:text-foreground"
        href="/"
      >
        Walk straight in →
      </Link>
      <MotionControl onToggle={toggleMotion} paused={paused} />
    </div>
  );
}
