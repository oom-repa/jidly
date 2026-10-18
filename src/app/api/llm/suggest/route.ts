import { NextResponse } from "next/server";
import { callStructured } from "@/lib/llm/anthropic";
import { SUGGEST_SYSTEM, suggestUserPrompt } from "@/lib/llm/prompts";
import { SuggestRequestSchema, SuggestResponseSchema } from "@/lib/llm/schemas";
import { errorResponse, parseBody } from "../_shared";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await parseBody(req, SuggestRequestSchema);
  if (body instanceof NextResponse) return body;
  try {
    const result = await callStructured({
      system: SUGGEST_SYSTEM,
      user: suggestUserPrompt(body),
      schema: SuggestResponseSchema,
      maxTokens: 4000,
    });
    // post-processing: vždy 3–5 receptů, rozumné hodnoty
    const recipes = result.recipes.slice(0, 5).map((r) => ({
      ...r,
      servings: Math.max(1, Math.round(r.servings || body.servings)),
      time_min: Math.max(1, Math.round(r.time_min)),
      kcal_per_serving: Math.max(0, Math.round(r.kcal_per_serving)),
      steps: r.steps.map((s) => ({
        ...s,
        timer_seconds: s.timer_seconds && s.timer_seconds > 0 ? Math.round(s.timer_seconds) : null,
      })),
    }));
    return NextResponse.json({ recipes });
  } catch (err) {
    return errorResponse(err);
  }
}
