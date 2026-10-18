import { expect, test } from "@playwright/test";
import { mockLlm } from "./fixtures";

/**
 * Hotovo, když 1: Naklikám spíž, dostanu recepty s vyznačením, co mi chybí,
 * a chybějící hodím do nákupního seznamu.
 */
test("spíž → návrh receptů → chybějící do nákupního seznamu", async ({ page }) => {
  await mockLlm(page);

  // 1) Spíž – přidání surovin (našeptávač + volný text)
  await page.goto("/spiz");
  await expect(page.getByRole("heading", { name: "Spíž" })).toBeVisible();

  const input = page.getByRole("combobox", { name: "Název suroviny" });
  await input.fill("rajč");
  await expect(page.getByRole("option", { name: /^rajčata/ })).toBeVisible();
  await expect(page.getByRole("option", { name: /loupaná rajčata/ })).toBeVisible(); // našeptávač hledá i uvnitř názvu
  await page.getByRole("option", { name: /^rajčata/ }).click();
  await expect(page.getByTestId("pantry-item").filter({ hasText: "rajčata" })).toBeVisible();

  await input.fill("česnek");
  await input.press("Enter");
  await input.fill("těstoviny");
  await input.press("Enter");
  await expect(page.getByTestId("pantry-item")).toHaveCount(3);

  // základní potraviny jsou zapnuté defaultně
  await page.getByRole("button", { name: /Základní potraviny/ }).click();
  await expect(page.getByRole("checkbox", { name: "sůl" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "olej" })).toBeChecked();

  // 2) Co uvařím – request obsahuje spíž i základní potraviny
  await page.goto("/co-uvarim");
  await expect(page.getByText("Ve spíži: 3 surovin")).toBeVisible();

  const reqPromise = page.waitForRequest("**/api/llm/suggest");
  await page.getByTestId("suggest-button").click();
  const req = await reqPromise;
  const body = req.postDataJSON() as { pantry: string[]; staples: string[]; servings: number };
  expect(body.pantry).toEqual(expect.arrayContaining(["rajčata", "česnek", "těstoviny"]));
  expect(body.staples).toEqual(expect.arrayContaining(["sůl", "pepř", "olej"]));
  expect(body.servings).toBe(4);

  // 3) Karty receptů s vyznačením chybějících
  const cards = page.getByTestId("recipe-card");
  await expect(cards).toHaveCount(3);
  const first = cards.first();
  await expect(first.getByRole("heading", { name: "Rajčatové těstoviny s česnekem" })).toBeVisible();
  await expect(first.getByText("chybí 2")).toBeVisible();
  await expect(first.getByTestId("ingredient-missing")).toHaveCount(2);
  await expect(first.getByTestId("ingredient-missing").filter({ hasText: "parmazán" })).toBeVisible();
  await expect(first.getByTestId("ingredient-have")).toHaveCount(4);
  await expect(cards.nth(2).getByText("máš vše")).toBeVisible();

  // uložení do kuchařky
  await first.getByTestId("save-recipe").click();
  await expect(first.getByRole("link", { name: "V kuchařce" })).toBeVisible();

  // 4) Chybějící jedním klikem do nákupního seznamu
  await first.getByTestId("add-missing").click();
  await expect(first.getByRole("button", { name: "V nákupním seznamu" })).toBeDisabled();

  await page.goto("/nakup");
  const items = page.getByTestId("shopping-item");
  await expect(items).toHaveCount(2);
  await expect(items.filter({ hasText: "parmazán" })).toBeVisible();
  await expect(items.filter({ hasText: "bazalka" })).toBeVisible();

  // odškrtnutí
  await page.getByRole("checkbox", { name: "parmazán" }).click();
  await expect(page.getByRole("checkbox", { name: "parmazán" })).toBeChecked();

  // uložený recept je v kuchařce a jde otevřít režim vaření
  await page.goto("/kucharka");
  const saved = page
    .getByTestId("cookbook-item")
    .filter({ hasText: "Rajčatové těstoviny s česnekem" })
    .filter({ hasText: "Co uvařím" });
  await expect(saved).toBeVisible();
  await saved.getByRole("link", { name: "Vařit" }).click();
  await expect(page.getByTestId("start-cooking")).toBeVisible();
});

test("bez surovin je tlačítko Navrhni recepty neaktivní", async ({ page }) => {
  await page.goto("/co-uvarim");
  await expect(page.getByTestId("suggest-button")).toBeDisabled();
  await expect(page.getByRole("link", { name: "přidej suroviny do spíže" })).toBeVisible();
});
