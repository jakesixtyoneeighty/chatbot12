import { CornerDownLeft, Pause, Play } from "lucide-react";
import { useCallback } from "react";
import { useLocalStorage } from "usehooks-ts";
import { cn } from "@/lib/utils";
import { Signal } from "./mojo";

type MotionProps = { paused: boolean; onToggle: () => void };

export function useStudioMotion() {
  const [paused, setPaused] = useLocalStorage("mojo-motion-paused", false, {
    initializeWithValue: false,
  });
  const toggleMotion = useCallback(
    () => setPaused((value) => !value),
    [setPaused]
  );
  return { paused, toggleMotion };
}

export function MotionControl({
  paused,
  onToggle,
  className,
}: MotionProps & { className?: string }) {
  return (
    <button
      aria-label={paused ? "Wake the motion" : "Chill the motion"}
      className={cn("motion-control", className)}
      onClick={onToggle}
      title={paused ? "Wake the motion" : "Chill the motion"}
      type="button"
    >
      <Signal />
      {paused ? <Play size={13} /> : <Pause size={13} />}
    </button>
  );
}

export function StudioFooter({ paused, onToggle }: MotionProps) {
  return (
    <footer className="studio-footer">
      <div className="shortcuts">
        <span>
          <kbd>
            <CornerDownLeft size={12} />
          </kbd>{" "}
          Drop it
        </span>
        <span>
          <kbd>Shift</kbd>
          <kbd>
            <CornerDownLeft size={12} />
          </kbd>{" "}
          Line break
        </span>
        <span>
          <kbd>/</kbd> Deck cmds
        </span>
      </div>
      <MotionControl onToggle={onToggle} paused={paused} />
    </footer>
  );
}
