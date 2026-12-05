-- Ukázkové recepty (fiktivní, user_id NULL = vidí je všichni, jen ke čtení).
-- Idempotentní: npm run db:seed lze pustit opakovaně.

INSERT INTO recipes (id, user_id, title, description, servings, time_min, kcal_estimate, source)
VALUES ('00000000-0000-4000-8000-000000000001', NULL, 'Rajčatové těstoviny s česnekem', 'Rychlá klasika z toho, co je skoro vždy doma.', 2, 25, 520, 'manual')
ON CONFLICT (id) DO NOTHING;
DELETE FROM recipe_ingredients WHERE recipe_id = '00000000-0000-4000-8000-000000000001';
DELETE FROM recipe_steps WHERE recipe_id = '00000000-0000-4000-8000-000000000001';
INSERT INTO recipe_ingredients (recipe_id, position, name, amount, unit) VALUES
  ('00000000-0000-4000-8000-000000000001', 0, 'špagety', 200, 'g'),
  ('00000000-0000-4000-8000-000000000001', 1, 'loupaná rajčata v konzervě', 400, 'g'),
  ('00000000-0000-4000-8000-000000000001', 2, 'česnek', 3, 'stroužky'),
  ('00000000-0000-4000-8000-000000000001', 3, 'cibule', 1, 'ks'),
  ('00000000-0000-4000-8000-000000000001', 4, 'olivový olej', 2, 'lžíce'),
  ('00000000-0000-4000-8000-000000000001', 5, 'parmazán', 30, 'g'),
  ('00000000-0000-4000-8000-000000000001', 6, 'bazalka', 1, 'hrst');
INSERT INTO recipe_steps (recipe_id, position, text, timer_seconds) VALUES
  ('00000000-0000-4000-8000-000000000001', 0, 'Dejte vařit osolenou vodu na těstoviny.', NULL),
  ('00000000-0000-4000-8000-000000000001', 1, 'Cibuli a česnek nakrájejte nadrobno a na olivovém oleji je 3 minuty restujte.', 180),
  ('00000000-0000-4000-8000-000000000001', 2, 'Přidejte rajčata, rozmačkejte je vařečkou, osolte, opepřete a vařte 10 minut.', 600),
  ('00000000-0000-4000-8000-000000000001', 3, 'Špagety uvařte podle návodu, obvykle 9 minut, a slijte.', 540),
  ('00000000-0000-4000-8000-000000000001', 4, 'Těstoviny promíchejte s omáčkou, podávejte s parmazánem a bazalkou.', NULL);

INSERT INTO recipes (id, user_id, title, description, servings, time_min, kcal_estimate, source)
VALUES ('00000000-0000-4000-8000-000000000002', NULL, 'Kuřecí kari s rýží', 'Krémové kari z kokosového mléka, hotové do půl hodiny.', 4, 35, 610, 'manual')
ON CONFLICT (id) DO NOTHING;
DELETE FROM recipe_ingredients WHERE recipe_id = '00000000-0000-4000-8000-000000000002';
DELETE FROM recipe_steps WHERE recipe_id = '00000000-0000-4000-8000-000000000002';
INSERT INTO recipe_ingredients (recipe_id, position, name, amount, unit) VALUES
  ('00000000-0000-4000-8000-000000000002', 0, 'kuřecí prsa', 500, 'g'),
  ('00000000-0000-4000-8000-000000000002', 1, 'kokosové mléko', 400, 'ml'),
  ('00000000-0000-4000-8000-000000000002', 2, 'cibule', 1, 'ks'),
  ('00000000-0000-4000-8000-000000000002', 3, 'česnek', 2, 'stroužky'),
  ('00000000-0000-4000-8000-000000000002', 4, 'zázvor', 2, 'cm'),
  ('00000000-0000-4000-8000-000000000002', 5, 'kari koření', 2, 'lžíce'),
  ('00000000-0000-4000-8000-000000000002', 6, 'paprika', 1, 'ks'),
  ('00000000-0000-4000-8000-000000000002', 7, 'rýže basmati', 300, 'g'),
  ('00000000-0000-4000-8000-000000000002', 8, 'olej', 2, 'lžíce');
