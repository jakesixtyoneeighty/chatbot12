"use client";

import { useEffect, useRef } from "react";

// Curves converge at the headphones. The separate lines fan out, cross,
// then fold back together as the phase moves along each side of the stage.
function drawWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number
) {
  const mid = width / 2;
  const center = height / 2;
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  for (const [offset, color] of [
    [0, "#ff426a"],
    [0.09, "#ff8356"],
    [0.2, "#ff278c"],
    [0.33, "#d23cff"],
    [0.5, "#7d4cff"],
    [0.66, "#9251ff"],
    [0.8, "#4d6aff"],
    [0.94, "#1ccaff"],
    [1, "#7c6bff"],
  ] as const) {
    gradient.addColorStop(offset, color);
  }
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = gradient;
  ctx.fillStyle = gradient;
  ctx.globalCompositeOperation = "lighter";
  for (const side of [-1, 1]) {
    const phase = time * 0.55 + side;
    for (let line = 0; line <= 56; line += 1) {
      const depth = line / 56;
      ctx.beginPath();
      ctx.moveTo(mid, center);
      for (let i = 1; i <= 120; i += 1) {
        const u = i / 120;
        const amp = Math.sin(u * 1.95) * height;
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
  for (let i = 1; i < Math.min(950, width); i += 1) {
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

export function SoundWave({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const time = useRef(0);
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
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tick = (now: number) => {
      if (now - last >= 1000 / 30) {
        time.current += Math.min(now - last, 60) / 1000;
        last = now;
        drawWave(ctx, width, height, time.current);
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
      ctx.scale(scale, scale);
      drawWave(ctx, width, height, time.current);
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
  }, [paused]);

  return <canvas className="sound-wave" ref={ref} />;
}
