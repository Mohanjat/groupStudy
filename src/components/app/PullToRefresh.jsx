import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

const THRESHOLD = 64;

// Mobile-only pull to refresh. Desktop keeps plain scrolling, and the wrapper is
// never used inside a drawer, so sheet content is unaffected.
export function PullToRefresh({ onRefresh, children }) {
  const hostRef = useRef(null);
  const startY = useRef(null);
  const pullRef = useRef(0);
  const refreshingRef = useRef(false);
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;

  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const enabled = () => window.matchMedia("(max-width: 767px)").matches;

    const onStart = (event) => {
      if (!enabled() || refreshingRef.current || event.touches.length !== 1) return;
      if (window.scrollY > 0) return;
      startY.current = event.touches[0].clientY;
    };

    const onMove = (event) => {
      if (startY.current == null) return;
      const dy = event.touches[0].clientY - startY.current;
      if (dy <= 0) {
        pullRef.current = 0;
        setPull(0);
        return;
      }
      if (window.scrollY > 0) {
        startY.current = null;
        pullRef.current = 0;
        setPull(0);
        return;
      }
      if (event.cancelable) event.preventDefault();
      const next = Math.min(96, dy * 0.5);
      pullRef.current = next;
      setPull(next);
    };

    const onEnd = async () => {
      if (startY.current == null) return;
      startY.current = null;
      if (pullRef.current < THRESHOLD) {
        pullRef.current = 0;
        setPull(0);
        return;
      }
      refreshingRef.current = true;
      setRefreshing(true);
      setPull(THRESHOLD);
      try {
        await refreshRef.current?.();
      } finally {
        refreshingRef.current = false;
        setRefreshing(false);
        pullRef.current = 0;
        setPull(0);
      }
    };

    host.addEventListener("touchstart", onStart, { passive: true });
    host.addEventListener("touchmove", onMove, { passive: false });
    host.addEventListener("touchend", onEnd);
    host.addEventListener("touchcancel", onEnd);
    return () => {
      host.removeEventListener("touchstart", onStart);
      host.removeEventListener("touchmove", onMove);
      host.removeEventListener("touchend", onEnd);
      host.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  return (
    <div ref={hostRef} className="relative">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center md:hidden"
        style={{ height: pull, opacity: pull ? 1 : 0, transition: startY.current == null ? "height 200ms ease, opacity 200ms ease" : "none" }}
      >
        <span className="grid h-9 w-9 place-items-center rounded-full border border-border bg-card shadow-sm">
          <Loader2 className={`h-4 w-4 text-muted-foreground ${refreshing ? "animate-spin" : ""}`} />
        </span>
      </div>
      <div style={pull ? { transform: `translateY(${Math.round(pull / 2)}px)` } : undefined}>{children}</div>
    </div>
  );
}