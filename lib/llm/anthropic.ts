import Anthropic from "@anthropic-ai/sdk";
import type { ContentBlockParam } from "@anthropic-ai/sdk/resources/messages";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { STREAM_ERROR } from "./stream-protocol.ts";

const model = () => process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

/**
 * Zavolá Claude se strukturovaným výstupem (JSON podle zod schématu) a text odpovědi
 * rovnou streamuje klientovi – dlouhé generování tak nenarazí na limit funkce.
 * JSON skládá a validuje klient (lib/llm/client.ts). Klíč je jen na serveru.
 * onError se zavolá, když volání selže (vrácení započteného volání do denního limitu).
 */
export async function streamStructured(opts: {
  system: string;
  /** Text zadání, nebo bloky (text + obrázek) pro recept z fotky. */
  user: string | ContentBlockParam[];
  schema: z.ZodType;
  maxTokens: number;
  onError?: () => Promise<void>;
}): Promise<Response> {
  if (!process.env.ANTHROPIC_API_KEY) {
    await opts.onError?.();
    return Response.json({ error: "Na serveru chybí ANTHROPIC_API_KEY." }, { status: 503 });
  }
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const stream = new Anthropic().messages.stream({
          model: model(),
          max_tokens: opts.maxTokens,
          system: opts.system,
          messages: [{ role: "user", content: opts.user }],
          output_config: { format: zodOutputFormat(opts.schema) },
        });
        stream.on("text", (delta) => controller.enqueue(encoder.encode(delta)));
        const message = await stream.finalMessage();
        if (message.stop_reason === "max_tokens") throw new Error("Odpověď modelu byla příliš dlouhá, zkuste to znovu.");
      } catch (error) {
        console.error("[llm]", error);
        await opts.onError?.().catch((e) => console.error("[llm] releaseAiCall", e));
        const message = error instanceof Error ? error.message : String(error);
        controller.enqueue(encoder.encode(`${STREAM_ERROR}${message}`));
      }
      controller.close();
    },
  });
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
