"use client";

import { useLocation } from "@tanstack/react-router";
import { Hydrate } from "@tanstack/react-start";
import { condition } from "@tanstack/react-start/hydration";
import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { m } from "@tsu-stack/i18n/messages";
import { Link } from "@tsu-stack/i18n/tanstack-start/components/link";
import { Button } from "@tsu-stack/ui/components/button";
import { cn } from "@tsu-stack/ui/lib/utils";

import { Logo } from "@/shared/ui/logo";
import { ThemeSwitcher } from "@/shared/ui/theme-switcher";

import { useNavbarUserQuery } from "@/widgets/site-layout/api/navbar-user.query";
import { desktopNavMediaQuery } from "@/widgets/site-layout/config/nav-links.config";

import { appConfig } from "@/config/app.config";

import { DesktopNav } from "./desktop-nav";
import { HomeNavigationLink } from "./home-navigation-link";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { NavbarUserDropdown, preloadNavbarUserDropdown } from "./navbar-user-dropdown";

function subscribeDesktopNav(onChange: () => void) {
  const mediaQuery = window.matchMedia(desktopNavMediaQuery);
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
}

function matchesDesktopNav() {
  return typeof window !== "undefined" && window.matchMedia(desktopNavMediaQuery).matches;
}

export function Navbar() {
  const topMarkerRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const { data: user, isPending: isUserPending } = useNavbarUserQuery();
  const pathname = useLocation({ select: (location) => location.pathname });
  const isDesktop = useSyncExternalStore(subscribeDesktopNav, matchesDesktopNav, () => false);
  const desktopHydration = condition(isDesktop || matchesDesktopNav());

  useEffect(() => {
    if (user) preloadNavbarUserDropdown();
  }, [user]);

  useEffect(() => {
    const marker = topMarkerRef.current;
    if (!marker || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.rootBounds) setScrolled(entry.boundingClientRect.top < entry.rootBounds.top);
      },
      { threshold: 1 }
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={topMarkerRef} aria-hidden="true" className="pointer-events-none absolute start-0 top-0 size-px" />
      <header
        className={cn(
          "sticky top-0 z-50 border-b border-transparent bg-background motion-safe:transition-[border-color,box-shadow] lg:bg-background/85 lg:backdrop-blur-xl",
          scrolled && "border-border/70"
        )}
      >
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-5 sm:px-8 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <HomeNavigationLink
            href="/"
            className="inline-flex shrink-0 justify-self-start rounded-sm transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-ring"
            aria-label={m.navbar__home({ siteName: appConfig.site.shortName })}
          >
            <Logo className="h-5 text-base" />
          </HomeNavigationLink>
          <div className="hidden lg:block">
            <Hydrate when={desktopHydration} split={false}>
              <DesktopNav />
            </Hydrate>
          </div>
          <div className="-me-2 flex items-center justify-end gap-1.5">
            <LocaleSwitcher />
            <ThemeSwitcher size="icon-sm" radius="full" />
            {user
              ? isDesktop && (
                  <div className="hidden lg:flex">
                    <Suspense fallback={<span aria-hidden="true" className="size-8 shrink-0" />}>
                      <NavbarUserDropdown user={user} />
                    </Suspense>
                  </div>
                )
              : !isUserPending && (
                  <Button
                    className="hidden lg:inline-flex"
                    size="sm"
                    radius="full"
                    nativeLink
                    render={<Link to="/sign-in" preload="intent" />}
                  >
                    {m.navbar__get_started()}
                  </Button>
                )}
            <MobileNav key={pathname} user={user} isUserPending={isUserPending} />
          </div>
        </div>
      </header>
    </>
  );
}
