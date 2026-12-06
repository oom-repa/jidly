import { AiLimitError, releaseAiCall, reserveAiCall } from "@/lib/ai-limit";
import { currentUser } from "@/lib/auth";
import { streamStructured } from "@/lib/llm/anthropic";
import { SUGGEST_SYSTEM, suggestUserPrompt } from "@/lib/llm/prompts";
import { SuggestRequestSchema, SuggestResponseSchema } from "@/lib/llm/schemas";

export const maxDuration = 300;

/** Funkce 1 – Co uvařím: spíž + preference → 3–5 receptů (streamovaný JSON). */
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Nepřihlášený uživatel" }, { status: 401 });
  const parsed = SuggestRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Neplatný vstup." }, { status: 400 });
  try {
    await reserveAiCall(user.id);
  } catch (error) {
    if (error instanceof AiLimitError) return Response.json({ error: error.message }, { status: 429 });
    throw error;
  }
  return streamStructured({
    system: SUGGEST_SYSTEM,
    user: suggestUserPrompt(parsed.data),
    schema: SuggestResponseSchema,
    maxTokens: 8000,
    onError: () => releaseAiCall(user.id),
  });
}
