"use client";

import { Suspense, lazy, useCallback, useEffect, useId, useRef, useState } from "react";

import { type AuthQueryResult } from "@tsu-stack/auth/tanstack-start";
import { m } from "@tsu-stack/i18n/messages";
import { Link } from "@tsu-stack/i18n/tanstack-start/components/link";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@tsu-stack/ui/components/accordion";
import { Button } from "@tsu-stack/ui/components/button";
import { ScrollArea, ScrollAreaContent } from "@tsu-stack/ui/components/scroll-area";
import { useIsClient } from "@tsu-stack/ui/hooks/use-is-client.hook";
import { cn } from "@tsu-stack/ui/lib/utils";

import { desktopNavMediaQuery, getHomeNavigation } from "@/widgets/site-layout/config/nav-links.config";

import { NavLinkItem } from "./nav-link-item";

const UserDropdown = lazy(async () => {
  const auth = await import("@/features/auth");
  return { default: auth.UserDropdown };
});

export function MobileNav({ user }: { user: AuthQueryResult | undefined }) {
  const isClient = useIsClient();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const { application, foundations, guides, project, setup, releases, directLinks } = getHomeNavigation();
  const sections = [
    { id: "stack", title: m.navbar__stack(), items: [setup, ...application, ...foundations] },
    { id: "resources", title: m.navbar__resources(), items: [...(releases ? [releases] : []), ...guides, ...project] }
  ];
  const close = () => setOpen(false);
  const closeAndFocusTrigger = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia(desktopNavMediaQuery);
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      const target = event.target;
      if (!(target instanceof Node) || (!triggerRef.current?.contains(target) && !menuRef.current?.contains(target))) {
        return;
      }
      event.preventDefault();
      closeAndFocusTrigger();
    };
    desktop.addEventListener("change", closeOnDesktop);
    document.addEventListener("keydown", handleEscape);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [closeAndFocusTrigger, open]);

  return (
    <>
      <Button
        ref={triggerRef}
        aria-controls={menuId}
        aria-expanded={open}
        aria-label={open ? m.home_page__nav_close() : m.navbar__toggle_menu()}
        className="lg:hidden"
        disabled={!isClient}
        size="icon"
        variant="ghost"
        onClick={() => setOpen((value) => !value)}
      >
        <MenuGlyph open={open} />
      </Button>
      <nav
        ref={menuRef}
        id={menuId}
        aria-label={m.home_page__nav_menu()}
        className="fixed inset-x-0 top-14 bottom-0 grid grid-rows-[minmax(0,1fr)_auto] bg-background lg:hidden"
        data-slot="mobile-site-nav"
        hidden={!open}
      >
        {open && (
          <>
            <ScrollArea data-slot="mobile-site-nav-links" scrollShadow="vertical" viewportClassName="scroll-py-10">
              <ScrollAreaContent className="mx-auto max-w-6xl px-5 py-4 sm:px-8" style={{ minWidth: 0 }}>
                <Accordion className="w-full">
                  {sections.map(({ id, title, items }) => (
                    <AccordionItem key={id} value={id} className="border-0">
                      <AccordionTrigger
                        indicatorType="chevron"
                        className="rounded-md py-2 text-lg text-muted-foreground hover:no-underline"
                      >
                        {title}
                      </AccordionTrigger>
                      <AccordionContent className="py-2">
                        <div className="grid gap-1">
                          {items.map(({ href, icon, label }) => (
                            <NavLinkItem
                              key={href}
                              href={href}
                              icon={icon}
                              label={label}
                              onClick={close}
                              className="px-3"
                            />
                          ))}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                {directLinks.map(({ href, label }) => (
                  <NavLinkItem key={href} href={href} label={label} onClick={close} className="py-2 text-lg" />
                ))}
              </ScrollAreaContent>
            </ScrollArea>
            <div>
              <div className="mx-auto w-full max-w-6xl px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
                {user ? (
                  <Suspense fallback={<span aria-hidden="true" className="block h-12" />}>
                    <UserDropdown user={user} trigger="profile" onSignOut={closeAndFocusTrigger} />
                  </Suspense>
                ) : (
                  <Button
                    className="h-12 w-full"
                    nativeLink
                    render={<Link to="/sign-in" preload="intent" onClick={close} />}
                  >
                    {m.navbar__get_started()}
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </nav>
    </>
  );
}

function MenuGlyph({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className="relative size-4">
      <span
        className={cn(
          "absolute start-0 block h-0.5 w-full bg-current motion-safe:transition-all motion-safe:duration-200",
          open ? "top-[0.4rem] rotate-45" : "top-1"
        )}
      />
      <span
        className={cn(
          "absolute start-0 block h-0.5 w-full bg-current motion-safe:transition-all motion-safe:duration-200",
          open ? "top-[0.4rem] -rotate-45" : "top-2.5"
        )}
      />
    </span>
  );
}