INSERT INTO recipe_steps (recipe_id, position, text, timer_seconds) VALUES
  ('00000000-0000-4000-8000-000000000002', 0, 'Rýži propláchněte a dejte vařit podle návodu, asi 12 minut.', 720),
  ('00000000-0000-4000-8000-000000000002', 1, 'Kuře nakrájejte na kostky, osolte a na oleji zprudka opečte dozlatova.', NULL),
  ('00000000-0000-4000-8000-000000000002', 2, 'Přidejte nakrájenou cibuli, česnek, zázvor a papriku, restujte 4 minuty.', 240),
  ('00000000-0000-4000-8000-000000000002', 3, 'Zasypte kari kořením, krátce orestujte a zalijte kokosovým mlékem.', NULL),
  ('00000000-0000-4000-8000-000000000002', 4, 'Vařte na mírném ohni 15 minut, dochuťte solí a podávejte s rýží.', 900);

INSERT INTO recipes (id, user_id, title, description, servings, time_min, kcal_estimate, source)
VALUES ('00000000-0000-4000-8000-000000000003', NULL, 'Čočková polévka', 'Sytá polévka z červené čočky, vegetariánská a levná.', 4, 30, 320, 'manual')
ON CONFLICT (id) DO NOTHING;
DELETE FROM recipe_ingredients WHERE recipe_id = '00000000-0000-4000-8000-000000000003';
DELETE FROM recipe_steps WHERE recipe_id = '00000000-0000-4000-8000-000000000003';
INSERT INTO recipe_ingredients (recipe_id, position, name, amount, unit) VALUES
  ('00000000-0000-4000-8000-000000000003', 0, 'červená čočka', 250, 'g'),
  ('00000000-0000-4000-8000-000000000003', 1, 'mrkev', 2, 'ks'),
  ('00000000-0000-4000-8000-000000000003', 2, 'cibule', 1, 'ks'),
  ('00000000-0000-4000-8000-000000000003', 3, 'česnek', 2, 'stroužky'),
  ('00000000-0000-4000-8000-000000000003', 4, 'rajčatový protlak', 2, 'lžíce'),
  ('00000000-0000-4000-8000-000000000003', 5, 'vývar (kostka)', 1, 'ks'),
  ('00000000-0000-4000-8000-000000000003', 6, 'kmín', 1, 'lžička'),
  ('00000000-0000-4000-8000-000000000003', 7, 'olej', 2, 'lžíce'),
  ('00000000-0000-4000-8000-000000000003', 8, 'citron', 0.5, 'ks');
INSERT INTO recipe_steps (recipe_id, position, text, timer_seconds) VALUES
  ('00000000-0000-4000-8000-000000000003', 0, 'Cibuli, česnek a mrkev nakrájejte nadrobno a na oleji 5 minut restujte.', 300),
  ('00000000-0000-4000-8000-000000000003', 1, 'Přidejte protlak, kmín a propláchnutou čočku, zalijte 1,2 l vody a přidejte kostku vývaru.', NULL),
  ('00000000-0000-4000-8000-000000000003', 2, 'Vařte 20 minut, dokud se čočka nerozvaří.', 1200),
  ('00000000-0000-4000-8000-000000000003', 3, 'Dochuťte solí, pepřem a citronovou šťávou. Podle chuti rozmixujte.', NULL);

