-- Nutrimation: spíž, recepty, nákupní seznam.
-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
-- Oprávnění (uživatel vidí jen svá data) se kontrolují na serveru v app/actions.ts.

-- Nastavení uživatele: zda už dostal výchozí základní potraviny.
CREATE TABLE user_settings (
  user_id text PRIMARY KEY,
  staples_initialized boolean NOT NULL DEFAULT false
);

-- Spíž: co mám doma. is_staple = sekce ZÁKLADNÍ POTRAVINY.
CREATE TABLE pantry_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  name text NOT NULL,
  is_staple boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX pantry_items_user_name ON pantry_items (user_id, lower(name));

-- Recepty. user_id NULL = ukázkový recept ze seedu, všichni ho jen čtou.
CREATE TABLE recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text,
  title text NOT NULL,
  description text,
  servings int NOT NULL DEFAULT 4,
  time_min int,
  kcal_estimate int,
  source text NOT NULL DEFAULT 'manual' CHECK (source IN ('generated', 'lightened', 'manual')),
  is_favorite boolean NOT NULL DEFAULT false,
  -- u odlehčených receptů: původní text, původní ingredience, tabulka náhrad, ušetřené kcal
  lightening jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX recipes_user ON recipes (user_id, created_at DESC);

CREATE TABLE recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  position int NOT NULL,
  name text NOT NULL,
  amount numeric,
  unit text
);
CREATE INDEX recipe_ingredients_recipe ON recipe_ingredients (recipe_id, position);

CREATE TABLE recipe_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  position int NOT NULL,
  text text NOT NULL,
  timer_seconds int
);
CREATE INDEX recipe_steps_recipe ON recipe_steps (recipe_id, position);

CREATE TABLE shopping_list (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  name text NOT NULL,
  checked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX shopping_list_user ON shopping_list (user_id, created_at);

-- Historie odlehčení: každý výsledek se zapíše sám, i když ho uživatel neuloží do Mých receptů.
-- Limit na uživatele hlídá lib/history.ts (starší záznamy maže další zápis).
CREATE TABLE lighten_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  input jsonb NOT NULL,      -- původní zadání: { kind, original, url }; fotka se neukládá
  result jsonb NOT NULL,     -- celá odpověď AI po normalizaci (LightenResponse)
  servings int NOT NULL,     -- naposledy zvolený počet porcí
  recipe_id uuid REFERENCES recipes (id) ON DELETE SET NULL, -- recept uložený z tohoto odlehčení
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX lighten_history_user_idx ON lighten_history (user_id, created_at DESC);
CREATE INDEX lighten_history_recipe_idx ON lighten_history (recipe_id);

-- Už odeslané e-maily k účtu podle event_id webhooku Neon Auth (lib/webhook-once.ts); starší než den maže další odeslání.
CREATE TABLE sent_webhooks (
  event_id text PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
