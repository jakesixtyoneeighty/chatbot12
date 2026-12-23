"use client";

import { LockKeyhole, Moon, Plus, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { memo, useCallback } from "react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Wordmark } from "./mojo";
import { VisibilitySelector, type VisibilityType } from "./visibility-selector";

function PureChatHeader({
  chatId,
  selectedVisibilityType,
  isReadonly,
}: {
  chatId: string;
  selectedVisibilityType: VisibilityType;
  isReadonly: boolean;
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
      <Link aria-label="Mojo home" href="/">
        <Wordmark />
      </Link>
      <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
        {!isReadonly &&
          (isNew ? (
            <span className="private-label" title="New chats start private">
              <LockKeyhole size={14} /> Private
            </span>
          ) : (
            <VisibilitySelector
              chatId={chatId}
              selectedVisibilityType={selectedVisibilityType}
            />
          ))}
        <button
          aria-label="Toggle color theme"
          className="studio-icon theme-button"
          onClick={toggleTheme}
          title="Toggle color theme"
          type="button"
        >
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
        </button>
        <Link className="new-chat" href="/">
          <Plus aria-hidden="true" size={18} />
          <span>New chat</span>
        </Link>
      </div>
    </header>
  );
}

export const ChatHeader = memo(PureChatHeader);
