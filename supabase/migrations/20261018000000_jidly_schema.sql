-- Jidly: vše výhradně ve schématu `jidly` (sdílený Supabase projekt).
-- Idempotentní: lze spouštět opakovaně.

create schema if not exists jidly;

grant usage on schema jidly to anon, authenticated, service_role;
alter default privileges in schema jidly grant all on tables to anon, authenticated, service_role;
alter default privileges in schema jidly grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema jidly grant all on functions to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Katalog surovin pro našeptávač (seed, čtení pro přihlášené)
-- ---------------------------------------------------------------------------
create table if not exists jidly.ingredient_catalog (
  id bigint generated always as identity primary key,
  name text not null unique,
  category text not null,
  is_staple_default boolean not null default false
);

-- ---------------------------------------------------------------------------
-- Nastavení uživatele (příznak inicializace základních potravin, preference)
-- ---------------------------------------------------------------------------
create table if not exists jidly.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  staples_initialized boolean not null default false,
  default_servings int not null default 4,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Spíž: co mám doma. is_staple = položka ze sekce ZÁKLADNÍ POTRAVINY
-- ---------------------------------------------------------------------------
create table if not exists jidly.pantry_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  is_staple boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists pantry_items_user_name_uidx
  on jidly.pantry_items (user_id, lower(name));

-- ---------------------------------------------------------------------------
-- Recepty. user_id null = veřejný ukázkový recept (seed), pouze ke čtení.
-- ---------------------------------------------------------------------------
create table if not exists jidly.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  title text not null,
  description text,
  servings int not null default 4 check (servings > 0),
  time_min int check (time_min is null or time_min >= 0),
  kcal_estimate int check (kcal_estimate is null or kcal_estimate >= 0),
  source text not null default 'manual' check (source in ('generated', 'lightened', 'manual')),
  is_favorite boolean not null default false,
  -- u odlehčených receptů: původní text, tabulka náhrad, ušetřené kcal
  lightening jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists recipes_user_idx on jidly.recipes (user_id, created_at desc);

create table if not exists jidly.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references jidly.recipes (id) on delete cascade,
  position int not null default 0,
  name text not null,
  amount numeric,
  unit text
);
create index if not exists recipe_ingredients_recipe_idx on jidly.recipe_ingredients (recipe_id, position);

create table if not exists jidly.recipe_steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references jidly.recipes (id) on delete cascade,
  position int not null,
  text text not null,
  timer_seconds int check (timer_seconds is null or timer_seconds > 0)
);
create index if not exists recipe_steps_recipe_idx on jidly.recipe_steps (recipe_id, position);

-- ---------------------------------------------------------------------------
-- Nákupní seznam
-- ---------------------------------------------------------------------------
create table if not exists jidly.shopping_list (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  checked boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists shopping_list_user_idx on jidly.shopping_list (user_id, created_at);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function jidly.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists recipes_set_updated_at on jidly.recipes;
create trigger recipes_set_updated_at before update on jidly.recipes
  for each row execute function jidly.set_updated_at();

drop trigger if exists user_settings_set_updated_at on jidly.user_settings;
create trigger user_settings_set_updated_at before update on jidly.user_settings
  for each row execute function jidly.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table jidly.ingredient_catalog enable row level security;
alter table jidly.user_settings enable row level security;
alter table jidly.pantry_items enable row level security;
alter table jidly.recipes enable row level security;
alter table jidly.recipe_ingredients enable row level security;
alter table jidly.recipe_steps enable row level security;
alter table jidly.shopping_list enable row level security;

-- katalog: čtení pro přihlášené
drop policy if exists "catalog_select" on jidly.ingredient_catalog;
create policy "catalog_select" on jidly.ingredient_catalog
  for select to authenticated using (true);

-- user_settings
drop policy if exists "user_settings_all" on jidly.user_settings;
create policy "user_settings_all" on jidly.user_settings
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- pantry_items
drop policy if exists "pantry_items_all" on jidly.pantry_items;
create policy "pantry_items_all" on jidly.pantry_items
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- recipes: vlastní plně, veřejné ukázky (user_id null) jen čtení
drop policy if exists "recipes_select" on jidly.recipes;
create policy "recipes_select" on jidly.recipes
  for select to authenticated
  using (auth.uid() = user_id or user_id is null);
drop policy if exists "recipes_insert" on jidly.recipes;
create policy "recipes_insert" on jidly.recipes
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "recipes_update" on jidly.recipes;
create policy "recipes_update" on jidly.recipes
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "recipes_delete" on jidly.recipes;
create policy "recipes_delete" on jidly.recipes
  for delete to authenticated using (auth.uid() = user_id);

-- recipe_ingredients / recipe_steps: přes vlastnictví receptu
drop policy if exists "recipe_ingredients_select" on jidly.recipe_ingredients;
create policy "recipe_ingredients_select" on jidly.recipe_ingredients
  for select to authenticated
  using (exists (select 1 from jidly.recipes r where r.id = recipe_id and (r.user_id = auth.uid() or r.user_id is null)));
drop policy if exists "recipe_ingredients_write" on jidly.recipe_ingredients;
create policy "recipe_ingredients_write" on jidly.recipe_ingredients
  for all to authenticated
  using (exists (select 1 from jidly.recipes r where r.id = recipe_id and r.user_id = auth.uid()))
  with check (exists (select 1 from jidly.recipes r where r.id = recipe_id and r.user_id = auth.uid()));

drop policy if exists "recipe_steps_select" on jidly.recipe_steps;
create policy "recipe_steps_select" on jidly.recipe_steps
  for select to authenticated
  using (exists (select 1 from jidly.recipes r where r.id = recipe_id and (r.user_id = auth.uid() or r.user_id is null)));
drop policy if exists "recipe_steps_write" on jidly.recipe_steps;
create policy "recipe_steps_write" on jidly.recipe_steps
  for all to authenticated
  using (exists (select 1 from jidly.recipes r where r.id = recipe_id and r.user_id = auth.uid()))
  with check (exists (select 1 from jidly.recipes r where r.id = recipe_id and r.user_id = auth.uid()));

-- shopping_list
drop policy if exists "shopping_list_all" on jidly.shopping_list;
create policy "shopping_list_all" on jidly.shopping_list
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select on jidly.ingredient_catalog to authenticated;
grant select, insert, update, delete on jidly.user_settings, jidly.pantry_items, jidly.recipes,
  jidly.recipe_ingredients, jidly.recipe_steps, jidly.shopping_list to authenticated;

-- Supabase API: schéma `jidly` je nutné přidat do "Exposed schemas" (Settings → API).
