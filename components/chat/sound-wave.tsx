"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { MojoMood } from "./mojo";
import { WAVE_PULSE_EVENT, type WavePulseDetail } from "./vibe-fx";

type Variant = "stage" | "dock";

const NORMAL_STOPS = [
  [0, "#ff426a"],
  [0.09, "#ff8356"],
  [0.2, "#ff278c"],
  [0.33, "#d23cff"],
  [0.5, "#7d4cff"],
  [0.66, "#9251ff"],
  [0.8, "#4d6aff"],
  [0.94, "#1ccaff"],
  [1, "#7c6bff"],
] as const;

const ERROR_STOPS = [
  [0, "#ff2e63"],
  [0.2, "#ff5b6e"],
  [0.4, "#ff2a85"],
  [0.6, "#d23cff"],
  [0.8, "#ff4b96"],
  [1, "#ff2e63"],
] as const;

const LEVELS: Record<
  MojoMood,
  { stage: [number, number]; dock: [number, number] }
> = {
  error: { dock: [0.65, 1.7], stage: [0.9, 1.7] },
  idle: { dock: [0.38, 0.72], stage: [1, 1] },
  streaming: { dock: [1.05, 1.95], stage: [1.15, 1.95] },
  thinking: { dock: [0.72, 1.45], stage: [0.95, 1.45] },
  typing: { dock: [0.58, 1.25], stage: [0.92, 1.25] },
};

type WaveShape = {
  ampScale: number;
  lineCount: number;
  maxFlecks: number;
  isError: boolean;
};

// Curves converge at the headphones. The separate lines fan out, cross,
// then fold back together as the phase moves along each side of the stage.
function drawWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  { ampScale, lineCount, maxFlecks, isError }: WaveShape
) {
  const mid = width / 2;
  const center = height / 2;
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  for (const [offset, color] of isError ? ERROR_STOPS : NORMAL_STOPS) {
    gradient.addColorStop(offset, color);
  }
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = gradient;
  ctx.fillStyle = gradient;
  ctx.globalCompositeOperation = "lighter";
  for (const side of [-1, 1]) {
    const phase = time * 0.55 + side;
    for (let line = 0; line <= lineCount; line += 1) {
      const depth = line / lineCount;
      ctx.beginPath();
      ctx.moveTo(mid, center);
      for (let i = 1; i <= 120; i += 1) {
        const u = i / 120;
        const amp = Math.sin(u * 1.95) * height * ampScale;
        const theta = 9 * u + phase * 0.7 + 2.7 * depth;
        const y =
          center +
          amp *
            (0.16 * Math.sin(theta) +
              0.09 * Math.sin(u * 13 - phase + depth * 4) +
              0.26 * (depth - 0.5) * Math.cos(u * 6 + phase));
        ctx.lineTo(mid + side * u * mid, y);
      }
      ctx.globalAlpha = 0.18 + 0.42 * (1 - depth) ** 5;
      ctx.lineWidth = line % 14 === 0 ? 1.65 : 0.8;
      ctx.stroke();
    }
  }
  // A deterministic scatter keeps the flecks in place between repaints.
  for (let i = 1; i < Math.min(maxFlecks, width); i += 1) {
    const x = ((i * 0.618_034) % 1) * width;
    const y = center + Math.sin(i ** 2) * center * ((i * 0.371) % 1);
    const pulse = Math.sin(time * 1.6 + i);
    ctx.globalAlpha =
      (0.55 + pulse * 0.4) * (1 - Math.abs(y - center) / center);
    ctx.beginPath();
    ctx.arc(x, y + 7 * pulse, i % 11 === 0 ? 1.65 : 0.75, 0, 2 * Math.PI);
    ctx.fill();
  }
}

export function SoundWave({
  paused,
  variant = "stage",
  activity = "idle",
}: {
  paused: boolean;
  variant?: Variant;
  activity?: MojoMood;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
  const energy = useRef(0);
  const activityRef = useRef<MojoMood>(activity);

  useEffect(() => {
    activityRef.current = activity;
  }, [activity]);

  useEffect(() => {
    const onPulse = (event: Event) => {
      const { intensity } = (event as CustomEvent<WavePulseDetail>).detail;
      energy.current = Math.min(1.6, energy.current + intensity);
    };
    window.addEventListener(WAVE_PULSE_EVENT, onPulse);
    return () => window.removeEventListener(WAVE_PULSE_EVENT, onPulse);
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!(canvas && ctx)) {
      return;
    }

    let frame = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    const isDock = variant === "dock";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const shape = (): { speed: number; wave: WaveShape } => {
      const mood = activityRef.current;
      const [base, speed] = LEVELS[mood][variant];
      return {
        speed,
        wave: {
          ampScale: base + energy.current * (isDock ? 0.65 : 0.32),
          isError: mood === "error",
          lineCount: isDock ? 28 : 56,
          maxFlecks: isDock ? 260 : 950,
        },
      };
    };

    const tick = (now: number) => {
      if (now - last >= 1000 / 30) {
        const { speed, wave } = shape();
        time.current += (Math.min(now - last, 60) / 1000) * speed;
        energy.current *= 0.91;
        last = now;
        drawWave(ctx, width, height, time.current, wave);
      }
      frame = requestAnimationFrame(tick);
    };
    const syncMotion = () => {
      cancelAnimationFrame(frame);
      if (width && height && !(reduced.matches || document.hidden || paused)) {
        frame = requestAnimationFrame(tick);
      }
    };
    const resize = new ResizeObserver(([entry]) => {
      ({ width, height } = entry.contentRect);
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = width * scale;
      canvas.height = height * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawWave(ctx, width, height, time.current, shape().wave);
      syncMotion();
    });
    resize.observe(canvas);
    reduced.addEventListener("change", syncMotion);
    document.addEventListener("visibilitychange", syncMotion);
    syncMotion();
    return () => {
      resize.disconnect();
      reduced.removeEventListener("change", syncMotion);
      document.removeEventListener("visibilitychange", syncMotion);
      cancelAnimationFrame(frame);
    };
  }, [paused, variant]);

  return (
    <canvas
      className={cn("sound-wave", variant === "dock" && "sound-wave-dock")}
      ref={ref}
    />
  );
}
