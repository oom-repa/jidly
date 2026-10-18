export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/**
 * Supabase je nakonfigurované jen když jsou obě proměnné vyplněné.
 * Bez nich běží app v „demo režimu" (data jen v prohlížeči, bez přihlášení),
 * což umožňuje build, lokální vývoj a Playwright testy bez backendu.
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
