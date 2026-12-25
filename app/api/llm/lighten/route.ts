import type { ContentBlockParam } from "@anthropic-ai/sdk/resources/messages";
import { releaseAiCall } from "@/lib/ai-limit";
import { streamStructured } from "@/lib/llm/anthropic";
import { requireAiUser, takeAiCall } from "@/lib/llm/guard";
import { LIGHTEN_SYSTEM, lightenUserPrompt } from "@/lib/llm/prompts";
import { LightenRequestSchema, LightenResponseSchema } from "@/lib/llm/schemas";
import { fetchRecipePage, RecipePageError } from "@/lib/recipe-page";

export const maxDuration = 300;

/**
 * Hlavní funkce Nutrimation – odlehčení receptu. Vstup: text, odkaz na stránku s receptem, nebo fotka.
 * Výstup: původní vs. odlehčená verze, náhrady, úspora kcal a živiny (streamovaný JSON).
 */
export async function POST(request: Request) {
  const user = await requireAiUser();
  if (user instanceof Response) return user;
  const parsed = LightenRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: "Vložte recept, název jídla, odkaz, nebo fotku do 3 MB." }, { status: 400 });
  const req = parsed.data;

  let pageText: string | undefined;
  if (req.url) {
    try {
      pageText = await fetchRecipePage(req.url);
    } catch (error) {
      if (error instanceof RecipePageError) return Response.json({ error: error.message }, { status: 422 });
      throw error;
    }
  }

  const limited = await takeAiCall(user.id);
  if (limited) return limited;

  const text = lightenUserPrompt({ ...req, page_text: pageText });
  const content: string | ContentBlockParam[] = req.image
    ? [
        { type: "image", source: { type: "base64", media_type: req.image.media_type, data: req.image.data } },
        { type: "text", text },
      ]
    : text;

  return streamStructured({
    system: LIGHTEN_SYSTEM,
    user: content,
    schema: LightenResponseSchema,
    maxTokens: 16000,
    onError: () => releaseAiCall(user.id),
  });
}
