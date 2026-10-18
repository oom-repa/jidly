"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
function emit() {
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = () => l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/** Stav zrcadlený do localStorage (bez hydration mismatch – server vidí default). */
export function useStoredState<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  let value: T = initial;
  if (raw !== null) {
    try {
      value = { ...initial, ...(JSON.parse(raw) as T) };
    } catch {
      value = initial;
    }
  }
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      let prev: T = initial;
      try {
        const r = window.localStorage.getItem(key);
        if (r !== null) prev = { ...initial, ...(JSON.parse(r) as T) };
      } catch {
        // ignore
      }
      const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      try {
        window.localStorage.setItem(key, JSON.stringify(v));
      } catch {
        // ignore
      }
      emit();
    },
    [key, initial],
  );
  return [value, set];
}
