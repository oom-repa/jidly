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
    console.error("[llm] chybí ANTHROPIC_API_KEY");
    await opts.onError?.();
    return Response.json({ error: "AI teď není dostupná, zkuste to později." }, { status: 503 });
  }
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      let stream: ReturnType<Anthropic["messages"]["stream"]> | undefined;
      let chars = 0;
      try {
        stream = new Anthropic().messages.stream({
          model: model(),
          max_tokens: opts.maxTokens,
          system: opts.system,
          messages: [{ role: "user", content: opts.user }],
          output_config: { format: zodOutputFormat(opts.schema) },
        });
        stream.on("text", (delta: string) => {
          chars += delta.length;
          controller.enqueue(encoder.encode(delta));
        });
        const message = await stream.finalMessage();
        if (message.stop_reason === "max_tokens") throw new Error("Odpověď modelu byla příliš dlouhá, zkuste to znovu.");
      } catch (error) {
        const stop = stream?.currentMessage?.stop_reason ?? null;
        console.error("[llm]", { stop_reason: stop, chars }, error);
        await opts.onError?.().catch((e) => console.error("[llm] releaseAiCall", e));
        // Prázdná odpověď (model odmítl nebo nic nevrátil) → srozumitelná hláška místo chyby parseru.
        const message =
          stop === "max_tokens"
            ? "Recept je na jedno odlehčení moc dlouhý. Zkuste ho zkrátit, nebo vložit jen jedno jídlo."
            : chars === 0
            ? stop === "refusal"
              ? "Tenhle obsah model odmítl zpracovat. Zkuste recept vložit jako text."
              : "Model nevrátil žádnou odpověď. Zkuste to znovu, nebo recept vložte jako text."
            : "Spojení s AI se přerušilo, zkuste to znovu.";
        controller.enqueue(encoder.encode(`${STREAM_ERROR}${message}`));
      }
      controller.close();
    },
  });
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
