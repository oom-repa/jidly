import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import pg from "pg";
import type { AppUser } from "../../lib/account.ts";
import { DEMO_HISTORY } from "../../lib/demo-seed.ts";
import type { HistoryEntry } from "../../lib/history.ts";
import type { RecipeInput } from "../../lib/types.ts";
import { PASSWORD, deferred, signInAs } from "./stubs.ts";

// Dva uživatelé nad skutečným Postgresem: nikdo nevidí, nezmění ani nesmaže cizí data. Spuštění v README.
// Databázi test na začátku smaže, proto běží jen proti místní adrese.

const url = process.env.TEST_DATABASE_URL ?? "";
if (!["localhost", "127.0.0.1"].includes(URL.parse(url)?.hostname ?? "")) {
  throw new Error("Nastavte TEST_DATABASE_URL na místní databázi (localhost), test ji celou smaže.");
}
process.env.DATABASE_URL = url;
delete process.env.FEEDBACK_GITHUB_TOKEN;

const actions = await import("../../app/actions.ts");
const { ensureDemoData } = await import("../../lib/demo-data.ts");
const { isAdmin, loadOverview } = await import("../../lib/overview.ts");
const lighten = await import("../../app/api/llm/lighten/route.ts");
const suggest = await import("../../app/api/llm/suggest/route.ts");
const feedback = await import("../../app/api/feedback/route.ts");

const SAMPLE = "00000000-0000-4000-8000-000000000001";
const pool = new pg.Pool({ connectionString: url });
const q = async (text: string, values: unknown[] = []) => (await pool.query(text, values)).rows;

const person = (n: number, email: string, emailVerified = true): AppUser => ({
  id: `00000000-0000-4000-9000-00000000000${n}`,
  email,
  name: email,
  emailVerified,
});
const A = person(1, "anna@example.com");
const B = person(2, "bob@example.com");
const DEMO = person(3, "ukazka@nutrimation.com");
const UNVERIFIED = person(4, "nova@example.com", false);

const recipe: RecipeInput = {
  title: "Guláš",
  description: null,
  servings: 4,
  time_min: 90,
  kcal_estimate: 600,
  source: "manual",
  lightening: null,
  ingredients: [{ name: "hovězí", amount: 500, unit: "g" }],
  steps: [{ text: "Vařte.", timer_seconds: null }],
};
const { input, result, servings } = DEMO_HISTORY[0];
const history: HistoryEntry = { input, result, servings };

/** Všechna data uživatele, ať jde porovnat stav před cizím zásahem a po něm. */
async function snapshot(userId: string | null) {
  const own = "WHERE user_id IS NOT DISTINCT FROM $1";
  const nested = `WHERE recipe_id IN (SELECT id FROM recipes ${own})`;
  const queries = [
    `SELECT * FROM recipes ${own} ORDER BY id`,
    `SELECT * FROM recipe_ingredients ${nested} ORDER BY id`,
    `SELECT * FROM recipe_steps ${nested} ORDER BY id`,
    `SELECT * FROM lighten_history ${own} ORDER BY id`,
    `SELECT * FROM pantry_items ${own} ORDER BY id`,
    `SELECT * FROM shopping_list ${own} ORDER BY id`,
    `SELECT * FROM recipe_favorites ${own} ORDER BY recipe_id`,
    `SELECT * FROM user_settings ${own}`,
  ];
  return Promise.all(queries.map((text) => q(text, [userId])));
}

/** Naplní účet: recept, historie s vazbou, spíž, nákup (jedna položka odškrtnutá), oblíbená ukázka. */
async function fill(user: AppUser) {
  signInAs(user);
  const saved = await actions.saveRecipe(recipe);
  const historyId = await actions.addLightenHistory(history);
  await actions.linkLightenHistory(historyId, saved.id);
  await actions.addPantryItem("rýže");
  await actions.addPantryItem("sůl", true);
  await actions.addShoppingItems([
    { name: "mléko", amount: 1, unit: "l" },
    { name: "mrkev", amount: 2, unit: "ks" },
  ]);
  const shopping = await actions.listShopping();
  await actions.setShoppingChecked(shopping[0].id, true);
  await actions.setFavorite(SAMPLE, true);
  return { recipeId: saved.id, historyId, pantryIds: (await actions.listPantry()).map((p) => p.id), shoppingIds: shopping.map((s) => s.id) };
}

