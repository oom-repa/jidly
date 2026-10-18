import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { LlmError } from "@/lib/llm/anthropic";

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T | NextResponse> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Neplatné tělo požadavku (očekávám JSON)." }, { status: 400 });
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Neplatný vstup.", issues: parsed.error.issues.slice(0, 5) },
      { status: 400 },
    );
  }
  return parsed.data;
}

export function errorResponse(err: unknown) {
  if (err instanceof LlmError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  console.error("[llm]", err);
  return NextResponse.json({ error: "Neočekávaná chyba serveru." }, { status: 500 });
}
