// Načtení receptu z odkazu: kontrola adresy a převod HTML na text pro model.
// Čisté funkce (bez sítě) jsou testované v tests/recipe-page.test.ts.

export const MAX_PAGE_TEXT = 8000;

/** Jen veřejné http(s) adresy; žádné localhost, interní jména ani IP adresy (ochrana serveru). */
export function isAllowedRecipeUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;
  const host = url.hostname.toLowerCase();
  if (!host.includes(".")) return false;
  if (/^[\d.]+$/.test(host) || host.startsWith("[")) return false; // IP adresy
  if (/(^|\.)(localhost|local|internal|lan|home|intranet|corp)$/.test(host)) return false;
  return true;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

type Json = unknown;

function findRecipe(node: Json): Record<string, Json> | null {
  if (Array.isArray(node)) {
    for (const n of node) {
      const found = findRecipe(n);
      if (found) return found;
    }
    return null;
  }
  if (!node || typeof node !== "object") return null;
  const obj = node as Record<string, Json>;
  const type = obj["@type"];
  if (type === "Recipe" || (Array.isArray(type) && type.includes("Recipe"))) return obj;
  return findRecipe(obj["@graph"] ?? null);
}

function asText(v: Json): string[] {
  if (v == null) return [];
  if (typeof v === "string" || typeof v === "number") return [decodeEntities(String(v)).trim()].filter(Boolean);
  if (Array.isArray(v)) return v.flatMap(asText);
  if (typeof v === "object") {
    const o = v as Record<string, Json>;
    if (o.itemListElement) return asText(o.itemListElement);
    return asText(o.text ?? o.name ?? null);
  }
  return [];
}

/** Strukturovaný recept ze schema.org JSON-LD (má ho většina receptových webů), jinak null. */
export function recipeFromJsonLd(html: string): string | null {
  const blocks = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, body] of blocks) {
    let json: Json;
    try {
      json = JSON.parse(body.trim());
    } catch {
      continue;
    }
    const r = findRecipe(json);
    if (!r) continue;
    const lines = [
      asText(r.name).join(" "),
      r.recipeYield ? `Porce: ${asText(r.recipeYield).join(", ")}` : "",
      "Suroviny:",
      ...asText(r.recipeIngredient).map((i) => `- ${i}`),
      "Postup:",
      ...asText(r.recipeInstructions).map((s, i) => `${i + 1}. ${s}`),
    ];
    const text = lines.filter(Boolean).join("\n");
    if (text.length > 40) return text.slice(0, MAX_PAGE_TEXT);
  }
  return null;
}

/** Hrubý text stránky bez skriptů, stylů a značek. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|nav|footer|header|form)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(br|\/p|\/li|\/h\d|\/div|\/tr)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .replace(/\n{2,}/g, "\n")
    .trim()
    .slice(0, MAX_PAGE_TEXT);
}

export function pageToRecipeText(html: string): string {
  return recipeFromJsonLd(html) ?? htmlToText(html);
}

export class RecipePageError extends Error {}

/** Stáhne stránku s receptem (na serveru) a vrátí text pro model. */
export async function fetchRecipePage(url: string): Promise<string> {
  if (!isAllowedRecipeUrl(url)) throw new RecipePageError("Tenhle odkaz neumíme otevřít. Zkuste běžnou webovou adresu receptu.");
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; Nutrimation/1.0)", accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new RecipePageError("Stránku se nepodařilo načíst. Zkuste recept zkopírovat jako text.");
  }
  if (!isAllowedRecipeUrl(res.url || url)) throw new RecipePageError("Odkaz přesměroval na adresu, kterou neotevíráme.");
  if (!res.ok) throw new RecipePageError(`Stránka vrátila chybu ${res.status}. Zkuste recept zkopírovat jako text.`);
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("html") && !type.includes("text")) throw new RecipePageError("Odkaz nevede na webovou stránku.");
  const html = (await res.text()).slice(0, 2_000_000);
  const text = pageToRecipeText(html);
  if (text.length < 40) throw new RecipePageError("Na stránce jsme nenašli žádný text receptu. Zkuste ho zkopírovat jako text.");
  return text;
}
