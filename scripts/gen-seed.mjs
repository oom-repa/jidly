// Generuje supabase/seed.sql z src/data/*.json (idempotentní SQL).
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ingredients = JSON.parse(readFileSync(join(root, "src/data/ingredients.json"), "utf8"));
const recipes = JSON.parse(readFileSync(join(root, "src/data/sample-recipes.json"), "utf8"));

const q = (s) => (s == null ? "null" : `'${String(s).replace(/'/g, "''")}'`);
const n = (v) => (v == null ? "null" : String(v));

let sql = `-- GENEROVÁNO: npm run seed:gen (zdroj src/data/*.json). Idempotentní.
-- Katalog surovin (${ingredients.length} položek, z toho ${ingredients.filter((i) => i.staple).length} základních potravin)
insert into jidly.ingredient_catalog (name, category, is_staple_default) values
${ingredients.map((i) => `  (${q(i.name)}, ${q(i.category)}, ${i.staple ? "true" : "false"})`).join(",\n")}
on conflict (name) do update set category = excluded.category, is_staple_default = excluded.is_staple_default;

-- Ukázkové recepty (user_id null = veřejné, jen ke čtení)
`;

for (const r of recipes) {
  sql += `insert into jidly.recipes (id, user_id, title, description, servings, time_min, kcal_estimate, source)
values (${q(r.id)}, null, ${q(r.title)}, ${q(r.description)}, ${n(r.servings)}, ${n(r.time_min)}, ${n(r.kcal_estimate)}, 'manual')
on conflict (id) do nothing;
delete from jidly.recipe_ingredients where recipe_id = ${q(r.id)};
delete from jidly.recipe_steps where recipe_id = ${q(r.id)};
insert into jidly.recipe_ingredients (recipe_id, position, name, amount, unit) values
${r.ingredients.map((i, idx) => `  (${q(r.id)}, ${idx}, ${q(i.name)}, ${n(i.amount)}, ${q(i.unit)})`).join(",\n")};
insert into jidly.recipe_steps (recipe_id, position, text, timer_seconds) values
${r.steps.map((s, idx) => `  (${q(r.id)}, ${idx}, ${q(s.text)}, ${n(s.timer_seconds)})`).join(",\n")};

`;
}

writeFileSync(join(root, "supabase/seed.sql"), sql);
console.log(`seed.sql: ${ingredients.length} surovin, ${recipes.length} receptů`);
