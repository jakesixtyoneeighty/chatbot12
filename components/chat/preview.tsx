"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import { Greeting } from "./greeting";
import { MotionControl, useStudioMotion } from "./studio-footer";
import { PromptStarters } from "./suggested-actions";
import { VibeBurst } from "./vibe-burst";
import { useStudioFX } from "./vibe-fx";

export function Preview() {
  const router = useRouter();
  const { paused, toggleMotion } = useStudioMotion();
  const previewRef = useRef<HTMLDivElement>(null);
  useStudioFX(previewRef, paused);

  const handleAction = useCallback(
    (query: string) => {
      router.push(`/?query=${encodeURIComponent(query)}`);
    },
    [router]
  );

  return (
    <div className="auth-preview" data-paused={paused} ref={previewRef}>
      <Greeting paused={paused} />
      <PromptStarters onSelect={handleAction} />
      <Link
        className="text-sm text-muted-foreground hover:text-foreground"
        href="/"
      >
        Walk straight in →
      </Link>
      <MotionControl onToggle={toggleMotion} paused={paused} />
      <VibeBurst paused={paused} />
    </div>
  );
}
