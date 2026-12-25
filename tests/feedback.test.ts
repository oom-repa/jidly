import assert from "node:assert/strict";
import { test } from "node:test";
import { FeedbackInputSchema, cleanRef, issueBody, issueTitle } from "../lib/feedback.ts";

test("hodnocení receptu projde validací a má čitelné issue", () => {
  const input = FeedbackInputSchema.parse({
    kind: "rating",
    topic: "recipe_suggestion",
    subject: "Rizoto s houbami",
    rating: -1,
    reason: "too_complex",
  });
  const record = { ...input, user_email: "ukazka@nutrimation.com", pantry_count: 7 };
  assert.equal(issueTitle(record), "[Hodnocení] 👎 Navržený recept: Rizoto s houbami");
  const body = issueBody(record);
  assert.match(body, /Moc složité/);
  assert.match(body, /\| Položek ve spíži \| 7 \|/);
});

test("zpráva z panelu: titulek z první řádky, nepřihlášený účet", () => {
  const input = FeedbackInputSchema.parse({ kind: "bug", message: "Nejde uložit recept\nPodrobnosti…" });
  assert.equal(issueTitle(input), "[Chyba] Nejde uložit recept");
  assert.match(issueBody(input), /\| Účet \| nepřihlášený \|/);
});

test("neplatný typ a hodnocení neprojdou", () => {
  assert.equal(FeedbackInputSchema.safeParse({ kind: "spam" }).success, false);
  assert.equal(FeedbackInputSchema.safeParse({ kind: "rating", rating: 5 }).success, false);
});

test("?od= se očistí", () => {
  assert.equal(cleanRef(" Jan Novák "), "Jan Novák");
  assert.equal(cleanRef("<script>"), "script");
  assert.equal(cleanRef(""), null);
});
