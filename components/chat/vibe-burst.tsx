"use client";

import { useEffect, useRef } from "react";
import { type BurstDetail, type BurstKind, VIBE_BURST_EVENT } from "./vibe-fx";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  streak: number;
};

type Ring = {
  x: number;
  y: number;
  from: number;
  to: number;
  color: string;
  life: number;
  maxLife: number;
};

const PALETTES: Record<
  BurstKind,
  {
    colors: string[];
    sparks: number;
    ring: [number, number];
    ringColor: string;
  }
> = {
  cosign: {
    colors: ["#ffd166", "#ff5ca8", "#5ce1ff", "#d48cff", "#ffffff"],
    ring: [8, 58],
    ringColor: "#ffb36b",
    sparks: 20,
  },
  send: {
    colors: ["#ff5ca8", "#b46cff", "#45e3ff", "#ff936b", "#ffffff"],
    ring: [10, 82],
    ringColor: "#b46cff",
    sparks: 24,
  },
  starter: {
    colors: ["#ffac3c", "#ff5095", "#b074ff", "#31ccfa", "#ffffff"],
    ring: [10, 66],
    ringColor: "#ff5095",
    sparks: 18,
  },
};

export function VibeBurst({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!(canvas && ctx)) {
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let sparks: Spark[] = [];
    let rings: Ring[] = [];
    let frame = 0;
    let last = 0;

    const clear = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      sparks = [];
      rings = [];
      clear();
    };

    const resize = () => {
      const scale = Math.min(window.devicePixelRatio, 2);
      canvas.width = window.innerWidth * scale;
      canvas.height = window.innerHeight * scale;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };

    const tick = (now: number) => {
      const step = Math.min((now - last) / 16.67, 2.5);
      last = now;
      clear();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      const aliveSparks: Spark[] = [];
      for (const spark of sparks) {
        spark.life += step;
        if (spark.life >= spark.maxLife) {
          continue;
        }
        spark.vx *= 0.93 ** step;
        spark.vy = spark.vy * 0.93 ** step + 0.08 * step;
        spark.x += spark.vx * step;
        spark.y += spark.vy * step;
        const fade = 1 - spark.life / spark.maxLife;
        ctx.globalAlpha = fade;
        ctx.strokeStyle = spark.color;
        ctx.fillStyle = spark.color;
        ctx.lineWidth = spark.size * 0.7;
        ctx.beginPath();
        ctx.moveTo(
          spark.x - spark.vx * spark.streak,
          spark.y - spark.vy * spark.streak
        );
        ctx.lineTo(spark.x, spark.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(
          spark.x,
          spark.y,
          spark.size * 0.55 * fade + 0.4,
          0,
          Math.PI * 2
        );
        ctx.fill();
        aliveSparks.push(spark);
      }
      sparks = aliveSparks;

      const aliveRings: Ring[] = [];
      for (const ring of rings) {
        ring.life += step;
        if (ring.life >= ring.maxLife) {
          continue;
        }
        const progress = ring.life / ring.maxLife;
        const eased = 1 - (1 - progress) ** 3;
        ctx.globalAlpha = (1 - progress) * 0.85;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 3 * (1 - progress) + 0.6;
        ctx.beginPath();
        ctx.arc(
          ring.x,
          ring.y,
          ring.from + (ring.to - ring.from) * eased,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        aliveRings.push(ring);
      }
      rings = aliveRings;

      ctx.globalAlpha = 1;
      if (sparks.length === 0 && rings.length === 0) {
        frame = 0;
        clear();
        return;
      }
      frame = requestAnimationFrame(tick);
    };

    const onBurst = (event: Event) => {
      if (paused || reduced.matches || document.hidden) {
        return;
      }
      const { x, y, kind } = (event as CustomEvent<BurstDetail>).detail;
      const palette = PALETTES[kind];

      for (let i = 0; i < palette.sparks; i += 1) {
        const angle = (Math.PI * 2 * i) / palette.sparks + Math.random() * 0.5;
        const speed = 2.4 + Math.random() * 5.2;
        sparks.push({
          color: palette.colors[i % palette.colors.length],
          life: 0,
          maxLife: 28 + Math.random() * 20,
          size: 1.8 + Math.random() * 2.6,
          streak: 1.4 + Math.random() * 2.2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1,
          x,
          y,
        });
      }
      rings.push({
        color: palette.ringColor,
        from: palette.ring[0],
        life: 0,
        maxLife: 26,
        to: palette.ring[1],
        x,
        y,
      });

      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener(VIBE_BURST_EVENT, onBurst);
    document.addEventListener("visibilitychange", stop);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener(VIBE_BURST_EVENT, onBurst);
      document.removeEventListener("visibilitychange", stop);
      stop();
    };
  }, [paused]);

  return <canvas className="vibe-burst-canvas" ref={ref} />;
}