INSERT INTO recipes (id, user_id, title, description, servings, time_min, kcal_estimate, source)
VALUES ('00000000-0000-4000-8000-000000000004', NULL, 'Zapečené brambory s brokolicí a sýrem', 'Jedno-pekáčová večeře bez masa.', 4, 50, 480, 'manual')
ON CONFLICT (id) DO NOTHING;
DELETE FROM recipe_ingredients WHERE recipe_id = '00000000-0000-4000-8000-000000000004';
DELETE FROM recipe_steps WHERE recipe_id = '00000000-0000-4000-8000-000000000004';
INSERT INTO recipe_ingredients (recipe_id, position, name, amount, unit) VALUES
  ('00000000-0000-4000-8000-000000000004', 0, 'brambory', 1, 'kg'),
  ('00000000-0000-4000-8000-000000000004', 1, 'brokolice', 1, 'ks'),
  ('00000000-0000-4000-8000-000000000004', 2, 'eidam', 150, 'g'),
  ('00000000-0000-4000-8000-000000000004', 3, 'smetana na vaření 12%', 250, 'ml'),
  ('00000000-0000-4000-8000-000000000004', 4, 'vejce', 2, 'ks'),
  ('00000000-0000-4000-8000-000000000004', 5, 'česnek', 2, 'stroužky'),
  ('00000000-0000-4000-8000-000000000004', 6, 'muškátový oříšek', 1, 'špetka');
INSERT INTO recipe_steps (recipe_id, position, text, timer_seconds) VALUES
  ('00000000-0000-4000-8000-000000000004', 0, 'Troubu předehřejte na 200 °C. Brambory oloupejte a nakrájejte na tenké plátky.', NULL),
  ('00000000-0000-4000-8000-000000000004', 1, 'Brokolici rozeberte na růžičky a 3 minuty blanšírujte ve vroucí osolené vodě.', 180),
  ('00000000-0000-4000-8000-000000000004', 2, 'Smetanu rozšlehejte s vejci, prolisovaným česnekem, solí, pepřem a muškátovým oříškem.', NULL),
  ('00000000-0000-4000-8000-000000000004', 3, 'Do pekáče vrstvěte brambory a brokolici, zalijte směsí a posypte sýrem.', NULL),
  ('00000000-0000-4000-8000-000000000004', 4, 'Pečte 35 minut dozlatova.', 2100);

INSERT INTO recipes (id, user_id, title, description, servings, time_min, kcal_estimate, source)
VALUES ('00000000-0000-4000-8000-000000000005', NULL, 'Ovesná kaše s jablky a skořicí', 'Teplá sladká snídaně nebo lehká večeře.', 2, 15, 390, 'manual')
ON CONFLICT (id) DO NOTHING;
DELETE FROM recipe_ingredients WHERE recipe_id = '00000000-0000-4000-8000-000000000005';
DELETE FROM recipe_steps WHERE recipe_id = '00000000-0000-4000-8000-000000000005';
INSERT INTO recipe_ingredients (recipe_id, position, name, amount, unit) VALUES
  ('00000000-0000-4000-8000-000000000005', 0, 'ovesné vločky', 100, 'g'),
  ('00000000-0000-4000-8000-000000000005', 1, 'mléko', 400, 'ml'),
  ('00000000-0000-4000-8000-000000000005', 2, 'jablka', 1, 'ks'),
  ('00000000-0000-4000-8000-000000000005', 3, 'med', 1, 'lžíce'),
  ('00000000-0000-4000-8000-000000000005', 4, 'skořice', 1, 'lžička'),
  ('00000000-0000-4000-8000-000000000005', 5, 'vlašské ořechy', 20, 'g');
INSERT INTO recipe_steps (recipe_id, position, text, timer_seconds) VALUES
  ('00000000-0000-4000-8000-000000000005', 0, 'Vločky zalijte mlékem, přidejte špetku soli a přiveďte k varu.', NULL),
  ('00000000-0000-4000-8000-000000000005', 1, 'Vařte na mírném ohni 5 minut za občasného míchání.', 300),
  ('00000000-0000-4000-8000-000000000005', 2, 'Jablko nastrouhejte, vmíchejte do kaše se skořicí a medem.', NULL),
  ('00000000-0000-4000-8000-000000000005', 3, 'Podávejte posypané nasekanými ořechy.', NULL);
