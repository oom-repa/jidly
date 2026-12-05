"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Krátké pípání přes Web Audio (bez externích souborů). */
export function beep(times = 3) {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const now = ctx.currentTime;
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = 880;
      o.connect(g);
      g.connect(ctx.destination);
      const t = now + i * 0.35;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.start(t);
      o.stop(t + 0.32);
    }
    setTimeout(() => ctx.close().catch(() => undefined), times * 400 + 200);
  } catch {
    // ignore
  }
  try {
    navigator.vibrate?.([200, 100, 200, 100, 400]);
  } catch {
    // ignore
  }
}

export type TimerState = { total: number; endsAt: number | null; remaining: number; finished: boolean };

/** Odpočet s přesným koncem (Date.now), přežije throttling tabu. */
export function useCountdown(onFinish?: () => void) {
  const [state, setState] = useState<TimerState | null>(null);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  const start = useCallback((seconds: number) => {
    setState({ total: seconds, endsAt: Date.now() + seconds * 1000, remaining: seconds, finished: false });
  }, []);
  const cancel = useCallback(() => setState(null), []);
  const addSeconds = useCallback((s: number) => {
    setState((st) =>
      st && st.endsAt
        ? { ...st, endsAt: st.endsAt + s * 1000, remaining: Math.max(0, st.remaining + s), finished: false }
        : st,
    );
  }, []);

  useEffect(() => {
    if (!state || !state.endsAt || state.finished) return;
    const id = setInterval(() => {
      setState((st) => {
        if (!st || !st.endsAt) return st;
        const remaining = Math.max(0, Math.ceil((st.endsAt - Date.now()) / 1000));
        if (remaining === 0) {
          beep(4);
          onFinishRef.current?.();
          return { ...st, remaining: 0, finished: true };
        }
        return remaining === st.remaining ? st : { ...st, remaining };
      });
    }, 250);
    return () => clearInterval(id);
  }, [state]);

  return { timer: state, start, cancel, addSeconds };
}
