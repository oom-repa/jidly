// Založí ukázkový účet (lib/demo-account-public.ts), ať si jeho adresu nemůže zaregistrovat nikdo jiný.
// Běží po migracích při produkčním buildu. Existující účet jen srovná: potvrzený e-mail a heslo odvozené z DATABASE_URL.
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import pg from "pg";
import { DEMO_ACCOUNTS, demoPassword } from "../lib/demo-account.ts";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production" && process.env.PREVIEW_DATABASE !== "1") {
  console.log(`demo účet: přeskočeno (VERCEL_ENV=${process.env.VERCEL_ENV})`);
  process.exit(0);
}

// Formát hesla Better Auth: hex(sůl):hex(klíč); solí je hexový text, ne jeho bajty.
const derive = (password, salt) =>
  scryptSync(password.normalize("NFKC"), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 128 * 16384 * 16 * 2 });
function hash(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${derive(password, salt).toString("hex")}`;
}
function matches(password, stored) {
  const [salt, key] = (stored ?? "").split(":");
  const expected = Buffer.from(key ?? "", "hex");
  return expected.length === 64 && timingSafeEqual(derive(password, salt), expected);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows: [{ ready }] } = await client.query(`SELECT to_regclass('neon_auth.account') IS NOT NULL AS ready`);
if (!ready) console.warn("demo účet: přeskočeno, databáze nemá Neon Auth");

for (const { email, name } of ready ? DEMO_ACCOUNTS : []) {
  const password = demoPassword(email, process.env.DATABASE_URL);
  await client.query("BEGIN");
  const { rows: [user] } = await client.query(
    `INSERT INTO neon_auth."user" (name, email, "emailVerified") VALUES ($1, $2, true)
     ON CONFLICT (email) DO UPDATE SET "emailVerified" = true RETURNING id`,
    [name, email],
  );
  const { rows: accounts } = await client.query(`SELECT "providerId", password FROM neon_auth.account WHERE "userId" = $1`, [user.id]);
  const ours = accounts.length === 1 && accounts[0].providerId === "credential" && matches(password, accounts[0].password);
  if (!ours) {
    // Nový účet, změněný DATABASE_URL, nebo si adresu zaregistroval někdo cizí: odhlásit ho a nastavit naše heslo.
    await client.query(`DELETE FROM neon_auth.session WHERE "userId" = $1`, [user.id]);
    await client.query(`DELETE FROM neon_auth.account WHERE "userId" = $1`, [user.id]);
    await client.query(
      `INSERT INTO neon_auth.account ("accountId", "providerId", "userId", password, "updatedAt") VALUES ($1::text, 'credential', $1::uuid, $2, now())`,
      [user.id, hash(password)],
    );
  }
  await client.query("COMMIT");
  console.log(`demo účet: ${email} ${ours ? "v pořádku" : "nastaven"}`);
}
await client.end();
