"use client";

import { useEffect, useState } from "react";

/** Screen Wake Lock API – obrazovka nezhasne; znovu se požádá po návratu do karty. */
export function useWakeLock(enabled: boolean) {
  const [active, setActive] = useState(false);
  const supported = typeof navigator !== "undefined" && "wakeLock" in navigator;

  useEffect(() => {
    if (!enabled || !supported) return;
    let lock: WakeLockSentinel | null = null;
    let disposed = false;

    const onRelease = () => setActive(false);
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const l = await navigator.wakeLock.request("screen");
        if (disposed) {
          await l.release();
          return;
        }
        lock = l;
        l.addEventListener("release", onRelease);
        setActive(true);
      } catch {
        onRelease();
      }
    };
    const onVis = () => {
      if (document.visibilityState === "visible") void request();
    };

    const t = setTimeout(() => void request(), 0);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      disposed = true;
      clearTimeout(t);
      document.removeEventListener("visibilitychange", onVis);
      lock?.release().catch(() => undefined);
      lock = null;
    };
  }, [enabled, supported]);

  return { supported, active };
}
