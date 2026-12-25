import { z } from "zod";

// Zpětná vazba: sdílené typy, validace a text issue. Čistý modul (bez Next/DB), testy v tests/feedback.test.ts.

export const APP_NAME = "nutrimation";
export const DEFAULT_FEEDBACK_REPO = "oom-repa/zpetna-vazba";
/** Cookie s `?od=jmeno` z odkazu pro konkrétního člověka. */
export const REF_COOKIE = "nutrimation_od";

export const KIND_LABELS = { bug: "Chyba", idea: "Nápad", impression: "Dojem", rating: "Hodnocení" } as const;
export const TOPIC_LABELS = { recipe_suggestion: "Navržený recept", cook_done: "Po dovaření" } as const;
export const REASON_LABELS = {
  not_tasty: "Nechutná",
  too_complex: "Moc složité",
  wrong_ingredients: "Nesedí suroviny",
} as const;

const keys = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
const short = (max: number) => z.string().trim().max(max).optional().nullable();

/** Co posílá prohlížeč. Účet, verzi a počet položek ve spíži doplní server. */
export const FeedbackInputSchema = z.object({
  kind: z.enum(keys(KIND_LABELS)),
  topic: z.enum(keys(TOPIC_LABELS)).optional().nullable(),
  subject: short(200),
  rating: z.union([z.literal(1), z.literal(-1)]).optional().nullable(),
  reason: z.enum(keys(REASON_LABELS)).optional().nullable(),
  message: short(5000),
  author: short(120),
  page_url: short(500),
  user_agent: short(500),
  viewport: short(40),
  last_error: short(1000),
});
export type FeedbackInput = z.infer<typeof FeedbackInputSchema>;

export type FeedbackRecord = FeedbackInput & {
  ref?: string | null;
  user_email?: string | null;
  role?: string | null;
  app_version?: string | null;
  pantry_count?: number | null;
};

/** Normalizace `?od=` (krátké jméno, jen bezpečné znaky). */
export function cleanRef(value: string | null | undefined): string | null {
  const v = (value ?? "").trim().slice(0, 60).replace(/[^\p{L}\p{N} ._-]/gu, "");
  return v || null;
}

export function issueTitle(f: FeedbackRecord): string {
  const kind = KIND_LABELS[f.kind];
  if (f.kind === "rating") {
    const thumb = f.rating === 1 ? "👍" : "👎";
    const topic = f.topic ? TOPIC_LABELS[f.topic] : "Hodnocení";
    return `[${kind}] ${thumb} ${topic}${f.subject ? `: ${f.subject}` : ""}`.slice(0, 200);
  }
  const first = (f.message ?? "").split("\n")[0].trim();
  return `[${kind}] ${first.length > 80 ? first.slice(0, 77) + "…" : first || "(bez textu)"}`;
}

export function issueBody(f: FeedbackRecord): string {
  const lines: string[] = [];
  if (f.kind === "rating") {
    lines.push(`**Hodnocení:** ${f.rating === 1 ? "👍 palec nahoru" : "👎 palec dolů"}`);
    if (f.topic) lines.push(`**Kdy:** ${TOPIC_LABELS[f.topic]}`);
    if (f.subject) lines.push(`**Recept:** ${f.subject}`);
    if (f.reason) lines.push(`**Důvod:** ${REASON_LABELS[f.reason]}`);
  }
  if (f.message) lines.push("", f.message);
  lines.push("", "---", "| | |", "|---|---|");
  const row = (k: string, v: string | number | null | undefined) => {
    if (v !== null && v !== undefined && v !== "") lines.push(`| ${k} | ${String(v).replace(/\|/g, "\\|").replace(/\n/g, " ")} |`);
  };
  row("Typ", KIND_LABELS[f.kind]);
  row("Kdo jste", f.author);
  row("Odkaz od", f.ref);
  row("Účet", f.user_email ?? "nepřihlášený");
  row("Role", f.role);
  row("Stránka", f.page_url);
  row("Verze", f.app_version);
  row("Prohlížeč", f.user_agent);
  row("Okno", f.viewport);
  row("Položek ve spíži", f.pantry_count);
  row("Poslední chyba", f.last_error);
  return lines.join("\n");
}
