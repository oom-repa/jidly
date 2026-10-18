"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "./env";

export type JidlyClient = SupabaseClient<Database, "jidly">;

let client: JidlyClient | null = null;

/** Browser klient nad schématem `jidly`. Vrací null bez konfigurace (demo režim). */
export function getBrowserClient(): JidlyClient | null {
  if (!isSupabaseConfigured) return null;
  if (!client) {
    client = createBrowserClient<Database, "jidly">(supabaseUrl, supabaseAnonKey, {
      db: { schema: "jidly" },
    });
  }
  return client;
}
