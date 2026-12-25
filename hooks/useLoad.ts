"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRepo, type Repo } from "@/lib/repo/provider";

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
    void key; // součást identity reloadu – změna deps vyvolá nové načtení
    try {
      setData(await fnRef.current(repo));
      setError(null);
    } catch (e) {
      console.error("Načtení se nepovedlo", e);
      setError("Načtení se nepovedlo, zkuste stránku obnovit.");
    } finally {
      setLoading(false);
    }
  }, [repo, key]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, error, loading, reload, setData, repo };
}
