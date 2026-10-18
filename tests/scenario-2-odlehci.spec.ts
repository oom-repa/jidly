import { expect, test } from "@playwright/test";
import { mockLlm } from "./fixtures";

/**
 * Hotovo, když 2: Vložím vlastní recept a dostanu odlehčenou verzi
 * s tabulkou náhrad a ušetřenými kcal.
 */
test("vložený recept → odlehčená verze, tabulka náhrad, ušetřené kcal, uložení", async ({ page }) => {
  await mockLlm(page);
  await page.goto("/odlehci");

  const text = `Smetanové kuřecí penne (4 porce)
500 g kuřecích prsou, 400 g penne, 250 ml 30% smetany, 50 g másla, 100 g parmazánu.
Těstoviny uvařte, kuře osmahněte na másle, zalijte smetanou a vmíchejte parmazán.`;

  await expect(page.getByTestId("lighten-button")).toBeDisabled();
  await page.getByTestId("recipe-text").fill(text);

  const reqPromise = page.waitForRequest("**/api/llm/lighten");
  await page.getByTestId("lighten-button").click();
  const req = await reqPromise;
  expect((req.postDataJSON() as { recipe_text: string }).recipe_text).toContain("30% smetany");

  const result = page.getByTestId("lighten-result");
  await expect(result).toBeVisible();

  // ušetřené kcal
  await expect(page.getByTestId("kcal-saved")).toHaveText("~220 kcal");
  await expect(result.getByText("780 → 560 kcal/porci")).toBeVisible();

  // původní vs. odlehčená vedle sebe
  await expect(result.getByRole("heading", { name: "Původní" })).toBeVisible();
  await expect(result.getByRole("heading", { name: "Odlehčená" })).toBeVisible();
  await expect(result.getByText("250 ml smetana ke šlehání 30%")).toBeVisible();
  await expect(result.getByText("250 ml smetana na vaření 12%")).toBeVisible();

  // tabulka náhrad
  const table = page.getByTestId("substitution-table");
  await expect(table.getByRole("row")).toHaveCount(4); // hlavička + 3 náhrady
  const row = table.getByRole("row").filter({ hasText: "30% šlehačka" });
  await expect(row).toContainText("12% smetana");
  await expect(row).toContainText("−110 kcal");
  await expect(row).toContainText("řidší");

  // disclaimer
  await expect(result.getByText(/Kalorické hodnoty jsou odhady/)).toBeVisible();

  // uložení do kuchařky
  await page.getByTestId("save-lightened").click();
  await page.getByRole("link", { name: "Otevřít v kuchařce" }).click();
  await expect(page.getByRole("heading", { name: "Smetanové kuřecí penne (odlehčený)" })).toBeVisible();
  await expect(page.getByText("Ušetří ~220 kcal na porci (780 → 560 kcal)")).toBeVisible();
  await expect(page.getByTestId("substitution-table")).toBeVisible();

  // z detailu jde spustit režim vaření; kroky s časem mají časovač
  await page.getByTestId("cook-button").click();
  await page.getByTestId("start-cooking").click();
  await expect(page.getByTestId("step-counter")).toHaveText("Ingredience");
  await page.getByTestId("next-step").click();
  await expect(page.getByTestId("step-counter")).toHaveText("Krok 1 / 4");
  await expect(page.getByTestId("step-text")).toHaveText("Uvař penne podle návodu, asi 10 minut.");
  await expect(page.getByTestId("start-timer")).toContainText("10 min");
  await page.getByTestId("start-timer").click();
  await expect(page.getByTestId("timer-remaining")).toHaveText(/09:5\d|10:00/);
});

test("chyba LLM route se zobrazí uživateli", async ({ page }) => {
  await page.route("**/api/llm/lighten", (route) =>
    route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: "Chybí ANTHROPIC_API_KEY na serveru." }) }),
  );
  await page.goto("/odlehci");
  await page.getByTestId("recipe-text").fill("Palačinky: 2 vejce, 250 ml mléka, 150 g mouky, smažit na másle.");
  await page.getByTestId("lighten-button").click();
  await expect(page.getByRole("alert").filter({ hasText: "Chybí" })).toContainText("ANTHROPIC_API_KEY");
});
