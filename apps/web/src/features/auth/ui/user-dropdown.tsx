"use client";

import { UserIcon, SettingsIcon, LogOutIcon } from "lucide-react";

import { type AuthQueryResult } from "@tsu-stack/auth/tanstack-start";
import { m } from "@tsu-stack/i18n/messages";
import { Avatar, AvatarFallback, AvatarImage } from "@tsu-stack/ui/components/avatar";
import { Button } from "@tsu-stack/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@tsu-stack/ui/components/dropdown-menu";

import { useSignOutMutation } from "@/features/auth/api/sign-out.mutation";

export function UserDropdown({
  user,
  trigger = "avatar",
  onSignOut
}: {
  user: NonNullable<AuthQueryResult>;
  trigger?: "avatar" | "profile";
  onSignOut?: () => void;
}) {
  const signOut = useSignOutMutation(onSignOut);
  const showProfile = trigger === "profile";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={showProfile ? undefined : m.user_dropdown__open_menu()}
        render={
          <Button
            type="button"
            size={showProfile ? "default" : "icon-sm"}
            radius={showProfile ? "default" : "full"}
            variant="ghost"
            className={
              showProfile ? "-mx-2 h-12 w-[calc(100%_+_--spacing(4))] justify-start px-2 text-start" : undefined
            }
          />
        }
      >
        {showProfile ? <AccountIdentity user={user} avatarClassName="size-9" /> : <AccountAvatar user={user} />}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={showProfile ? "top" : "bottom"}
        align={showProfile ? "center" : "end"}
        className={showProfile ? "max-h-(--available-height) w-(--anchor-width) overflow-y-auto" : "w-60"}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="pointer-events-none block">
            <AccountIdentity user={user} avatarClassName="isolate" />
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem>
            <UserIcon />
            {m.user_dropdown__account()}
          </DropdownMenuItem>
          <DropdownMenuItem>
            <SettingsIcon />
            {m.dashboard_nav__settings()}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem variant="destructive" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
            <LogOutIcon />
            {m.user_dropdown__logout()}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountIdentity({ user, avatarClassName }: { user: NonNullable<AuthQueryResult>; avatarClassName: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <AccountAvatar user={user} className={avatarClassName} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-medium text-foreground">{user.name}</span>
        <span className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
      </span>
    </span>
  );
}

function AccountAvatar({ user, className }: { user: NonNullable<AuthQueryResult>; className?: string }) {
  const initial = (user.name.trim().at(0) ?? user.email.at(0))?.toUpperCase();

  return (
    <Avatar aria-hidden="true" className={className}>
      {user.image && <AvatarImage src={user.image} alt="" />}
      <AvatarFallback>{initial}</AvatarFallback>
    </Avatar>
  );
}
