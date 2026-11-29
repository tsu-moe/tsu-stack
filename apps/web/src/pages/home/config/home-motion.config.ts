export const homeScrollReveal = { direction: "up", inView: true } as const;

// The shared marquee sets the track widths in an unlayered style element.
export const homeMarqueeClassName =
  "motion-reduce:[&>[data-slot=marquee-track]]:min-w-0! motion-reduce:[&>[data-slot=marquee-track]]:w-full! motion-reduce:[&_[data-slot=marquee-group]:not([data-copy])]:w-full";
