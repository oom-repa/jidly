"use client";

import { createContext, useContext, type ReactNode } from "react";
import * as actions from "@/app/actions";
import { authClient } from "@/lib/auth-client";

/** Datová vrstva = server actions z app/actions.ts (kontrola přihlášení a vlastníka na serveru). */
export type Repo = typeof actions;

type User = { id: string; email: string };
type Ctx = { repo: Repo; user: User | null; signOut: () => Promise<void> };

async function signOut() {
  await authClient.signOut();
  window.location.replace("/auth/sign-in"); // plné načtení zahodí stav přihlášeného uživatele
}

const RepoContext = createContext<Ctx>({ repo: actions, user: null, signOut });

export function RepoProvider({ user, children }: { user: User | null; children: ReactNode }) {
  return <RepoContext.Provider value={{ repo: actions, user, signOut }}>{children}</RepoContext.Provider>;
}

export function useRepo(): Ctx {
  return useContext(RepoContext);
}