const post = (body: unknown) =>
  new Request("http://localhost/api", { method: "POST", body: JSON.stringify(body), headers: { "x-forwarded-for": "192.0.2.1" } });

before(async () => {
  await q(`DROP SCHEMA IF EXISTS public CASCADE; DROP SCHEMA IF EXISTS neon_auth CASCADE; CREATE SCHEMA public; CREATE SCHEMA neon_auth;
    CREATE TABLE neon_auth."user" (id uuid PRIMARY KEY, email text NOT NULL UNIQUE, name text NOT NULL,
      "emailVerified" boolean NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now())`);
  execFileSync(process.execPath, ["scripts/migrate.mjs"], { env: { ...process.env, VERCEL_ENV: "" } });
  await q(await readFile("seed.sql", "utf8"));
});

beforeEach(async () => {
  await q(`DELETE FROM recipes WHERE user_id IS NOT NULL;
    TRUNCATE lighten_history, recipe_favorites, pantry_items, shopping_list, user_settings, demo_seeded, ai_usage, signup_refs,
      feedback, feedback_hits, auth_hits, neon_auth."user"`);
  for (const u of [A, B, DEMO, UNVERIFIED]) {
    await q(`INSERT INTO neon_auth."user" (id, email, name, "emailVerified") VALUES ($1, $2, $3, $4)`, [u.id, u.email, u.name, u.emailVerified]);
  }
});

after(async () => {
  await pool.end();
  const { db } = await import("../../lib/db.ts");
  await (db() as unknown as { $client: pg.Pool }).$client.end();
});

test("bez přihlášení neprojde žádná funkce z app/actions.ts", async () => {
  signInAs(null);
  for (const [name, action] of Object.entries(actions)) {
    await assert.rejects((action as () => Promise<unknown>)(), /Nepřihlášený uživatel/, name);
  }
});

test("AI: nepřihlášený 401, nepotvrzený e-mail 403, potvrzený projde", async () => {
  const calls: [(r: Request) => Promise<Response>, unknown][] = [
    [lighten.POST, { text: "Guláš z hovězího masa" }],
    [suggest.POST, { pantry: ["rýže", "vejce"] }],
  ];
  for (const [handler, body] of calls) {
    signInAs(null);
    assert.equal((await handler(post(body))).status, 401);
    signInAs(UNVERIFIED);
    assert.equal((await handler(post(body))).status, 403);
    signInAs(A);
    assert.notEqual((await handler(post(body))).status, 401);
    assert.notEqual((await handler(post(body))).status, 403);
  }
});

test("zpětná vazba jde poslat i bez přihlášení a účet doplní server", async () => {
  signInAs(null);
  assert.equal((await feedback.POST(post({ kind: "bug", message: "Nejde to", user_id: A.id, user_email: A.email }))).status, 200);
  signInAs(B);
  assert.equal((await feedback.POST(post({ kind: "bug", message: "Taky ne", user_id: A.id }))).status, 200);
  assert.deepEqual(await q("SELECT user_id, user_email FROM feedback ORDER BY created_at"), [
    { user_id: null, user_email: null },
    { user_id: B.id, user_email: B.email },
  ]);
});

