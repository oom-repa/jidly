// Načtení serverového kódu appky do node --test: alias "@/", importy bez přípony, JSON a náhrady za přihlášení a Next.
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = new URL("../../", import.meta.url);
const stub = new URL("./stubs.ts", import.meta.url).href;
const STUBBED = new Set([new URL("lib/auth", root).href, new URL("lib/llm/anthropic", root).href]);

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "next/headers" || specifier === "next/server") return { url: stub, shortCircuit: true };
    const ours = specifier.startsWith("@/") || (specifier.startsWith(".") && context.parentURL?.startsWith("file:") && !context.parentURL.includes("/node_modules/"));
    if (!ours) return next(specifier, context);
    const url = specifier.startsWith("@/") ? new URL(specifier.slice(2), root) : new URL(specifier, context.parentURL);
    if (STUBBED.has(url.href.replace(/\.ts$/, ""))) return { url: stub, shortCircuit: true };
    const path = fileURLToPath(url);
    const file = [path, `${path}.ts`].find((p) => /\.\w+$/.test(p) && existsSync(p));
    return next(file ? pathToFileURL(file).href : specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".json") || url.includes("/node_modules/")) return next(url, context);
    return { format: "module", shortCircuit: true, source: `export default ${readFileSync(new URL(url), "utf8")}` };
  },
});
