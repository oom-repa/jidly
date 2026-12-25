import { releaseAiCall } from "@/lib/ai-limit";
import { streamStructured } from "@/lib/llm/anthropic";
import { requireAiUser, takeAiCall } from "@/lib/llm/guard";
import { SUGGEST_SYSTEM, suggestUserPrompt } from "@/lib/llm/prompts";
import { SuggestRequestSchema, SuggestResponseSchema } from "@/lib/llm/schemas";

export const maxDuration = 300;

/** Funkce 1 – Co uvařím: spíž + preference → 3–5 receptů (streamovaný JSON). */
export async function POST(request: Request) {
  const user = await requireAiUser();
  if (user instanceof Response) return user;
  const parsed = SuggestRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Neplatný vstup." }, { status: 400 });
  const limited = await takeAiCall(user.id);
  if (limited) return limited;
  return streamStructured({
    system: SUGGEST_SYSTEM,
    user: suggestUserPrompt(parsed.data),
    schema: SuggestResponseSchema,
    maxTokens: 8000,
    onError: () => releaseAiCall(user.id),
  });
}
