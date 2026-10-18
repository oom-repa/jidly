import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

export class LlmError extends Error {
  constructor(
    message: string,
    public status = 500,
  ) {
    super(message);
  }
}

let client: Anthropic | null = null;
function getClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new LlmError("Chybí ANTHROPIC_API_KEY na serveru.", 503);
  if (!client) client = new Anthropic({ apiKey });
  return client;
}

/** Vytáhne JSON i z případného textu kolem (ochrana proti ``` blokům). */
function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start === -1 || end === -1) throw new LlmError("Model nevrátil JSON.", 502);
    return JSON.parse(trimmed.slice(start, end + 1));
  }
}

/**
 * Zavolá Claude se structured outputs a výsledek zvaliduje zodem.
 * Klíč je pouze na serveru; tato funkce se smí volat jen z route handlerů.
 */
export async function callStructured<T extends z.ZodType>(opts: {
  system: string;
  user: string;
  schema: T;
  maxTokens: number;
}): Promise<z.infer<T>> {
  const anthropic = getClient();
  let message: Anthropic.Message;
  try {
    message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: opts.maxTokens,
      system: opts.system,
      messages: [{ role: "user", content: opts.user }],
      output_config: { format: zodOutputFormat(opts.schema) },
    });
  } catch (err) {
    const status = err instanceof Anthropic.APIError ? err.status : 502;
    const detail = err instanceof Error ? err.message : String(err);
    throw new LlmError(`Volání modelu selhalo: ${detail}`, status === 429 ? 429 : 502);
  }
  if (message.stop_reason === "max_tokens") {
    throw new LlmError("Odpověď modelu byla příliš dlouhá, zkuste to znovu.", 502);
  }
  const text = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const parsed = opts.schema.safeParse(extractJson(text));
  if (!parsed.success) {
    throw new LlmError("Odpověď modelu neprošla validací.", 502);
  }
  return parsed.data;
}