test("potvrzení zpětné vazby jde jen na vyplněný e-mail a nejvýš stokrát denně", async (t) => {
  const env = { FEEDBACK_GITHUB_TOKEN: "t", CLOUDFLARE_ACCOUNT_ID: "a", CLOUDFLARE_EMAIL_TOKEN: "t" };
  Object.assign(process.env, env);
  t.after(() => Object.keys(env).forEach((key) => delete process.env[key]));
  const mails: { from: { address: string }; to: string; subject: string }[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: { body: string }) => {
    if (url.includes("cloudflare")) mails.push(JSON.parse(init.body));
    return Response.json({ html_url: "https://github.com/oom-repa/zpetna-vazba/issues/41" });
  });
  const send = async (author: string) => {
    assert.equal((await feedback.POST(post({ kind: "idea", message: "Nápad", author }))).status, 200);
    await Promise.all(deferred.splice(0));
  };

  signInAs(null);
  await send("Oskar");
  assert.equal(mails.length, 0);
  await send("Jan, Jan@Example.com");
  assert.deepEqual([mails[0].from.address, mails[0].to], ["support@nutrimation.com", "jan@example.com"]);
  assert.match(mails[0].subject, /č\. 41/);
  await q("INSERT INTO feedback (kind, author) SELECT 'idea', 'jan@example.com' FROM generate_series(1, 99)");
  await send("jan@example.com");
  assert.equal(mails.length, 1);
});

test("cizí data nejsou vidět", async () => {
  const a = await fill(A);
  signInAs(B);
  assert.deepEqual(await actions.listPantry(), []);
  assert.deepEqual(await actions.listShopping(), []);
  assert.deepEqual(await actions.listLightenHistory(), []);
  assert.ok((await actions.listRecipes()).every((r) => r.user_id === null));
  assert.equal(await actions.getRecipe(a.recipeId), null);
  assert.equal(await actions.getLightenHistory(a.historyId), null);
  assert.equal((await actions.getRecipe(SAMPLE))?.is_favorite, false, "oblíbená ukázka patří jen tomu, kdo ji označil");
});

test("cizí data nejdou změnit ani smazat", async () => {
  const a = await fill(A);
  const b = await fill(B);
  const before = await snapshot(A.id);

  await actions.addPantryItem("rýže", true); // stejný název má i A
  await actions.ensureDefaultStaples();
  for (const id of a.pantryIds) await actions.removePantryItem(id);
  await actions.consumePantryItems(a.pantryIds, true);
  await actions.setFavorite(a.recipeId, true);
  await actions.setFavorite(SAMPLE, false);
  await actions.deleteRecipe(a.recipeId);
  await actions.linkLightenHistory(a.historyId, b.recipeId);
  await actions.linkLightenHistory(b.historyId, a.recipeId);
  await actions.removeLightenHistory(a.historyId);
  for (let i = 0; i < 31; i++) await actions.addLightenHistory(history); // promazání staré historie
  for (const id of a.shoppingIds) {
    await actions.setShoppingChecked(id, false);
    await actions.removeShoppingItem(id);
  }
  assert.equal(await actions.moveCheckedToPantry(), 1);
  await actions.addShoppingItems([{ name: "mléko", amount: 5, unit: "l" }]);
  await actions.clearCheckedShopping();
  await actions.clearShopping();
  await actions.deleteMyData();
  assert.equal(await actions.deleteMyAccount(PASSWORD), null);

  assert.deepEqual(await snapshot(A.id), before);
  assert.equal((await q(`SELECT 1 FROM neon_auth."user" WHERE id = $1`, [A.id])).length, 1);
});

test("cizí data neovlivní, co se uloží mně", async () => {
  await fill(A);
  await actions.ensureDefaultStaples();

  signInAs(B);
  assert.equal(await actions.moveCheckedToPantry(), 0);
  await actions.addPantryItem("rýže");
  assert.deepEqual((await actions.listPantry()).map((p) => p.name), ["rýže"]);
  await actions.ensureDefaultStaples();
  assert.ok((await actions.listPantry()).length > 1, "základní potraviny dostane každý účet");

  await actions.addLightenHistory(history);
  signInAs(A);
  for (let i = 0; i < 30; i++) await actions.addLightenHistory(history);
  signInAs(B);
  await actions.addLightenHistory(history);
  assert.equal((await actions.listLightenHistory()).length, 2, "limit historie je na účet");
});

