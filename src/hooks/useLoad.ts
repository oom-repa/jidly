"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRepo } from "@/lib/repo/provider";
import type { Repo } from "@/lib/repo/types";

/** Načte data přes repo, nabízí reload(). `key` změní → znovu načte. */
export function useLoad<T>(fn: (repo: Repo) => Promise<T>, deps: Array<string | number> = []) {
  const { repo } = useRepo();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const key = deps.join("|");

  const reload = useCallback(async () => {
    if (!repo) return;
    void key; // součást identity reloadu – změna deps vyvolá nové načtení
    try {
      setData(await fnRef.current(repo));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [repo, key]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, loading: loading || !repo, reload, setData, repo };
}
