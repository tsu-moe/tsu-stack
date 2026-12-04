import { lazy } from "react";

async function loadUserDropdown() {
  const { UserDropdown } = await import("@/features/auth");
  return { default: UserDropdown };
}

export const NavbarUserDropdown = lazy(loadUserDropdown);

export function preloadNavbarUserDropdown() {
  void loadUserDropdown().catch(() => undefined);
}
