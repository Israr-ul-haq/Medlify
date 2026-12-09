"use client";

import { ChevronDown, ChevronsUpDown, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { signOut } from "@/features/auth/actions";
import { cn } from "@/lib/utils";
import type { AccountProfile } from "./queries";
import type { ColorMode } from "@/lib/color-mode";

const sidebarBreakpoint = "(min-width: 64rem)";

function subscribeToSidebarBreakpoint(onChange: () => void) {
  const media = window.matchMedia(sidebarBreakpoint);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function AccountMenu({ profile, current, role = "Super Admin", mode, placement = "header" }: {
  profile: AccountProfile;
  current: boolean;
  role?: string;
  mode?: ColorMode;
  placement?: "header" | "sidebar";
}) {
  const sidebar = placement === "sidebar";
  const wideScreen = useSyncExternalStore(
    subscribeToSidebarBreakpoint,
    () => window.matchMedia(sidebarBreakpoint).matches,
    () => false,
  );
  const [open, setOpen] = useState(false);
  const signOutForm = useRef<HTMLFormElement>(null);
  const profileItem = useRef<HTMLAnchorElement>(null);
  const hoverOpened = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const initials = profile.name.trim().split(/\s+/).slice(0, 2).map((word) => word.charAt(0)).join("").toUpperCase();

  function cancelClose() {
    clearTimeout(closeTimer.current);
  }

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  function handleEnter(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    cancelClose();
    if (!open) {
      hoverOpened.current = true;
      setOpen(true);
    }
  }

  function scheduleClose(event: PointerEvent) {
    if (event.pointerType !== "mouse" || !hoverOpened.current) return;
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 220);
  }

  return (
    <DropdownMenu modal={false} open={open} onOpenChange={(next) => {
      cancelClose();
      hoverOpened.current = false;
      setOpen(next);
    }}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          aria-label={sidebar ? `My profile, account menu for ${profile.name}` : `Account menu for ${profile.name}`}
          className={cn(sidebar
            ? "rail-link h-12 w-full min-w-0 justify-start gap-2.5 px-2.5 data-[state=open]:bg-[#2b4150]"
            : "max-w-64 gap-2 px-1.5 sm:px-2.5",
          sidebar && current && "rail-active")}
          onPointerEnter={handleEnter}
          onPointerLeave={scheduleClose}
          onPointerDown={(event) => {
            if (event.button === 0 && event.pointerType === "mouse" && open && hoverOpened.current) {
              event.preventDefault();
              cancelClose();
              hoverOpened.current = false;
            }
          }}
          onKeyDown={(event) => {
            if (open && hoverOpened.current && ["Enter", " ", "ArrowDown"].includes(event.key)) {
              event.preventDefault();
              cancelClose();
              hoverOpened.current = false;
              profileItem.current?.focus();
            }
          }}
        >
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{initials || "?"}</span>
          {sidebar ? (
            <>
              <span className="grid min-w-0 gap-0.5 text-left">
                <span>My profile</span>
                <span className="truncate text-xs font-normal text-[#b4c1d0]">{profile.name}</span>
              </span>
              <ChevronsUpDown className="ml-auto shrink-0" aria-hidden="true" />
            </>
          ) : (
            <>
              <span className="hidden truncate sm:inline">{profile.name}</span>
              <ChevronDown aria-hidden="true" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={sidebar && wideScreen ? "right" : "bottom"}
        align={sidebar && !wideScreen ? "start" : "end"}
        sideOffset={sidebar && wideScreen ? 24 : undefined}
        collisionPadding={8}
        data-color-mode={mode}
        className="w-56 max-w-[calc(100vw-1rem)]"
        onPointerEnter={cancelClose}
        onPointerLeave={scheduleClose}
        onCloseAutoFocus={(event) => { if (hoverOpened.current) event.preventDefault(); }}
      >
        <div className="mb-1 border-b border-border px-2.5 py-2">
          <p className="truncate text-sm font-semibold">{profile.name}</p>
          <p className="text-xs text-muted-foreground">{role}</p>
        </div>
        <DropdownMenuItem asChild>
          <Link ref={profileItem} href="/profile" aria-current={current ? "page" : undefined}><UserRound /> My profile</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => signOutForm.current?.requestSubmit()}><LogOut /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
      <form ref={signOutForm} action={signOut} hidden />
    </DropdownMenu>
  );
}
