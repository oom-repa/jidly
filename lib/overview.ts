import { sql } from "drizzle-orm";
import { db } from "./db";
import { DEMO_EMAILS } from "./demo-account";

// Přehled testování pro provozovatele: jen počty, žádný obsah receptů.
// Ukázková data mají datum před založením (demo_seeded.seeded_at), takže se do vlastní práce nepočítají.

/** ADMIN_EMAILS = čárkami oddělené e-maily, které přehled uvidí. Prázdné = nikdo. */
export function isAdmin(user: { email: string; emailVerified: boolean } | null, list = process.env.ADMIN_EMAILS): boolean {
  if (!user?.emailVerified) return false;
  return (list ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).includes(user.email.toLowerCase());
}

export type AccountRow = {
  email: string;
  verified: boolean;
  registered: string;
  ref: string | null;
  lightened: number;
  recipes: number;
  cooked: number;
  thumbs_up: number;
  thumbs_down: number;
  ai_calls: number;
};

export async function loadOverview() {
  const demo = sql.join(DEMO_EMAILS.map((e) => sql`${e}`), sql`, `);
  const [accounts, days, ai] = await Promise.all([
    db().execute<AccountRow>(sql`
      SELECT u.email, u."emailVerified" AS verified, to_char(u."createdAt" AT TIME ZONE 'Europe/Prague', 'YYYY-MM-DD') AS registered, s.ref,
        (SELECT count(*) FROM lighten_history h WHERE h.user_id = u.id::text AND h.created_at >= d.seeded_at)::int AS lightened,
        (SELECT count(*) FROM recipes r WHERE r.user_id = u.id::text AND r.created_at >= d.seeded_at)::int AS recipes,
        (SELECT count(*) FROM feedback f WHERE f.user_id = u.id::text AND f.topic = 'cook_done')::int AS cooked,
        (SELECT count(*) FROM feedback f WHERE f.user_id = u.id::text AND f.rating = 1)::int AS thumbs_up,
        (SELECT count(*) FROM feedback f WHERE f.user_id = u.id::text AND f.rating = -1)::int AS thumbs_down,
        (SELECT coalesce(sum(a.count), 0) FROM ai_usage a WHERE a.user_id = u.id::text)::int AS ai_calls
      FROM neon_auth."user" u
      LEFT JOIN demo_seeded d ON d.user_id = u.id::text
      LEFT JOIN signup_refs s ON s.user_id = u.id::text
      WHERE u.email NOT IN (${demo})
      ORDER BY u."createdAt" DESC`),
    db().execute<{ day: string; n: number }>(sql`
      SELECT to_char("createdAt" AT TIME ZONE 'Europe/Prague', 'YYYY-MM-DD') AS day, count(*)::int AS n
      FROM neon_auth."user" WHERE email NOT IN (${demo}) GROUP BY 1 ORDER BY 1 DESC LIMIT 30`),
    db().execute<{ day: string; n: number }>(sql`
      SELECT day::text AS day, sum(count)::int AS n FROM ai_usage
      WHERE day > (now() AT TIME ZONE 'Europe/Prague')::date - 14 GROUP BY 1 ORDER BY 1 DESC`),
  ]);
  return { accounts: accounts.rows, days: days.rows, ai: ai.rows };
}
