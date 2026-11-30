import { ProgressProvider as RawProgressProvider, useProgress } from "@bprogress/react";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/**
 * Delay in milliseconds before showing the progress bar.
 * Only shows if navigation takes longer than this threshold.
 * This usually never happens unless the user has a very slow device or network.
 */
const PROGRESS_DELAY_MS = 175;

function ProgressBarSubscriber() {
  const router = useRouter();
  const { start, stop } = useProgress();
  // react-doctor-disable-next-line react-doctor/effect-needs-cleanup -- Teardown invokes clearAndStop to cancel the navigation timer.
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let isNavigating = false;

    const clearAndStop = () => {
      isNavigating = false;
      clearTimeout(timeout);
      timeout = undefined;
      stop();
    };

    const unsubBeforeLoad = router.subscribe("onBeforeLoad", ({ pathChanged }) => {
      if (!pathChanged) return;

      isNavigating = true;
      clearTimeout(timeout);

      timeout = setTimeout(() => {
        if (isNavigating && router.state.isLoading) {
          start();
        }
        timeout = undefined;
      }, PROGRESS_DELAY_MS);
    });

    const unsubResolved = router.subscribe("onResolved", clearAndStop);

    return () => {
      unsubBeforeLoad();
      unsubResolved();
      clearAndStop();
    };
  }, [router, start, stop]);

  return null;
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  return (
    <RawProgressProvider color="var(--color-primary)" options={{ showSpinner: false }}>
      <ProgressBarSubscriber />
      {children}
    </RawProgressProvider>
  );
}
