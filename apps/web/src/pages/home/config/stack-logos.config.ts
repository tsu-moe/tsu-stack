import betterAuthDark from "@/pages/home/assets/carousel-logos/better-auth-wordmark-dark.svg?no-inline";
import betterAuthLight from "@/pages/home/assets/carousel-logos/better-auth-wordmark-light.svg?no-inline";
import docker from "@/pages/home/assets/carousel-logos/docker-icon.svg?no-inline";
import drizzleDark from "@/pages/home/assets/carousel-logos/drizzle-wordmark-dark.svg?no-inline";
import drizzleLight from "@/pages/home/assets/carousel-logos/drizzle-wordmark-light.svg?no-inline";
import hono from "@/pages/home/assets/carousel-logos/hono-icon.svg?no-inline";
import postgresqlDark from "@/pages/home/assets/carousel-logos/postgresql-wordmark-dark.svg?no-inline";
import postgresqlLight from "@/pages/home/assets/carousel-logos/postgresql-wordmark-light.svg?no-inline";
import tailwind from "@/pages/home/assets/carousel-logos/tailwind-css-icon.svg?no-inline";
import tanstackDark from "@/pages/home/assets/carousel-logos/tanstack-wordmark-dark.svg?no-inline";
import tanstackLight from "@/pages/home/assets/carousel-logos/tanstack-wordmark-light.svg?no-inline";
import typescript from "@/pages/home/assets/carousel-logos/typescript-icon.svg?no-inline";
import vitePlusDark from "@/pages/home/assets/carousel-logos/vite-plus-dark.svg?no-inline";
import vitePlusLight from "@/pages/home/assets/carousel-logos/vite-plus-light.svg?no-inline";

// Dimensions and optical offsets measured with Logo Soup from the bundled SVGs.
export const stackLogos = [
  {
    name: "Vite+",
    width: 102.875,
    height: 15,
    widthScale: 3.3817,
    offsetY: 3.799,
    src: vitePlusLight,
    dark: vitePlusDark
  },
  { name: "TypeScript", width: 24, height: 24, widthScale: 0.8089, offsetY: 3.024, src: typescript },
  {
    name: "TanStack",
    width: 321.33,
    height: 50,
    widthScale: 3.1313,
    offsetY: 0.54,
    src: tanstackLight,
    dark: tanstackDark
  },
  { name: "Hono", width: 76, height: 98, widthScale: 0.7159, offsetY: -7.508, src: hono },
  {
    name: "Better Auth",
    width: 396.75,
    height: 45.75,
    widthScale: 4.6007,
    offsetY: -1.302,
    src: betterAuthLight,
    dark: betterAuthDark
  },
  { name: "Tailwind CSS", width: 24, height: 14.5, widthScale: 1.4158, offsetY: 0.005, src: tailwind },
  {
    name: "Drizzle",
    width: 230.125,
    height: 34.5,
    widthScale: 4.0253,
    offsetY: -6.698,
    src: drizzleLight,
    dark: drizzleDark
  },
  { name: "Docker", width: 24, height: 17.25, widthScale: 1.1318, offsetY: -8.331, src: docker },
  {
    name: "PostgreSQL",
    width: 128.25,
    height: 25.875,
    widthScale: 3.0874,
    offsetY: 5.986,
    src: postgresqlLight,
    dark: postgresqlDark
  }
];
