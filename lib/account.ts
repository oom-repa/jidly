import { sql } from "drizzle-orm";
import { db } from "./db";
import { DEMO_EMAILS } from "./demo-account";

// Účet v neon_auth a mazání dat uživatele. Kontrola, kdo smí co, je ve volajícím (app/actions.ts).

/** Řádek ai_usage pro smazané účty: denní strop za všechny se smazáním účtu nesmí uvolnit. */
export const DELETED_USERS = "smazane-ucty";

export type AppUser = { id: string; email: string; name: string; emailVerified: boolean };

/** Aktuální stav účtu z databáze; null = účet už neexistuje. */
export async function findUser(id: string): Promise<AppUser | null> {
  const { rows } = await db().execute<AppUser>(
    sql`SELECT id::text AS id, email, name, "emailVerified" FROM neon_auth."user" WHERE id::text = ${id}`,
  );
  return rows[0] ?? null;
}

/** Má účet heslo? Kdo se přihlašuje jen přes Google, ho nemá. */
export async function hasPassword(userId: string): Promise<boolean> {
  const { rows } = await db().execute(
    sql`SELECT 1 FROM neon_auth.account WHERE "userId"::text = ${userId} AND "providerId" = 'credential' LIMIT 1`,
  );
  return rows.length > 0;
}

/** Demo účet nemá schránku, e-mail mu proto potvrdí server. */
export async function verifyDemoEmail(email: string) {
  if (!DEMO_EMAILS.includes(email)) return;
  await db().execute(sql`UPDATE neon_auth."user" SET "emailVerified" = true WHERE email = ${email} AND NOT "emailVerified"`);
}

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];

/** Recepty (suroviny a kroky kaskádou), historie, oblíbené, spíž, nákup a nastavení. */
export async function wipeContent(tx: Tx, userId: string) {
  await tx.execute(sql`DELETE FROM lighten_history WHERE user_id = ${userId}`);
  await tx.execute(sql`DELETE FROM recipe_favorites WHERE user_id = ${userId}`);
  await tx.execute(sql`DELETE FROM recipes WHERE user_id = ${userId}`);
  await tx.execute(sql`DELETE FROM pantry_items WHERE user_id = ${userId}`);
  await tx.execute(sql`DELETE FROM shopping_list WHERE user_id = ${userId}`);
  await tx.execute(sql`DELETE FROM user_settings WHERE user_id = ${userId}`);
}

/** „Smazat moje data“: účet zůstane a začne prázdný (značka demo_seeded zůstává, ukázky se nevrátí). */
export async function deleteUserContent(userId: string) {
  await db().transaction((tx) => wipeContent(tx, userId));
}

/** Smaže účet i všechno, co k němu patří. Text zpětné vazby zůstane bez vazby na člověka. */
export async function deleteUserAccount(userId: string) {
  await db().transaction(async (tx) => {
    await wipeContent(tx, userId);
    await tx.execute(sql`DELETE FROM demo_seeded WHERE user_id = ${userId}`);
    await tx.execute(sql`DELETE FROM signup_refs WHERE user_id = ${userId}`);
    await tx.execute(sql`
      INSERT INTO ai_usage (user_id, day, count) SELECT ${DELETED_USERS}, day, count FROM ai_usage WHERE user_id = ${userId}
      ON CONFLICT (user_id, day) DO UPDATE SET count = ai_usage.count + excluded.count`);
    await tx.execute(sql`DELETE FROM ai_usage WHERE user_id = ${userId}`);
    await tx.execute(sql`UPDATE feedback SET user_id = NULL, user_email = NULL, author = NULL WHERE user_id = ${userId}`);
    await tx.execute(sql`UPDATE feedback_hits SET user_id = NULL WHERE user_id = ${userId}`);
    await tx.execute(sql`DELETE FROM neon_auth."user" WHERE id::text = ${userId}`); // sezení a heslo smaže kaskáda
  });
}
