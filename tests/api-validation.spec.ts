import { expect, test } from "@playwright/test";

/** Serverová route validuje vstup zodem (bez volání modelu). */
test("api/llm/suggest odmítne neplatný vstup (400) a bez klíče vrátí 503", async ({ request }) => {
  const bad = await request.post("/api/llm/suggest", { data: { pantry: [] } });
  expect(bad.status()).toBe(400);
  expect((await bad.json()).error).toBe("Neplatný vstup.");

  const noKey = await request.post("/api/llm/suggest", { data: { pantry: ["vejce"] } });
  expect(noKey.status()).toBe(503);
});

test("api/llm/lighten odmítne příliš krátký text", async ({ request }) => {
  const res = await request.post("/api/llm/lighten", { data: { recipe_text: "krátké" } });
  expect(res.status()).toBe(400);
});