test("odkaz z historie nevede na cizí recept", async () => {
  const a = await fill(A);
  const b = await fill(B);
  await actions.linkLightenHistory(b.historyId, a.recipeId);
  assert.equal((await actions.getLightenHistory(b.historyId))?.recipe_id, b.recipeId);
});

test("každý mění a maže jen svoje a jde mu to", async () => {
  const a = await fill(A);
  await actions.setFavorite(a.recipeId, true);
  assert.equal((await actions.getRecipe(a.recipeId))?.is_favorite, true);
  assert.equal((await actions.getRecipe(SAMPLE))?.is_favorite, true);
  assert.equal((await actions.getLightenHistory(a.historyId))?.recipe_id, a.recipeId);
  assert.equal(await actions.moveCheckedToPantry(), 1);
  assert.deepEqual((await actions.listPantry()).map((p) => p.name).sort(), ["mléko", "rýže", "sůl"]);
  await actions.consumePantryItems(a.pantryIds, true);
  assert.deepEqual((await actions.listShopping()).map((s) => s.name).sort(), ["mrkev", "rýže", "sůl"]);
  await actions.removeLightenHistory(a.historyId);
  await actions.deleteRecipe(a.recipeId);
  await actions.clearShopping();
  assert.equal(await actions.getRecipe(a.recipeId), null);
  assert.deepEqual([...(await actions.listLightenHistory()), ...(await actions.listShopping())], []);
});

test("ukázkové recepty nejde upravit ani smazat", async () => {
  const before = await snapshot(null);
  signInAs(A);
  await actions.setFavorite(SAMPLE, true);
  await actions.deleteRecipe(SAMPLE);
  await actions.deleteMyData();
  await actions.deleteMyAccount(PASSWORD);
  assert.deepEqual(await snapshot(null), before);
});

test("neplatný a příliš dlouhý vstup se neuloží", async () => {
  signInAs(A);
  await assert.rejects(actions.saveRecipe({ ...recipe, title: "x".repeat(301) }));
  await assert.rejects(actions.saveRecipe({ ...recipe, source: "cizi" as "manual" }));
  await assert.rejects(actions.addPantryItem("x".repeat(201)));
  await assert.rejects(actions.removePantryItem("neni-uuid"));
  await assert.rejects(actions.addShoppingItems(Array(201).fill({ name: "mrkev", amount: 1, unit: "ks" })));
  assert.equal(await actions.getRecipe("neni-uuid"), null);
  assert.ok((await snapshot(A.id)).every((rows) => rows.length === 0));
});

test("plný účet další položku nepřijme", async () => {
  await q("INSERT INTO pantry_items (user_id, name) SELECT $1, 'položka ' || n FROM generate_series(1, 500) n", [A.id]);
  signInAs(A);
  await assert.rejects(actions.addPantryItem("ještě jedna"), /plný/);
  signInAs(B);
  await actions.addPantryItem("ještě jedna"); // strop je na účet
});

test("smazání účtu po něm nic nenechá a neuvolní denní strop AI", async () => {
  await fill(A);
  await ensureDemoData(A, "skupina");
  await feedback.POST(post({ kind: "bug", message: "Nejde to", author: "Anna" }));
  await q("INSERT INTO ai_usage VALUES ($1, current_date, 7)", [A.id]);
  assert.match((await actions.deleteMyAccount("jine-heslo")) ?? "", /Heslo/);
  assert.equal(await actions.deleteMyAccount(PASSWORD), null);

  const tables = await q("SELECT table_name FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'user_id'");
  assert.ok(tables.length >= 10);
  for (const { table_name } of tables) {
    assert.equal((await q(`SELECT 1 FROM ${table_name} WHERE user_id = $1`, [A.id])).length, 0, table_name);
  }
  assert.deepEqual(await q("SELECT user_email, author, message FROM feedback"), [{ user_email: null, author: null, message: "Nejde to" }]);
  assert.deepEqual(await q("SELECT sum(count)::int AS n FROM ai_usage"), [{ n: 7 }]);
  assert.equal((await q(`SELECT 1 FROM neon_auth."user" WHERE id = $1`, [A.id])).length, 0);
});

