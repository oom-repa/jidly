// Smaže data všech testerů najednou: recepty, historii, oblíbené, spíž, nákup a nastavení.
// Nechá účty (neon_auth), zpětnou vazbu, ukázkové recepty (user_id NULL), původ účtů a počítadla AI.
// Ukázková data dostanou lidé při dalším přihlášení znovu. Předtím udělat snapshot větve v Neonu.
// Spuštění: npm run db:wipe-testers            → jen vypíše, co by smazal
//           npm run db:wipe-testers -- --smazat → smaže
import pg from "pg";

const TABLES = ["lighten_history", "recipe_favorites", "recipes", "pantry_items", "shopping_list", "user_settings", "demo_seeded"];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows: [where] } = await client.query("SELECT current_database() AS db");
console.log(`Databáze ${where.db} na ${client.host}`);
const wipe = process.argv.includes("--smazat");
await client.query("BEGIN");
for (const table of TABLES) {
  const { rowCount } = await client.query(`DELETE FROM ${table} WHERE user_id IS NOT NULL`);
  console.log(`${table}: ${rowCount}`);
}
await client.query(wipe ? "COMMIT" : "ROLLBACK");
await client.end();
console.log(wipe ? "Smazáno." : "Nic se nesmazalo, šlo o zkoušku. Ke smazání přidejte --smazat.");
