-- Oblíbené ukázkové recepty (user_id NULL) zvlášť pro každého uživatele; vlastní recepty mají dál recipes.is_favorite.
CREATE TABLE recipe_favorites (
  user_id text NOT NULL,
  recipe_id uuid NOT NULL REFERENCES recipes (id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, recipe_id)
);

-- Množství a jednotka u položky nákupu (NULL = bez množství, třeba ručně přidaná položka).
ALTER TABLE shopping_list ADD COLUMN amount numeric, ADD COLUMN unit text;
