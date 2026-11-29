import { useEffect, useRef } from "react";

export function useBlurFadeViewport() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (
      !root ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      for (const { boundingClientRect, isIntersecting, rootBounds, target } of entries) {
        if (!(target instanceof HTMLElement)) continue;
        const state = target.dataset.blurFadeState;

        // Use the observer's layout snapshot to arm only groups below the viewport.
        if (
          !state &&
          !isIntersecting &&
          rootBounds &&
          boundingClientRect.top >= rootBounds.bottom &&
          !target.contains(document.activeElement)
        ) {
          target.dataset.blurFadeState = "pending";
          continue;
        }
        if (state === "pending") {
          if (!isIntersecting) continue;
          target.dataset.blurFadeState = "entering";
        }
        observer.unobserve(target);
      }
    });

    for (const group of root.querySelectorAll<HTMLElement>('[data-blur-fade="viewport"]')) {
      observer.observe(group);
    }

    function finishOnFocus(event: FocusEvent) {
      if (!(event.target instanceof Element)) return;
      const group = event.target.closest<HTMLElement>("[data-blur-fade]");
      if (!group) return;
      group.dataset.blurFadeState = "settled";
      observer.unobserve(group);
    }

    function finishEntrance(event: AnimationEvent) {
      if (event.animationName === "blur-fade" && event.target instanceof HTMLElement) {
        event.target.dataset.blurFadeState = "settled";
      }
    }

    root.addEventListener("focusin", finishOnFocus);
    root.addEventListener("animationend", finishEntrance);
    return () => {
      observer.disconnect();
      root.removeEventListener("focusin", finishOnFocus);
      root.removeEventListener("animationend", finishEntrance);
    };
  }, []);

  return rootRef;
}
