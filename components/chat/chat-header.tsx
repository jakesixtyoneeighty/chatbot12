"use client";

import { LockKeyhole, Moon, Plus, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { memo, useCallback } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Wordmark } from "./mojo";
import { MotionControl } from "./studio-footer";
import { VisibilitySelector, type VisibilityType } from "./visibility-selector";

function PureChatHeader({
  chatId,
  selectedVisibilityType,
  isReadonly,
  paused,
  onToggleMotion,
  showMotionControl = false,
}: {
  chatId: string;
  selectedVisibilityType: VisibilityType;
  isReadonly: boolean;
  paused?: boolean;
  onToggleMotion?: () => void;
  showMotionControl?: boolean;
}) {
  const isNew = usePathname() === "/";
  const { resolvedTheme, setTheme } = useTheme();
  const toggleTheme = useCallback(() => {
    setTheme(resolvedTheme === "light" ? "dark" : "light");
  }, [resolvedTheme, setTheme]);

  return (
    <header className="studio-header">
      <SidebarTrigger className="studio-icon" />
      <span className="header-rule" />
      <Link aria-label="Mojo’s Vibe House home" href="/">
        <Wordmark />
      </Link>
      <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
        {!isReadonly &&
          (isNew ? (
            <span
              className="private-label"
              title="Fresh sessions start Backstage (private)"
            >
              <LockKeyhole size={14} /> Backstage
            </span>
          ) : (
            <VisibilitySelector
              chatId={chatId}
              selectedVisibilityType={selectedVisibilityType}
            />
          ))}
        {showMotionControl &&
        onToggleMotion !== undefined &&
        paused !== undefined ? (
          <MotionControl
            className="header-motion"
            onToggle={onToggleMotion}
            paused={paused}
          />
        ) : null}
        <button
          aria-label="Flip the lights"
          className="studio-icon theme-button"
          onClick={toggleTheme}
          title="Flip the lights"
          type="button"
        >
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
        </button>
        <Link className="new-chat" href="/">
          <Plus aria-hidden="true" size={18} />
          <span>New vibe</span>
        </Link>
      </div>
    </header>
  );
}

export const ChatHeader = memo(PureChatHeader);
