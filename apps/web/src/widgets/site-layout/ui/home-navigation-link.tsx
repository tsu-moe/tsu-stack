import { Link } from "@tsu-stack/i18n/tanstack-start/components/link";
import { useLocation } from "@tsu-stack/i18n/tanstack-start/hooks/use-location.hook";

export function HomeNavigationLink({ children, href, ...props }: React.ComponentProps<"a"> & { href: string }) {
  if (href === "/" || href.startsWith("#")) {
    return (
      <HomeRouteLink {...props} hash={href === "/" ? undefined : href.slice(1)}>
        {children}
      </HomeRouteLink>
    );
  }

  return (
    <a {...props} href={href}>
      {children}
    </a>
  );
}

function HomeRouteLink({ hash, ...props }: Omit<React.ComponentProps<"a">, "href"> & { hash?: string }) {
  const isHome = useLocation({ select: (location) => location.pathname === "/" });

  return (
    <Link
      {...props}
      to="/"
      hash={hash}
      preload={isHome ? false : "intent"}
      activeOptions={hash === undefined ? undefined : { exact: true, includeHash: true }}
    />
  );
}
