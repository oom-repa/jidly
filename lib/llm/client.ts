import type { z } from "zod";
import { STREAM_ERROR } from "./stream-protocol.ts";

/**
 * Zavolá LLM routu, přečte streamovaný JSON, zvaliduje ho schématem a vrátí výsledek.
 * onProgress dostává počet přijatých znaků (pro ukazatel průběhu).
 */
export async function fetchStructured<T extends z.ZodType>(
  url: string,
  body: unknown,
  schema: T,
  onProgress?: (chars: number) => void,
): Promise<z.infer<T>> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok || !res.body) {
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(json.error ?? `Požadavek selhal (${res.status}).`);
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    text += value;
    onProgress?.(text.length);
  }
  return parseStreamed(text, schema);
}

/** Složený text streamu → zvalidovaný objekt (čistá funkce, testovaná v tests/llm.test.ts). */
export function parseStreamed<T extends z.ZodType>(text: string, schema: T): z.infer<T> {
  const errorAt = text.indexOf(STREAM_ERROR);
  if (errorAt !== -1) throw new Error(`Volání modelu selhalo: ${text.slice(errorAt + STREAM_ERROR.length)}`);
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("Model nevrátil platný JSON, zkuste to znovu.");
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) throw new Error("Odpověď modelu neprošla kontrolou, zkuste to znovu.");
  return parsed.data;
}
