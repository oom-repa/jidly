import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import { after, before, beforeEach, test } from "node:test";
import pg from "pg";
import { DEMO_ACCOUNTS, demoPassword } from "../../lib/demo-account.ts";
import { signingInput } from "../../lib/neon-auth-webhook.ts";

// Webhook Neon Auth a založení ukázkového účtu. Běží ve vlastní databázi, aby se nepotkal s access.test.ts.

const base = process.env.TEST_DATABASE_URL ?? "";
if (!["localhost", "127.0.0.1"].includes(URL.parse(base)?.hostname ?? "")) throw new Error("Nastavte TEST_DATABASE_URL na místní databázi (localhost).");
const url = Object.assign(new URL(base), { pathname: "/nutrimation_webhook_test" }).href;
process.env.DATABASE_URL = url;
process.env.NEON_AUTH_BASE_URL = "http://auth.test";
delete process.env.SIGNUP_CLOSED;

const { POST } = await import("../../app/api/neon-auth-webhook/route.ts");
const pool = new pg.Pool({ connectionString: url });
const q = async (text: string, values: unknown[] = []) => (await pool.query(text, values)).rows;
const script = (name: string) => execFileSync(process.execPath, [`scripts/${name}.mjs`], { env: { ...process.env, VERCEL_ENV: "" } });

const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
let sent: string[] = [];
let mailStatus = 200;
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const target = String(input);
  if (target.endsWith("/jwks.json")) return Response.json({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: "k1" }] });
  assert.match(target, /cloudflare\.com/);
  sent.push(JSON.parse(String(init?.body)).to);
  await new Promise((r) => setTimeout(r, 50));
  return new Response("{}", { status: mailStatus });
};

function deliver(event: Record<string, unknown>) {
  const body = JSON.stringify(event);
  const timestamp = String(Date.now());
  const header = Buffer.from('{"alg":"EdDSA","kid":"k1"}').toString("base64url");
  const signature = crypto.sign(null, Buffer.from(signingInput(header, timestamp, body)), privateKey).toString("base64url");
  return POST(new Request("http://localhost/api/neon-auth-webhook", {
    method: "POST",
    body,
    headers: { "neon-better-auth-signature": `${header}..${signature}`, "neon-better-auth-signature-kid": "k1", "neon-better-auth-timestamp": timestamp },
  }));
}
const mail = (event_id: string) =>
  deliver({ event_id, event_type: "send.magic_link", user: { email: "anna@example.com" }, event_data: { link_type: "email-verification", link_url: "https://auth.test/x" } });
const create = async (email: string) => (await deliver({ event_type: "user.before_create", user: { email } })).json();

before(async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = "ucet";
  process.env.CLOUDFLARE_EMAIL_TOKEN = "token";
  const admin = new pg.Client({ connectionString: base });
  await admin.connect();
  await admin.query("DROP DATABASE IF EXISTS nutrimation_webhook_test WITH (FORCE)");
  await admin.query("CREATE DATABASE nutrimation_webhook_test");
  await admin.end();
  await q(`CREATE SCHEMA neon_auth;
    CREATE TABLE neon_auth."user" (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE, name text NOT NULL,
      "emailVerified" boolean NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now());
    CREATE TABLE neon_auth.account (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "accountId" text NOT NULL, "providerId" text NOT NULL,
      "userId" uuid NOT NULL REFERENCES neon_auth."user" ON DELETE CASCADE, password text, "updatedAt" timestamptz NOT NULL);
    CREATE TABLE neon_auth.session (id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      "userId" uuid NOT NULL REFERENCES neon_auth."user" ON DELETE CASCADE)`);
  script("migrate");
});
beforeEach(() => {
  sent = [];
  mailStatus = 200;
});
after(async () => {
  globalThis.fetch = realFetch;
  await pool.end();
});

test("opakované i souběžné doručení stejné události pošle jeden e-mail", async () => {
  const results = [...(await Promise.all([mail("e1"), mail("e1")])), await mail("e1")];
  assert.deepEqual(results.map((r) => r.status), [200, 200, 200]);
  assert.equal(sent.length, 1);
  await mail("e2");
  assert.equal(sent.length, 2);
});

test("po nepovedeném odeslání další pokus e-mail pošle", async () => {
  mailStatus = 500;
  assert.equal((await mail("e3")).status, 502);
  mailStatus = 200;
  assert.equal((await mail("e3")).status, 200);
  assert.equal(sent.length, 2);
});

test("ukázkovou adresu nejde zaregistrovat zvenku, jinou ano", async () => {
  assert.equal((await create("Ukazka@nutrimation.com")).allowed, false);
  assert.equal((await create("nova@example.com")).allowed, true);
});

test("nasazení založí ukázkový účet, podruhé ho nechá a cizímu ho vezme", async () => {
  const [{ email }] = DEMO_ACCOUNTS;
  const load = async () =>
    (await q(`SELECT u.id, u."emailVerified" AS verified, a."accountId" AS account, a.password FROM neon_auth."user" u JOIN neon_auth.account a ON a."userId" = u.id WHERE email = $1`, [email]));
  script("demo-account");
  const [first] = await load();
  const [salt, key] = first.password.split(":");
  const expected = crypto.scryptSync(demoPassword(email, url), salt, 64, { N: 16384, r: 16, p: 1, maxmem: 2 ** 27 });
  assert.deepEqual([first.verified, first.account, key], [true, first.id, expected.toString("hex")]);

  await q(`INSERT INTO neon_auth.session ("userId") VALUES ($1)`, [first.id]);
  script("demo-account");
  assert.deepEqual(await load(), [first]);
  assert.equal((await q("SELECT 1 FROM neon_auth.session")).length, 1);

  await q(`UPDATE neon_auth.account SET password = 'cizi:00'`);
  script("demo-account");
  const again = await load();
  assert.equal(again.length, 1);
  assert.notEqual(again[0].password, "cizi:00");
  assert.equal((await q("SELECT 1 FROM neon_auth.session")).length, 0);
});
