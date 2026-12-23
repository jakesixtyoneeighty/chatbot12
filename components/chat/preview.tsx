"use client";

import { useRef } from "react";
import { Greeting } from "./greeting";
import { MotionControl, useStudioMotion } from "./studio-footer";
import { VibeBurst } from "./vibe-burst";
import { useStudioFX } from "./vibe-fx";

export function Preview() {
  const { paused, toggleMotion } = useStudioMotion();
  const previewRef = useRef<HTMLDivElement>(null);
  useStudioFX(previewRef, paused);

  return (
    <div className="auth-preview" data-paused={paused} ref={previewRef}>
      <Greeting paused={paused} />
      <MotionControl onToggle={toggleMotion} paused={paused} />
      <VibeBurst paused={paused} />
    </div>
  );
}
