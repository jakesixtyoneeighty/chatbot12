"use client";

import { type RefObject, useEffect } from "react";

export type BurstKind = "send" | "cosign" | "starter";
export type BurstDetail = { x: number; y: number; kind: BurstKind };
export type WavePulseDetail = { intensity: number };

export const VIBE_BURST_EVENT = "mojo:burst";
export const WAVE_PULSE_EVENT = "mojo:wave-pulse";

function emit<T>(name: string, detail: T) {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new CustomEvent<T>(name, { detail }));
}

export function triggerVibeBurst(
  x: number,
  y: number,
  kind: BurstKind = "send"
) {
  emit<BurstDetail>(VIBE_BURST_EVENT, { kind, x, y });
}

export function triggerVibeBurstFromElement(
  element: Element | null | undefined,
  kind: BurstKind = "send"
) {
  if (!element) {
    return;
  }
  const rect = element.getBoundingClientRect();
  triggerVibeBurst(
    rect.left + rect.width / 2,
    rect.top + rect.height / 2,
    kind
  );
}

export function emitWavePulse(intensity = 0.5) {
  emit<WavePulseDetail>(WAVE_PULSE_EVENT, { intensity });
}

const clamp = (value: number) => Math.max(-1, Math.min(1, value));

/**
 * Tracks the pointer inside a studio container. Writes `--mojo-look-x/y`
 * (-1..1) on the container so Mojo's eyes can follow the cursor, and
 * `--mx/--my` plus `data-holo` on the hovered `.holo-surface` so foil
 * highlights follow the pointer. All work happens outside React renders.
 */
export function useStudioFX(
  containerRef: RefObject<HTMLElement | null>,
  paused: boolean
) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let pending: PointerEvent | null = null;
    let activeHolo: HTMLElement | null = null;

    const clearHolo = () => {
      activeHolo?.removeAttribute("data-holo");
      activeHolo = null;
    };

    const reset = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      pending = null;
      container.style.setProperty("--mojo-look-x", "0");
      container.style.setProperty("--mojo-look-y", "0");
      clearHolo();
    };

    const apply = () => {
      frame = 0;
      const event = pending;
      pending = null;
      if (!event) {
        return;
      }

      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const lookX = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1);
        const lookY = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1);
        container.style.setProperty("--mojo-look-x", lookX.toFixed(3));
        container.style.setProperty("--mojo-look-y", lookY.toFixed(3));
      }

      const holo =
        (event.target as Element | null)?.closest<HTMLElement>(
          ".holo-surface"
        ) ?? null;
      if (holo !== activeHolo) {
        clearHolo();
        activeHolo = holo;
      }
      if (holo) {
        const holoRect = holo.getBoundingClientRect();
        holo.style.setProperty("--mx", `${event.clientX - holoRect.left}px`);
        holo.style.setProperty("--my", `${event.clientY - holoRect.top}px`);
        holo.dataset.holo = "true";
      }
    };

    const onMove = (event: PointerEvent) => {
      if (paused || reduced.matches) {
        return;
      }
      pending = event;
      if (!frame) {
        frame = requestAnimationFrame(apply);
      }
    };

    const onMotionChange = () => {
      if (reduced.matches) {
        reset();
      }
    };

    if (paused || reduced.matches) {
      reset();
    }

    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerleave", reset);
    reduced.addEventListener("change", onMotionChange);

    return () => {
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", reset);
      reduced.removeEventListener("change", onMotionChange);
      reset();
    };
  }, [containerRef, paused]);
}