test("ukázkový účet nejde smazat, přegenerovat jde jen ten a v noci se vrátí sám", async () => {
  signInAs(A);
  await assert.rejects(actions.regenerateDemoData());
  signInAs(DEMO);
  await assert.rejects(actions.deleteMyData());
  await assert.rejects(actions.deleteMyAccount(PASSWORD));

  await ensureDemoData(DEMO);
  const own = () => q("SELECT 1 FROM recipes WHERE user_id = $1 AND title = 'Guláš'", [DEMO.id]);
  await actions.saveRecipe(recipe);
  await ensureDemoData(DEMO);
  assert.equal((await own()).length, 1, "během dne zůstává");
  await q("UPDATE demo_seeded SET seeded_at = now() - interval '25 hours' WHERE user_id = $1", [DEMO.id]);
  await ensureDemoData(DEMO);
  assert.equal((await own()).length, 0, "po noci je pryč");
  assert.equal((await q("SELECT 1 FROM recipes WHERE user_id = $1", [DEMO.id])).length, 5);
});

test("strop AI na účet je 15 volání denně", async () => {
  signInAs(A);
  await q("INSERT INTO ai_usage VALUES ($1, (now() AT TIME ZONE 'Europe/Prague')::date, 14)", [A.id]);
  assert.equal((await suggest.POST(post({ pantry: ["rýže", "vejce"] }))).status, 200);
  assert.equal((await suggest.POST(post({ pantry: ["rýže", "vejce"] }))).status, 429);
});

test("přehled počítá jen vlastní práci testerů a vidí ho jen provozovatel", async () => {
  await ensureDemoData(DEMO);
  await ensureDemoData(A, "skupina");
  await ensureDemoData(B);
  await fill(A);
  await feedback.POST(post({ kind: "rating", topic: "cook_done", rating: 1 }));
  const { accounts } = await loadOverview();
  assert.equal(accounts.length, 3);
  const row = accounts.find((x) => x.email === A.email)!;
  assert.deepEqual(
    [row.ref, row.lightened, row.recipes, row.cooked, row.thumbs_up, row.thumbs_down],
    ["skupina", 1, 1, 1, 1, 0],
  );
  assert.deepEqual([accounts.find((x) => x.email === B.email)!.recipes, accounts.find((x) => x.email === B.email)!.lightened], [0, 0]);

  assert.equal(isAdmin(A, "anna@example.com"), true);
  assert.equal(isAdmin({ ...A, emailVerified: false }, "anna@example.com"), false);
  assert.equal(isAdmin(B, "anna@example.com"), false);
  assert.equal(isAdmin(A, ""), false);
});

test("hromadné smazání nechá účty, zpětnou vazbu a ukázkové recepty", async () => {
  await fill(A);
  await feedback.POST(post({ kind: "bug", message: "Nejde to" }));
  const samples = await snapshot(null);
  const before = await snapshot(A.id);
  const run = (...args: string[]) => execFileSync(process.execPath, ["scripts/wipe-tester-data.mjs", ...args], { env: process.env });
  run();
  assert.deepEqual(await snapshot(A.id), before, "bez --smazat jen vypíše počty");
  run("--smazat");
  assert.ok((await snapshot(A.id)).every((rows) => rows.length === 0));
  assert.deepEqual(await snapshot(null), samples);
  assert.equal((await q("SELECT 1 FROM feedback")).length, 1);
  assert.equal((await q(`SELECT 1 FROM neon_auth."user"`)).length, 4);
});
