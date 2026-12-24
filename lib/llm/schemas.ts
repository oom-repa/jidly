import { z } from "zod";

/*
 * Zod schémata pro výstup Claude (structured outputs) a pro vstupy API.
 * Pozn.: pro output formát používáme jen nullable/enum/description (bez číselných
 * omezení), aby byl JSON schema kompatibilní se structured outputs.
 */

export const DietSchema = z.enum(["none", "vege", "gluten_free"]);
export const MealTypeSchema = z.enum(["lunch", "dinner", "sweet"]);

export const SuggestRequestSchema = z.object({
  pantry: z.array(z.string().trim().min(1).max(80)).min(1).max(200),
  staples: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
  servings: z.number().int().min(1).max(12).default(4),
  max_time_min: z.number().int().min(5).max(360).nullable().default(null),
  meal_type: MealTypeSchema.default("dinner"),
  diet: DietSchema.default("none"),
});
export type SuggestRequest = z.infer<typeof SuggestRequestSchema>;

export const LlmIngredientSchema = z.object({
  name: z.string().describe("Název suroviny česky, 1. pád, malými písmeny"),
  amount: z.number().nullable().describe("Množství, null pokud 'podle chuti'"),
  unit: z.string().nullable().describe("Jednotka: g, ml, ks, lžíce, lžička, hrst, špetka…"),
  have: z.boolean().describe("true = uživatel to má ve spíži nebo mezi základními potravinami"),
});

export const LlmStepSchema = z.object({
  text: z.string().describe("Jeden krok, jednoduchá věta, česky"),
  timer_seconds: z
    .number()
    .nullable()
    .describe("Pokud krok obsahuje dobu (peč 20 minut), délka v sekundách, jinak null"),
});

export const SuggestedRecipeSchema = z.object({
  title: z.string(),
  description: z.string().describe("Jedna věta, proč to uvařit"),
  time_min: z.number().describe("Celkový čas v minutách"),
  servings: z.number(),
  kcal_per_serving: z.number().describe("Odhad kcal na porci"),
  ingredients: z.array(LlmIngredientSchema),
  steps: z.array(LlmStepSchema),
});

export const SuggestResponseSchema = z.object({
  recipes: z.array(SuggestedRecipeSchema).describe("3 až 5 receptů"),
});
export type SuggestResponse = z.infer<typeof SuggestResponseSchema>;
export type SuggestedRecipe = z.infer<typeof SuggestedRecipeSchema>;

export const ImageMediaTypeSchema = z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]);

/** Recept k odlehčení: text (celý recept, nebo jen název jídla), odkaz na stránku s receptem, nebo fotka (base64). Právě jedno z toho. */
export const LightenRequestSchema = z
  .object({
    recipe_text: z.string().trim().min(3).max(8000).optional(),
    url: z.string().trim().url().max(2000).optional(),
    image: z
      .object({
        media_type: ImageMediaTypeSchema,
        data: z.string().min(100).max(4_000_000).describe("base64 bez prefixu data:"),
      })
      .optional(),
  })
  .refine((r) => [r.recipe_text, r.url, r.image].filter(Boolean).length === 1, "Pošlete text, odkaz, nebo fotku.");
export type LightenRequest = z.infer<typeof LightenRequestSchema>;

const PlainIngredientSchema = z.object({
  name: z.string(),
  amount: z.number().nullable(),
  unit: z.string().nullable(),
});

const NutritionSchema = z.object({
  protein_g: z.number().describe("Bílkoviny v g na porci (odhad)"),
  fat_g: z.number().describe("Tuky v g na porci (odhad)"),
  carbs_g: z.number().describe("Sacharidy v g na porci (odhad)"),
});

export const LightenResponseSchema = z.object({
  is_recipe: z.boolean().describe("false, pokud vstup neobsahuje žádný recept (pak ostatní pole vyplň prázdně)"),
  original_estimated: z
    .boolean()
    .describe("true = podklad byl jen název nebo fotka jídla a původní recept je odhad běžné receptury; false = suroviny jsou z podkladu"),
  original_title: z.string().describe("Název původního receptu přesně podle podkladu; když chybí, odvoď ho"),
  title: z.string().describe("Název odlehčené verze"),
  servings: z.number().describe("Počet porcí (odhadni, pokud není uvedeno)"),
  time_min: z.number().nullable(),
  original: z.object({
    ingredients: z.array(PlainIngredientSchema),
    kcal_per_serving: z.number().describe("Odhad kcal/porci původní verze"),
    nutrition: NutritionSchema,
  }),
  lightened: z.object({
    ingredients: z.array(PlainIngredientSchema),
    steps: z.array(LlmStepSchema).describe("Kroky odlehčené verze (týž postup, upravený pro náhrady)"),
    kcal_per_serving: z.number().describe("Odhad kcal/porci odlehčené verze"),
    nutrition: NutritionSchema,
  }),
  substitutions: z.array(
    z.object({
      original: z.string().describe("Původní surovina vč. množství, např. '200 ml 30% šlehačka'"),
      replacement: z.string().describe("Náhrada, např. '200 ml 12% smetana'"),
      kcal_saved_per_serving: z.number().describe("Ušetřené kcal na porci (odhad)"),
      note: z.string().describe("Dopad na chuť/konzistenci, jedna věta"),
    }),
  ),
  total_kcal_saved_per_serving: z.number(),
});
export type LightenResponse = z.infer<typeof LightenResponseSchema>;
