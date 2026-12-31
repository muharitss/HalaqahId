import { useEffect, useState } from "react";
import { getDisplayConnectionState, type DisplayConnectionState } from "../utils/displayRotation";

export function useDisplayConnection(params: {
  isFetching: boolean;
  isError: boolean;
  hasData: boolean;
}): {
  connectionState: DisplayConnectionState;
  isOnline: boolean;
  prefersReducedMotion: boolean;
} {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const connectionState = getDisplayConnectionState({
    isOnline,
    isFetching: params.isFetching,
    isError: params.isError,
    hasData: params.hasData,
  });

  return { connectionState, isOnline, prefersReducedMotion };
}
