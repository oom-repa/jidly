import { z } from "zod";

// Kontrola vstupů server actions (app/actions.ts): tvar, délky a počty. Stropy jsou schválně vysoké,
// běžný recept na ně nenarazí. Testy v tests/input-schemas.test.ts.

/** Kolik toho smí mít jeden účet. */
export const ACCOUNT_LIMITS = { recipes: 500, pantry: 500, shopping: 500 } as const;

const MAX_LIGHTENING_JSON = 100_000;

export const IdSchema = z.uuid();
export const IdListSchema = z.array(IdSchema).max(500);
export const FlagSchema = z.boolean();
export const NameSchema = z.string().trim().min(1).max(200);
export const PasswordSchema = z.string().min(1).max(128);

const text = (max: number) => z.string().trim().max(max);
const int = (max: number) => z.number().int().min(0).max(max);
const count = z.number().finite().min(0).max(1_000_000);

export const IngredientSchema = z.object({ name: text(300), amount: count.nullable(), unit: text(60).nullable() });
/** Položky s prázdným jménem se přeskočí v lib/shopping.ts. */
export const ShoppingItemsSchema = z.array(IngredientSchema).max(200);

const LooseIngredient = z.object({ name: text(300), amount: z.number().nullable(), unit: text(100).nullable() });
const Nutrition = z.object({ protein_g: z.number(), fat_g: z.number(), carbs_g: z.number() });

export const LighteningSchema = z
  .object({
    original_text: z.string().max(10_000),
    original_kcal_per_serving: z.number().nullable(),
    original_ingredients: z.array(LooseIngredient).max(200),
    substitutions: z
      .array(z.object({ original: text(1000), replacement: text(1000), kcal_saved_per_serving: z.number(), note: text(2000) }))
      .max(100),
    total_kcal_saved_per_serving: z.number(),
    original_nutrition: Nutrition.nullish(),
    lightened_nutrition: Nutrition.nullish(),
    input_kind: z.enum(["text", "url", "photo"]).optional(),
    source_url: z.string().max(2000).nullish(),
    original_estimated: z.boolean().optional(),
    base_servings: z.number().min(0).max(1000).optional(),
  })
  .refine((l) => JSON.stringify(l).length <= MAX_LIGHTENING_JSON, "Příliš dlouhý recept.");

export const RecipeInputSchema = z.object({
  title: z.string().trim().min(1).max(300),
  description: text(2000).nullable(),
  servings: z.number().int().min(1).max(50),
  time_min: int(100_000).nullable(),
  kcal_estimate: int(100_000).nullable(),
  source: z.enum(["generated", "lightened", "manual"]),
  is_favorite: z.boolean().optional(),
  lightening: LighteningSchema.nullable(),
  ingredients: z.array(IngredientSchema).max(100),
  steps: z.array(z.object({ text: text(3000), timer_seconds: int(1_000_000).nullable() })).max(100),
});
