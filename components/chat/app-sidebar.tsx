"use client";

import { Plus, TrashIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "next-auth";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { unstable_serialize } from "swr/infinite";
import {
  getChatHistoryPaginationKey,
  SidebarHistory,
} from "@/components/chat/sidebar-history";
import { SidebarUserNav } from "@/components/chat/sidebar-user-nav";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import { Wordmark } from "./mojo";
import { ProfileDialog } from "./profile-dialog";

export function AppSidebar({ user }: { user: User }) {
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const { mutate } = useSWRConfig();
  const [showDeleteAllDialog, setShowDeleteAllDialog] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const closeMobile = useCallback(() => {
    setOpenMobile(false);
  }, [setOpenMobile]);

  const openProfile = useCallback(() => {
    closeMobile();
    setShowProfile(true);
  }, [closeMobile]);

  const closeProfile = useCallback(() => setShowProfile(false), []);

  const handleNewChat = useCallback(() => {
    setOpenMobile(false);
    router.push("/");
  }, [router, setOpenMobile]);

  const handleShowDeleteAllDialog = useCallback(() => {
    setShowDeleteAllDialog(true);
  }, []);

  const handleDeleteAll = useCallback(() => {
    setShowDeleteAllDialog(false);
    router.replace("/");
    mutate(unstable_serialize(getChatHistoryPaginationKey), [], {
      revalidate: false,
    });

    fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/history`, {
      method: "DELETE",
    });

    toast.success("Vault cleared — all sessions wiped.");
  }, [mutate, router]);

  return (
    <>
      <Sidebar className="studio-sidebar" collapsible="offcanvas">
        <SidebarHeader className="flex-row items-center justify-between p-4">
          <Link className="min-w-0" href="/" onClick={closeMobile}>
            <Wordmark />
          </Link>
          <SidebarTrigger className="studio-icon" />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup className="px-4 pt-0">
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    className="new-chat"
                    onClick={handleNewChat}
                  >
                    <Plus />
                    <span>New vibe</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarHistory />
        </SidebarContent>
        <SidebarFooter className="gap-3 border-t border-sidebar-border p-3">
          <button
            className="flex items-center gap-2 rounded-lg p-2 text-[13px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            onClick={handleShowDeleteAllDialog}
            type="button"
          >
            <TrashIcon className="size-4" />
            Wipe all sessions
          </button>
          <SidebarUserNav onOpenProfile={openProfile} user={user} />
        </SidebarFooter>
      </Sidebar>

      {showProfile ? <ProfileDialog onClose={closeProfile} /> : null}
      <AlertDialog
        onOpenChange={setShowDeleteAllDialog}
        open={showDeleteAllDialog}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Wipe every session?</AlertDialogTitle>
            <AlertDialogDescription>
              No undo button on this one. Every saved session in the vault gets
              cleared out for good.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Never mind</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAll}>
              Wipe it all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
