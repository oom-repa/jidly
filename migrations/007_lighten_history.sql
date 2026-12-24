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
