import { CornerDownLeft, Pause, Play } from "lucide-react";
import { useCallback } from "react";
import { useLocalStorage } from "usehooks-ts";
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

export function MotionControl({ paused, onToggle }: MotionProps) {
  return (
    <button
      aria-label={paused ? "Resume animations" : "Pause animations"}
      className="motion-control"
      onClick={onToggle}
      title={paused ? "Resume animations" : "Pause animations"}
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
          Send
        </span>
        <span>
          <kbd>Shift</kbd>
          <kbd>
            <CornerDownLeft size={12} />
          </kbd>{" "}
          New line
        </span>
        <span>
          <kbd>/</kbd> Commands
        </span>
      </div>
      <MotionControl onToggle={onToggle} paused={paused} />
    </footer>
  );
}
