-- Zpětná vazba z appky (components/Feedback.tsx → app/api/feedback). Zároveň se posílá jako issue
-- do soukromého repa (FEEDBACK_GITHUB_REPO), sem se uloží odkaz na něj.
-- kind: bug | idea | impression (panel) nebo rating (palec u receptu, „Povedlo se?“ po vaření).
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  topic text,            -- u hodnocení: recipe_suggestion | cook_done
  subject text,          -- název receptu, kterého se hodnocení týká
  rating smallint,       -- 1 = palec nahoru, -1 = palec dolů
  reason text,           -- u palce dolů: not_tasty | too_complex | wrong_ingredients
  message text,
  author text,           -- nepovinné „Kdo jste“
  ref text,              -- ?od=jmeno z odkazu (cookie)
  user_id text,
  user_email text,
  page_url text,
  app_version text,
  user_agent text,
  viewport text,
  last_error text,
  pantry_count int,      -- jen počet položek ve spíži, nikdy obsah
  github_issue_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX feedback_created_at_idx ON feedback (created_at DESC);
