import { NextResponse } from "next/server";
import { callStructured } from "@/lib/llm/anthropic";
import { LIGHTEN_SYSTEM, lightenUserPrompt } from "@/lib/llm/prompts";
import { LightenRequestSchema, LightenResponseSchema } from "@/lib/llm/schemas";
import { errorResponse, parseBody } from "../_shared";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = await parseBody(req, LightenRequestSchema);
  if (body instanceof NextResponse) return body;
  try {
    const result = await callStructured({
      system: LIGHTEN_SYSTEM,
      user: lightenUserPrompt(body),
      schema: LightenResponseSchema,
      maxTokens: 3000,
    });
    const round = (n: number) => Math.max(0, Math.round(n));
    return NextResponse.json({
      ...result,
      servings: Math.max(1, Math.round(result.servings || 4)),
      original: { ...result.original, kcal_per_serving: round(result.original.kcal_per_serving) },
      lightened: {
        ...result.lightened,
        kcal_per_serving: round(result.lightened.kcal_per_serving),
        steps: result.lightened.steps.map((s) => ({
          ...s,
          timer_seconds: s.timer_seconds && s.timer_seconds > 0 ? Math.round(s.timer_seconds) : null,
        })),
      },
      substitutions: result.substitutions.map((s) => ({
        ...s,
        kcal_saved_per_serving: Math.round(s.kcal_saved_per_serving),
      })),
      total_kcal_saved_per_serving: Math.round(result.total_kcal_saved_per_serving),
    });
  } catch (err) {
    return errorResponse(err);
  }
}
