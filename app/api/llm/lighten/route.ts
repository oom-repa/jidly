import { AiLimitError, releaseAiCall, reserveAiCall } from "@/lib/ai-limit";
import { currentUser } from "@/lib/auth";
import { streamStructured } from "@/lib/llm/anthropic";
import { LIGHTEN_SYSTEM, lightenUserPrompt } from "@/lib/llm/prompts";
import { LightenRequestSchema, LightenResponseSchema } from "@/lib/llm/schemas";

export const maxDuration = 300;

/** Funkce 2 – Odlehči recept: volný text → původní vs. odlehčená verze + náhrady (streamovaný JSON). */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Nepřihlášený uživatel" }, { status: 401 });
  const parsed = LightenRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Recept je příliš krátký nebo dlouhý." }, { status: 400 });
  try {
    await reserveAiCall(user.id);
  } catch (error) {
    if (error instanceof AiLimitError) return Response.json({ error: error.message }, { status: 429 });
    throw error;
  }
  return streamStructured({
    system: LIGHTEN_SYSTEM,
    user: lightenUserPrompt(parsed.data),
    schema: LightenResponseSchema,
    maxTokens: 6000,
    onError: () => releaseAiCall(user.id),
  });
}
