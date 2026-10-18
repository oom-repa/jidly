"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LocalRepo } from "./local";
import { SupabaseRepo } from "./supabase";
import type { Repo } from "./types";

type Ctx = {
  repo: Repo | null;
  loading: boolean;
  user: { id: string; email: string | null } | null;
  signOut: () => Promise<void>;
};

const RepoContext = createContext<Ctx>({ repo: null, loading: true, user: null, signOut: async () => {} });

export function RepoProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!isSupabaseConfigured);

  useEffect(() => {
    const sb = getBrowserClient();
    if (!sb) return;
    let cancelled = false;
    sb.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      setUser(data.user ?? null);
      setReady(true);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const repo = useMemo<Repo | null>(() => {
    if (!isSupabaseConfigured) return new LocalRepo();
    const sb = getBrowserClient();
    if (!sb || !user) return null;
    return new SupabaseRepo(sb, user.id);
  }, [user]);

  // bez env: demo; s env a bez uživatele: proxy přesměruje na /login (fallback zde)
  useEffect(() => {
    if (isSupabaseConfigured && ready && !user && typeof window !== "undefined" && window.location.pathname !== "/login") {
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [ready, user, router]);

  const value = useMemo<Ctx>(
    () => ({
      repo,
      loading: !ready,
      user: isSupabaseConfigured ? (user ? { id: user.id, email: user.email ?? null } : null) : { id: "demo", email: null },
      signOut: async () => {
        const sb = getBrowserClient();
        if (sb) await sb.auth.signOut();
        router.replace("/login");
        router.refresh();
      },
    }),
    [repo, ready, user, router],
  );

  return <RepoContext.Provider value={value}>{children}</RepoContext.Provider>;
}

export function useRepo(): Ctx {
  return useContext(RepoContext);
}
