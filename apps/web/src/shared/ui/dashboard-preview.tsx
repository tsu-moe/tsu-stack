import { Card, CardContent } from "@tsu-stack/ui/components/card";
import { cn } from "@tsu-stack/ui/lib/utils";

import dark640 from "@/shared/assets/dashboard-preview/dark-640.webp";
import dark1280 from "@/shared/assets/dashboard-preview/dark-1280.webp";
import dark from "@/shared/assets/dashboard-preview/dark.webp";
import light640 from "@/shared/assets/dashboard-preview/light-640.webp";
import light1280 from "@/shared/assets/dashboard-preview/light-1280.webp";
import light from "@/shared/assets/dashboard-preview/light.webp";

import { Image } from "./image";

export function DashboardPreview({
  alt,
  className,
  priority = false,
  sizes
}: {
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Card variant="inset" className={cn("border-none bg-background/15 p-2 shadow-xl dark:bg-white/8", className)}>
      <CardContent className="aspect-video overflow-hidden p-0">
        <Image
          alt={alt}
          className="block size-full dark:hidden"
          decoding="async"
          height={1080}
          loading="lazy"
          sizes={sizes}
          src={light}
          srcSet={`${light640} 640w, ${light1280} 1280w, ${light} 1920w`}
          width={1920}
        />
        <Image
          alt={alt}
          className="hidden size-full dark:block"
          fetchPriority={priority ? "high" : undefined}
          height={1080}
          loading={priority ? "eager" : "lazy"}
          sizes={sizes}
          src={dark}
          srcSet={`${dark640} 640w, ${dark1280} 1280w, ${dark} 1920w`}
          width={1920}
        />
      </CardContent>
    </Card>
  );
}
