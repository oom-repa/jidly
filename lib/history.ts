import { z } from "zod";
import { LightenResponseSchema } from "./llm/schemas.ts";
import { MAX_SERVINGS } from "./servings.ts";

// Historie odlehčení (tabulka lighten_history). Testy v tests/history.test.ts.

/** Kolik posledních odlehčení si pamatujeme na uživatele. */
export const HISTORY_LIMIT = 30;

/** Co prohlížeč posílá k zápisu: zadání, odpověď AI a zvolený počet porcí. */
export const HistoryEntrySchema = z.object({
  input: z.object({
    kind: z.enum(["text", "url", "photo"]),
    original: z.string().max(10_000),
    url: z.string().max(2000).nullable(),
  }),
  result: LightenResponseSchema.refine((r) => JSON.stringify(r).length <= 100_000, "Příliš dlouhý recept."),
  servings: z.number().int().min(1).max(MAX_SERVINGS),
});
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;
export type HistoryInput = HistoryEntry["input"];

export type HistoryDetail = HistoryEntry & { id: string; recipe_id: string | null };

export type HistoryItem = {
  id: string;
  title: string;
  kcal_saved: number;
  recipe_id: string | null;
  created_at: string;
};
