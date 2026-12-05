"use client";

import { Suspense, useCallback, useEffect, useId, useRef, useState } from "react";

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
import { NavbarUserDropdown } from "./navbar-user-dropdown";

const accountPlaceholder = <span aria-hidden="true" className="block h-12" />;

export function MobileNav({ user, isUserPending }: { user: AuthQueryResult | undefined; isUserPending: boolean }) {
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
                        className="rounded-md py-2 pe-0.5 text-lg text-muted-foreground hover:no-underline"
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
              <div className="mx-auto w-full max-w-6xl px-5 pt-3 pb-[max(--spacing(5),env(safe-area-inset-bottom,0px))] sm:px-8 sm:pb-[max(--spacing(8),env(safe-area-inset-bottom,0px))]">
                {user ? (
                  <Suspense fallback={accountPlaceholder}>
                    <NavbarUserDropdown user={user} trigger="profile" onSignOut={closeAndFocusTrigger} />
                  </Suspense>
                ) : isUserPending ? (
                  accountPlaceholder
                ) : (
                  <Button
                    className="h-12 w-full text-lg"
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
  const dashOffset = open ? -26 : 0;

  return (
    <svg
      aria-hidden="true"
      className={cn(
        "size-3.5 overflow-visible motion-safe:transition-transform motion-safe:duration-400",
        open && "rotate-45"
      )}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-400"
        d="M20 5H4a2.5 3.5 0 0 0 0 7h8V3.5"
        pathLength={42}
        strokeDasharray="16 42"
        strokeDashoffset={dashOffset}
      />
      <path d="M20 12H4" />
      <path
        className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-400"
        d="M4 19h16a2.5 3.5 0 0 0 0-7h-8v8.5"
        pathLength={42}
        strokeDasharray="16 42"
        strokeDashoffset={dashOffset}
      />
    </svg>
  );
}
