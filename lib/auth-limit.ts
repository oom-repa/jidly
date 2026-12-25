import { sql } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { ipHash } from "./feedback-limit.ts";

// Limit pokusů z jedné adresy. Neon Auth za naší proxy vidí jen adresu serveru, proto se počítá tady.
// Přímé volání Neon Auth tohle obejde; tam platí jen jeho vlastní limity a denní strop registrací.

export const AUTH_LIMITS = {
  "sign-up": { max: 10, minutes: 60 },
  "sign-in": { max: 30, minutes: 10 },
  email: { max: 5, minutes: 10 },
} as const;
export type AuthHitKind = keyof typeof AUTH_LIMITS;

export const AUTH_LIMIT_MESSAGE = "Moc pokusů za sebou. Zkuste to prosím za chvíli.";

/** Započítá pokus. false = adresa je nad limitem. */
export async function takeAuthSlot<T extends Record<string, unknown>>(
  db: NodePgDatabase<T>,
  headers: Pick<Headers, "get">,
  kind: AuthHitKind,
): Promise<boolean> {
  const { max, minutes } = AUTH_LIMITS[kind];
  const hash = ipHash(headers);
  try {
    return await db.transaction(async (tx) => {
      // Zámek, aby souběžné pokusy nepřekročily limit.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('auth_hits'), hashtext(${hash}))`);
      await tx.execute(sql`DELETE FROM auth_hits WHERE created_at < now() - interval '1 day'`);
      const { rows } = await tx.execute<{ n: number }>(sql`
        SELECT count(*)::int AS n FROM auth_hits
        WHERE kind = ${kind} AND ip_hash = ${hash} AND created_at > now() - make_interval(mins => ${minutes}::int)`);
      if (rows[0].n >= max) return false;
      await tx.execute(sql`INSERT INTO auth_hits (kind, ip_hash) VALUES (${kind}, ${hash})`);
      return true;
    });
  } catch (error) {
    // Porucha počítadla nesmí nikomu zavřít přihlášení.
    console.error("limit přihlášení nejde ověřit", error);
    return true;
  }
}

const signupsPerDay = () => {
  const n = Number(process.env.SIGNUP_DAILY_LIMIT);
  return Number.isInteger(n) && n > 0 ? n : 200;
};

/** Denní strop registrací na celou appku; volá ho webhook, takže platí i pro přímé volání Neon Auth. */
export async function signupCapReached<T extends Record<string, unknown>>(db: NodePgDatabase<T>): Promise<boolean> {
  try {
    const { rows } = await db.execute<{ n: number }>(
      sql`SELECT count(*)::int AS n FROM neon_auth."user" WHERE "createdAt" > now() - interval '1 day'`,
    );
    return rows[0].n >= signupsPerDay();
  } catch (error) {
    console.error("strop registrací nejde ověřit", error);
    return false;
  }
}
